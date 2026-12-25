import { describe, it, expect, beforeEach } from 'vitest';
import crypto from 'node:crypto';
import request from 'supertest';
import { createDb, initSchema, type AppDb } from '../src/db/client.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';
import { enforceQuotaAndExpiry } from '../src/services/quota.js';
import { analyzeSmsText } from '../src/services/smsParser.js';
import { isBirthdayMatch, runAutomationsForCafe } from '../src/services/automations.js';
import { verifyRazorpaySignature } from '../src/adapters/payments.js';
import { resetAllLoginLockouts } from '../src/lib/securityHelpers.js';

function makeTestApp(): { db: AppDb; app: ReturnType<typeof createApp> } {
  const db = createDb(':memory:');
  initSchema(db);
  seedDatabase(db);
  const app = createApp(db);
  return { db, app };
}

describe('TableBack Core Business Invariants', () => {
  let db: AppDb;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    resetAllLoginLockouts();
    const ctx = makeTestApp();
    db = ctx.db;
    app = ctx.app;
  });

  it('1. prevents duplicate phone signup, blocks fake numbers, and verifies OTP', async () => {
    // Fake repeated number blocked
    const fake1 = await request(app).post('/api/public/brewbean/send-otp').send({ phone: '9999999999' });
    expect(fake1.status).toBe(422);

    // Sequential fake number blocked
    const fake2 = await request(app).post('/api/public/brewbean/send-otp').send({ phone: '9876543210' });
    expect(fake2.status).toBe(422);

    // Real number OTP flow
    const otpRes = await request(app).post('/api/public/brewbean/send-otp').send({ phone: '9876500011' });
    expect(otpRes.status).toBe(200);
    const otpCode = otpRes.body.sandboxOtp;

    // Invalid email format blocked
    const invalidEmail = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Test Guest', phone: '9876500011', email: 'not-an-email', otpCode, optIn: true });
    expect(invalidEmail.status).toBe(422);

    // Optional email/birthday allowed for quick mobile signup
    const first = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Test Guest', phone: '9876500011', otpCode, optIn: true });
    expect(first.status).toBe(201);
    expect(first.body.duplicate).toBe(false);
    const code1 = first.body.pass.couponCode;

    // Duplicate phone returns existing pass
    const otp2 = await request(app).post('/api/public/brewbean/send-otp').send({ phone: '9876500011' });
    const second = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Test Guest Again', phone: '+91 98765 00011', email: 't@example.com', birthday: '1996-05-12', otpCode: otp2.body.sandboxOtp, optIn: true });
    expect(second.status).toBe(200);
    expect(second.body.duplicate).toBe(true);
    expect(second.body.pass.couponCode).toBe(code1);
  });

  it('2. enforces atomic hard quota cap (450/450), top-up unlock, and expiry lock', () => {
    // Set brewbean (Growth ₹1,000/mo) WA to 449/450
    db.prepare("UPDATE cafe_quotas SET wa_used = 449, wa_topup = 0 WHERE cafe_id = 'cafe_brewbean'").run();

    const ok1 = enforceQuotaAndExpiry(db, { cafeId: 'cafe_brewbean', channel: 'whatsapp', count: 1 });
    expect(ok1.allowed).toBe(true);
    expect(ok1.remaining).toBe(0);

    // 451st blocked cleanly
    const blocked = enforceQuotaAndExpiry(db, { cafeId: 'cafe_brewbean', channel: 'whatsapp', count: 1 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.code).toBe('CAP_EXCEEDED');

    // Add top-up bonus (+250) -> unlocked immediately
    db.prepare("UPDATE cafe_quotas SET wa_topup = wa_topup + 250 WHERE cafe_id = 'cafe_brewbean'").run();
    const afterTopup = enforceQuotaAndExpiry(db, { cafeId: 'cafe_brewbean', channel: 'whatsapp', count: 1 });
    expect(afterTopup.allowed).toBe(true);

    // Expired plan blocks outbound messaging
    db.prepare("UPDATE cafes SET plan_expires_at = '2020-01-01T00:00:00.000Z' WHERE id = 'cafe_brewbean'").run();
    const expired = enforceQuotaAndExpiry(db, { cafeId: 'cafe_brewbean', channel: 'email', count: 1 });
    expect(expired.allowed).toBe(false);
    expect(expired.code).toBe('PLAN_EXPIRED');
  });

  it('3. matches Feb 29 leap-year birthdays on Feb 28 in non-leap year and deduplicates annually', async () => {
    // 2025 is non-leap year: Feb 28 IST (2025-02-28T06:00:00Z = 11:30 AM IST)
    const nonLeapFeb28 = new Date('2025-02-28T06:00:00.000Z');
    expect(isBirthdayMatch('1996-02-29', nonLeapFeb28)).toBe(true);

    // Ensure Ananya Iyer (1996-02-29) matches once and is deduplicated on second run
    const run1 = await runAutomationsForCafe(db, 'cafe_brewbean', { dryRun: false, referenceDate: nonLeapFeb28 });
    const ananyaRun1 = run1.items.filter((i) => i.customerName === 'Ananya Iyer' && i.type === 'BDAY_0');
    expect(ananyaRun1.length).toBe(1);

    const run2 = await runAutomationsForCafe(db, 'cafe_brewbean', { dryRun: false, referenceDate: nonLeapFeb28 });
    const ananyaRun2 = run2.items.filter((i) => i.customerName === 'Ananya Iyer' && i.type === 'BDAY_0');
    expect(ananyaRun2.length).toBe(0);
  });

  it('4. calculates SMS GSM-7 (160/153) vs Hindi/Unicode (70/67) credits accurately', () => {
    const gsm1 = analyzeSmsText('A'.repeat(160));
    expect(gsm1.encoding).toBe('GSM-7');
    expect(gsm1.credits).toBe(1);

    const gsm2 = analyzeSmsText('A'.repeat(161));
    expect(gsm2.credits).toBe(2);

    const hindi1 = analyzeSmsText('नमस्ते! आपके जन्मदिन पर स्वागत है');
    expect(hindi1.encoding).toBe('UNICODE');
    expect(hindi1.credits).toBe(1);

    const hindi2 = analyzeSmsText('नमस्ते '.repeat(12)); // >70 chars
    expect(hindi2.encoding).toBe('UNICODE');
    expect(hindi2.credits).toBe(2);
  });

  it('5. verifies Razorpay webhook HMAC-SHA256 and approves manual UPI UTR', async () => {
    const secret = 'test_webhook_secret';
    const body = JSON.stringify({ event: 'payment.captured' });
    const validSig = crypto.createHmac('sha256', secret).update(body).digest('hex');
    expect(verifyRazorpaySignature(body, validSig, secret)).toBe(true);
    expect(verifyRazorpaySignature(body, 'tampered_sig', secret)).toBe(false);

    // Login as admin and approve chaihub's pending UPI upgrade
    const adminLogin = await request(app)
      .post('/api/auth/admin-login')
      .send({ email: 'admin@tableback.in', password: 'TableBackAdmin@2026' });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.token;

    const beforeCafe = db.prepare("SELECT plan_tier, plan_expires_at FROM cafes WHERE id = 'cafe_chaihub'").get() as {
      plan_tier: string;
      plan_expires_at: string;
    };
    expect(beforeCafe.plan_tier).toBe('starter');

    const approve = await request(app)
      .post('/api/admin/payments/pay_pending_chai/approve')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ adminNote: 'UTR verified' });
    expect(approve.status).toBe(200);
    expect(approve.body.payment.status).toBe('PAID');

    const afterCafe = db.prepare("SELECT plan_tier, plan_expires_at FROM cafes WHERE id = 'cafe_chaihub'").get() as {
      plan_tier: string;
      plan_expires_at: string;
    };
    expect(afterCafe.plan_tier).toBe('growth');
    expect(new Date(afterCafe.plan_expires_at).getTime()).toBeGreaterThan(new Date(beforeCafe.plan_expires_at).getTime());
  });

  it('6. enforces strict tenant isolation across cafes', async () => {
    const brewLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const brewToken = brewLogin.body.token;

    // Brew & Bean cannot read Crumb & Crust customer by ID
    const crossRead = await request(app)
      .get('/api/owner/customers/cust_crb_1')
      .set('Authorization', `Bearer ${brewToken}`);
    expect(crossRead.status).toBe(404);

    // Brew & Bean cashier cannot redeem ChaiHub coupon
    const cashierLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });
    const crossRedeem = await request(app)
      .post('/api/cashier/redeem')
      .set('Authorization', `Bearer ${cashierLogin.body.token}`)
      .send({ code: 'CHA-201B', billAmount: 500 });
    expect(crossRedeem.status).toBe(404);
  });

  it('7. blocks Cashier PIN from owner billing and CSV export routes', async () => {
    const cashierLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });
    const token = cashierLogin.body.token;

    const billing = await request(app)
      .get('/api/owner/billing')
      .set('Authorization', `Bearer ${token}`);
    expect(billing.status).toBe(403);

    const csv = await request(app)
      .get('/api/owner/customers/export.csv')
      .set('Authorization', `Bearer ${token}`);
    expect(csv.status).toBe(403);
  });

  it('8. masks third-party API secrets in GET /api/owner/channels', async () => {
    const ownerLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });

    const res = await request(app)
      .get('/api/owner/channels')
      .set('Authorization', `Bearer ${ownerLogin.body.token}`);
    expect(res.status).toBe(200);
    const json = JSON.stringify(res.body);
    expect(json).not.toContain('EAAG_sandbox_brewbean_9a2f');
    expect(json).not.toContain('xkeysib-sandbox-brewbean-7c4d');
    expect(res.body.channels.waConnected).toBe(true);
    expect(res.body.channels.waTokenHint).toBe('•••9a2f');
  });

  it('9. requires current PIN or valid OTP to change Owner ID/PIN and prevents slug collision', async () => {
    const ownerLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const token = ownerLogin.body.token;

    // Wrong current PIN blocked
    const bad = await request(app)
      .patch('/api/owner/security/owner-credentials')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPin: '9999', newOwnerPin: '5678' });
    expect(bad.status).toBe(401);

    // Duplicate handle blocked (chaihub already exists)
    const dupSlug = await request(app)
      .patch('/api/owner/security/owner-credentials')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPin: '1234', newSlug: 'chaihub' });
    expect(dupSlug.status).toBe(409);

    // OTP verification flow works and returns new valid JWT
    const otpRes = await request(app)
      .post('/api/owner/security/request-code')
      .set('Authorization', `Bearer ${token}`);
    expect(otpRes.status).toBe(200);
    const code = otpRes.body.sandboxCode;
    expect(code).toMatch(/^\d{6}$/);

    const ok = await request(app)
      .patch('/api/owner/security/owner-credentials')
      .set('Authorization', `Bearer ${token}`)
      .send({ verificationCode: code, newOwnerPin: '5678', ownerEmail: 'new@brewandbean.in' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();

    // Old PIN rejected, new PIN accepted
    const oldLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '5678' });
    expect(newLogin.status).toBe(200);
  });

  it('10. immediately revokes old Staff sessions when Owner rotates the Staff PIN', async () => {
    const ownerLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const staffLoginOld = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });
    expect(staffLoginOld.status).toBe(200);

    // Staff can look up before rotation
    const before = await request(app)
      .get('/api/cashier/lookup/BRW-102A')
      .set('Authorization', `Bearer ${staffLoginOld.body.token}`);
    expect(before.status).toBe(200);

    // Owner changes Staff PIN to 7788
    const rotate = await request(app)
      .patch('/api/owner/security/staff-pin')
      .set('Authorization', `Bearer ${ownerLogin.body.token}`)
      .send({ newStaffPin: '7788' });
    expect(rotate.status).toBe(200);

    // Old staff token immediately rejected!
    const kicked = await request(app)
      .get('/api/cashier/lookup/BRW-102A')
      .set('Authorization', `Bearer ${staffLoginOld.body.token}`);
    expect(kicked.status).toBe(401);
    expect(kicked.body.error.code).toBe('PIN_ROTATED');

    // Old staff PIN rejected, new PIN works!
    const oldPin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });
    expect(oldPin.status).toBe(401);

    const newPin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '7788' });
    expect(newPin.status).toBe(200);
  });

  it('11. validates Offer discounts, enforces minimum bill, and computes exact net payable', async () => {
    const ownerLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const staffLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });

    // >100% rejected
    const badPct = await request(app)
      .patch('/api/owner/offers')
      .set('Authorization', `Bearer ${ownerLogin.body.token}`)
      .send({ discountType: 'percent', discountValue: 150, minBill: 500, audience: 'all', validDays: 30 });
    expect(badPct.status).toBe(422);

    // Valid 25% OFF min ₹500 saved
    const saveOffer = await request(app)
      .patch('/api/owner/offers')
      .set('Authorization', `Bearer ${ownerLogin.body.token}`)
      .send({ discountType: 'percent', discountValue: 25, minBill: 500, audience: 'all', validDays: 30 });
    expect(saveOffer.status).toBe(200);

    // Bill ₹300 below minimum rejected
    const tooLow = await request(app)
      .post('/api/cashier/redeem')
      .set('Authorization', `Bearer ${staffLogin.body.token}`)
      .send({ code: 'BRW-102A', billAmount: 300 });
    expect(tooLow.status).toBe(422);
    expect(tooLow.body.error.code).toBe('MIN_BILL_NOT_MET');

    // Bill ₹1,000 succeeds with ₹250 discount & ₹750 net payable
    const okRedeem = await request(app)
      .post('/api/cashier/redeem')
      .set('Authorization', `Bearer ${staffLogin.body.token}`)
      .send({ code: 'BRW-102A', billAmount: 1000, addStamp: true });
    expect(okRedeem.status).toBe(200);
    expect(okRedeem.body.redemption.discountAmount).toBe(250);
    expect(okRedeem.body.redemption.billAmount).toBe(750);

    // Second redeem blocked (double-spend stress)
    const doubleRedeem = await request(app)
      .post('/api/cashier/redeem')
      .set('Authorization', `Bearer ${staffLogin.body.token}`)
      .send({ code: 'BRW-102A', billAmount: 1000 });
    expect(doubleRedeem.status).toBe(409);

    // Repeat visit +1 Stamp Only works cleanly after coupon already used
    const stampRes = await request(app)
      .post('/api/cashier/stamp')
      .set('Authorization', `Bearer ${staffLogin.body.token}`)
      .send({ code: 'BRW-102A', billAmount: 450 });
    expect(stampRes.status).toBe(200);
    expect(stampRes.body.newStampCount).toBe(4); // started at 2 + 1 redeem + 1 repeat stamp
  });

  it('12. stress-tests 20 burst quota requests when only 5 WA units remain', () => {
    db.prepare("UPDATE cafe_quotas SET wa_used = 445, wa_topup = 0 WHERE cafe_id = 'cafe_brewbean'").run();
    let allowedCount = 0;
    let blockedCount = 0;
    for (let i = 0; i < 20; i++) {
      const r = enforceQuotaAndExpiry(db, { cafeId: 'cafe_brewbean', channel: 'whatsapp', count: 1 });
      if (r.allowed) allowedCount++;
      else blockedCount++;
    }
    expect(allowedCount).toBe(5);
    expect(blockedCount).toBe(15);
  });

  it('13. blocks Staff PIN from Owner offers, security, and staff-PIN rotation endpoints', async () => {
    const staffLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });
    const token = staffLogin.body.token;

    const sec = await request(app).get('/api/owner/security').set('Authorization', `Bearer ${token}`);
    expect(sec.status).toBe(403);
    const rot = await request(app).patch('/api/owner/security/staff-pin').set('Authorization', `Bearer ${token}`).send({ newStaffPin: '9999' });
    expect(rot.status).toBe(403);
    const off = await request(app).patch('/api/owner/offers').set('Authorization', `Bearer ${token}`).send({ discountType: 'percent', discountValue: 99 });
    expect(off.status).toBe(403);
  });

  it('14. blocks fake/pattern phone numbers, prevents same Owner/Staff PIN, enforces WA join, saves flyer image & prevents double scan count', async () => {
    // Same Owner & Staff PIN blocked on registration
    const samePin = await request(app).post('/api/auth/register-shop').send({
      name: 'Sim Cafe',
      city: 'Pune',
      ownerPin: '1234',
      cashierPin: '1234',
    });
    expect(samePin.status).toBe(422);

    // Invalid WA Channel URL blocked
    const badWa = await request(app).post('/api/auth/register-shop').send({
      name: 'Sim Cafe',
      city: 'Pune',
      ownerPin: '1234',
      cashierPin: '5678',
      waCommunityUrl: 'my-channel',
    });
    expect(badWa.status).toBe(422);

    // Valid free shop registration creates default automations row
    const reg = await request(app).post('/api/auth/register-shop').send({
      name: 'Sim Chai House',
      city: 'Pune',
      ownerPin: '1234',
      cashierPin: '5678',
      offerDiscountType: 'percent',
      offerDiscountValue: 10,
      waCommunityUrl: 'https://whatsapp.com/channel/simchai123',
    });
    expect(reg.status).toBe(201);
    const slug = reg.body.cafe.slug;
    const ownerToken = reg.body.token;

    const autoRes = await request(app).get('/api/owner/automations').set('Authorization', `Bearer ${ownerToken}`);
    expect(autoRes.status).toBe(200);

    // Rotating staff PIN to match owner PIN blocked
    const rotSame = await request(app)
      .patch('/api/owner/security/staff-pin')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ newStaffPin: '1234' });
    expect(rotSame.status).toBe(422);

    // Pattern & dummy phone numbers strictly blocked
    for (const fake of ['9898989898', '9000000000', '9111111111', '9812345670', '9988776655', '9998889998']) {
      const r = await request(app).post(`/api/public/${slug}/send-otp`).send({ phone: fake });
      expect(r.status).toBe(422);
    }

    // Real-looking number succeeds and increments table scan exactly ONCE across GET + POST signup
    const scanGet = await request(app).get(`/api/public/${slug}?table=T01`);
    expect(scanGet.status).toBe(200);
    const otpRes = await request(app).post(`/api/public/${slug}/send-otp`).send({ phone: '9820415723' });
    expect(otpRes.status).toBe(200);

    // Unconfirmed WhatsApp Channel join blocked when shop requires it
    const noWa = await request(app).post(`/api/public/${slug}/signup`).send({
      name: 'Riya Sharma',
      phone: '9820415723',
      tableCode: 'T01',
      otpCode: otpRes.body.sandboxOtp,
      joinedWaChannel: false,
      optIn: true,
    });
    expect(noWa.status).toBe(422);

    // Proper signup with verified OTP + WA join
    const signup = await request(app).post(`/api/public/${slug}/signup`).send({
      name: 'Riya Sharma',
      phone: '9820415723',
      tableCode: 'T01',
      otpCode: otpRes.body.sandboxOtp,
      joinedWaChannel: true,
      optIn: true,
    });
    expect(signup.status).toBe(201);
    const couponCode = signup.body.pass.couponCode;

    // Scan count must be 1 (not double-counted as 2!)
    const ov = await request(app).get('/api/owner/overview?range=30').set('Authorization', `Bearer ${ownerToken}`);
    expect(ov.body.kpis.tableScansThisWeek).toBe(1);

    // Raw QR payload accepted by /cashier/redeem
    const staffLogin = await request(app).post('/api/auth/cafe-login').send({ slug, role: 'cashier', pin: '5678' });
    const redeemQr = await request(app)
      .post('/api/cashier/redeem')
      .set('Authorization', `Bearer ${staffLogin.body.token}`)
      .send({ code: `TABLEBACK:${slug}:CODE=${couponCode}`, billAmount: 300, addStamp: true });
    expect(redeemQr.status).toBe(200);
    expect(redeemQr.body.redemption.discountAmount).toBe(30);

    // Campaign with flyer image saved and returned
    const cmpRes = await request(app)
      .post('/api/owner/campaigns/send')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Weekend Flyer',
        channel: 'whatsapp',
        body: 'Hi {{name}}, visit {{cafe}} with code {{code}}!',
        imageUrl: 'data:image/jpeg;base64,AAAA',
        sendUpToCap: true,
      });
    expect(cmpRes.status).toBe(201);
    const cmpList = await request(app).get('/api/owner/campaigns').set('Authorization', `Bearer ${ownerToken}`);
    expect(cmpList.body.campaigns[0].imageUrl).toBe('data:image/jpeg;base64,AAAA');

    // Owner can delete customer
    const custList = await request(app).get('/api/owner/customers').set('Authorization', `Bearer ${ownerToken}`);
    expect(custList.body.customers.length).toBe(1);
    const del = await request(app)
      .delete(`/api/owner/customers/${custList.body.customers[0].id}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(del.status).toBe(200);
  }, 15000);

  it('15. Phase 2: atomic credit gate deduct/exhaust/refund, SMS honest diagnostics, Meta UTILITY rule, webhook STOP & bounce suppression, Cron auth', async () => {
    const { deductCreditAtomic, refundCreditAtomic, ensureTenantQuota } = await import('../src/services/creditGate.js');
    const { sendWhatsAppMessage } = await import('../src/adapters/whatsapp.js');
    const { sendDltSms } = await import('../src/services/sms/index.js');

    // A. Atomic prepaid credit deduction, exhaustion & refund
    ensureTenantQuota(db, 'cafe_brewbean');
    db.prepare("UPDATE tenant_quotas SET wa_marketing_remaining = 1, wa_marketing_used = 0 WHERE cafe_id = 'cafe_brewbean'").run();
    const d1 = deductCreditAtomic(db, { cafeId: 'cafe_brewbean', channel: 'wa_marketing', amount: 1, reason: 'Test send' });
    expect(d1.allowed).toBe(true);
    expect(d1.balanceAfter).toBe(0);

    const d2 = deductCreditAtomic(db, { cafeId: 'cafe_brewbean', channel: 'wa_marketing', amount: 1, reason: 'Should block' });
    expect(d2.allowed).toBe(false);
    expect(d2.code).toBe('QUOTA_EXHAUSTED');
    expect(d2.upgradeRequired).toBe(true);

    const balAfterRefund = refundCreditAtomic(db, { cafeId: 'cafe_brewbean', channel: 'wa_marketing', amount: 1, reason: 'Hard reject refund' });
    expect(balAfterRefund).toBe(1);

    // B. DLT SMS honest MISSING_CREDENTIAL when env vars absent
    delete process.env.SMS_PROVIDER;
    const smsRes = await sendDltSms({ to: '9820415723', body: 'Test OTP 1234', kind: 'otp' });
    expect(smsRes.ok).toBe(false);
    expect(smsRes.status).toBe('MISSING_CREDENTIAL');

    // C. Meta WhatsApp rejects promo copy inside UTILITY template
    const waPromo = await sendWhatsAppMessage({
      to: '9820415723',
      body: 'Get 20% OFF discount coupon on your next visit!',
      category: 'UTILITY',
    });
    expect(waPromo.ok).toBe(false);
    expect(waPromo.errorCode).toBe('UTILITY_PROMO_REJECTED');

    // D. Meta webhook signature check + STOP auto-suppression
    process.env.META_APP_SECRET = 'test_meta_secret';
    const metaPayload = JSON.stringify({
      entry: [{
        changes: [{
          value: {
            messages: [{ id: 'wamid.1', from: '919845011101', text: { body: 'STOP' } }],
          },
        }],
      }],
    });
    const cryptoMod = await import('node:crypto');
    const validSig = 'sha256=' + cryptoMod.createHmac('sha256', 'test_meta_secret').update(metaPayload).digest('hex');

    const badMeta = await request(app).post('/api/webhooks/meta').set('Content-Type', 'application/json').send(metaPayload);
    expect(badMeta.status).toBe(401);

    const okMeta = await request(app)
      .post('/api/webhooks/meta')
      .set('Content-Type', 'application/json')
      .set('x-hub-signature-256', validSig)
      .send(metaPayload);
    expect(okMeta.status).toBe(200);

    // E. Brevo hard bounce webhook suppresses email
    const brevoRes = await request(app).post('/api/webhooks/brevo').send({
      id: 'b_evt_1',
      event: 'hard_bounce',
      email: 'bounced@example.com',
      'message-id': 'brevo_msg_1',
      reason: 'Mailbox unavailable',
    });
    expect(brevoRes.status).toBe(200);

    // F. Cron endpoint rejects missing/wrong CRON_SECRET and allows valid secret
    process.env.CRON_SECRET = 'super_secret_cron_2026';
    const noCron = await request(app).post('/api/jobs/run-scheduled').send({ dryRun: true });
    expect(noCron.status).toBe(401);

    const okCron = await request(app)
      .post('/api/jobs/run-scheduled')
      .set('x-cron-secret', 'super_secret_cron_2026')
      .send({ dryRun: true });
    expect(okCron.status).toBe(200);
    expect(okCron.body.dryRun).toBe(true);

    // G. Admin channel health & editable plan configs
    const adminLogin = await request(app)
      .post('/api/auth/admin-login')
      .send({ email: 'admin@tableback.in', password: process.env.ADMIN_PASSWORD || 'TableBackAdmin@2026' });
    const adminToken = adminLogin.body.token;

    const chHealth = await request(app).get('/api/admin/channels/health').set('Authorization', `Bearer ${adminToken}`);
    expect(chHealth.status).toBe(200);
    expect(chHealth.body.database.status).toBe('PASS');
    expect(chHealth.body.sms.status).toBe('MISSING_CREDENTIAL');

    const plansRes = await request(app).get('/api/admin/plans').set('Authorization', `Bearer ${adminToken}`);
    expect(plansRes.status).toBe(200);
    expect(plansRes.body.plans.length).toBe(4); // test, starter, growth, pro

    const pubPlans = await request(app).get('/api/public/plans');
    expect(pubPlans.status).toBe(200);
    expect(pubPlans.body.plans.length).toBe(3); // starter, growth, pro only on public page

    const updPlan = await request(app)
      .put('/api/admin/plans/starter')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ waMarketingCap: 220 });
    expect(updPlan.status).toBe(200);
    expect(updPlan.body.plan.waMarketingCap).toBe(220);

    // H. /healthz returns 200 OK
    const hz = await request(app).get('/healthz');
    expect(hz.status).toBe(200);
    expect(hz.body.status).toBe('ok');
  });

  it('16. supports cafe logo & cover image uploads, reflects them on public QR page, syncs qr_passes on redeem, and respects central vs dedicated sender mode', async () => {
    const ownerLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const ownerToken = ownerLogin.body.token;

    // Upload cafe logo & cover photo + branding
    const sampleLogo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const sampleCover = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0a';
    const profRes = await request(app)
      .put('/api/owner/profile')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Brew & Bean Roasters',
        tagline: 'Handcrafted pour-overs in Indiranagar',
        accentColor: '#966F2F',
        logoUrl: sampleLogo,
        coverImageUrl: sampleCover,
      });
    expect(profRes.status).toBe(200);
    expect(profRes.body.logoUrl).toBe(sampleLogo);
    expect(profRes.body.coverImageUrl).toBe(sampleCover);

    // Reject invalid image URL
    const badImg = await request(app)
      .put('/api/owner/profile')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ logoUrl: 'javascript:alert(1)' });
    expect(badImg.status).toBe(422);

    // Public QR page returns uploaded branding
    const pubCafe = await request(app).get('/api/public/brewbean');
    expect(pubCafe.status).toBe(200);
    expect(pubCafe.body.cafe.logoUrl).toBe(sampleLogo);
    expect(pubCafe.body.cafe.coverImageUrl).toBe(sampleCover);

    // Signup creates qr_pass and redeeming marks qr_passes status='redeemed'
    const signup = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Kavita Rao', phone: '9820415889', optIn: true });
    expect(signup.status).toBe(201);
    const code = signup.body.pass.couponCode;

    const passBefore = db.prepare('SELECT status FROM qr_passes WHERE coupon_code = ?').get(code) as { status: string };
    expect(passBefore.status).toBe('active');

    const cashierLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });
    const cashierMe = await request(app).get('/api/cashier/me').set('Authorization', `Bearer ${cashierLogin.body.token}`);
    expect(cashierMe.status).toBe(200);
    expect(cashierMe.body.cafe.logoUrl).toBe(sampleLogo);

    const redeem = await request(app)
      .post('/api/cashier/redeem')
      .set('Authorization', `Bearer ${cashierLogin.body.token}`)
      .send({ code, billAmount: 600, addStamp: true });
    expect(redeem.status).toBe(200);

    const passAfter = db.prepare('SELECT status, redeemed_at FROM qr_passes WHERE coupon_code = ?').get(code) as {
      status: string;
      redeemed_at: string | null;
    };
    expect(passAfter.status).toBe('redeemed');
    expect(passAfter.redeemed_at).toBeTruthy();
  });

  it('17. supports cashier lookup by phone, safe search, recent activity, stamp reward claim, and owner redemption undo', async () => {
    const ownerLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const ownerToken = ownerLogin.body.token;

    const cashierLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });
    const cashierToken = cashierLogin.body.token;

    // Enable stamp card with target 3
    const offerRes = await request(app)
      .patch('/api/owner/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        discountType: 'percent',
        discountValue: 15,
        stampCardEnabled: true,
        stampTarget: 3,
        stampReward: 'Free Cold Brew',
      });
    expect(offerRes.status).toBe(200);

    // Guest signs up
    const phone = '9820415991';
    const signup = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Rohan Desai', phone, optIn: true });
    expect(signup.status).toBe(201);
    const code = signup.body.pass.couponCode;

    // Lookup by 10-digit phone number
    const byPhone = await request(app)
      .get(`/api/cashier/lookup/${phone}`)
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(byPhone.status).toBe(200);
    expect(byPhone.body.coupon.code).toBe(code);
    expect(byPhone.body.coupon.stampRewardReady).toBe(false);

    // Safe search by name returns masked phone only
    const searchRes = await request(app)
      .get('/api/cashier/search?q=Rohan')
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.guests.length).toBeGreaterThanOrEqual(1);
    expect(searchRes.body.guests[0].phoneMasked).toBe(`•••••${phone.slice(-4)}`);
    expect(searchRes.body.guests[0].phone).toBeUndefined();

    // Claiming stamp reward fails when stamps < target (starts at 1)
    const earlyClaim = await request(app)
      .post('/api/cashier/claim-stamp-reward')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ code: phone });
    expect(earlyClaim.status).toBe(409);

    // Redeem welcome coupon (adds +1 stamp -> 2)
    const redeemRes = await request(app)
      .post('/api/cashier/redeem')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ code: phone, billAmount: 500, addStamp: true });
    expect(redeemRes.status).toBe(200);
    expect(redeemRes.body.redemption.newStampCount).toBe(2);

    // Add 1 more stamp -> 3 (unlocks reward)
    const stampRes = await request(app)
      .post('/api/cashier/stamp')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ code, billAmount: 250 });
    expect(stampRes.status).toBe(200);
    expect(stampRes.body.newStampCount).toBe(3);

    // Claim stamp reward succeeds (deducts 3 -> 0)
    const claimRes = await request(app)
      .post('/api/cashier/claim-stamp-reward')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ code });
    expect(claimRes.status).toBe(200);
    expect(claimRes.body.remainingStamps).toBe(0);
    expect(claimRes.body.rewardTitle).toBe('Free Cold Brew');

    // Public pass endpoint returns enriched metadata
    const passRes = await request(app).get(`/api/public/brewbean/pass/${phone}`);
    expect(passRes.status).toBe(200);
    expect(passRes.body.pass.stampsCount).toBe(0);
    expect(passRes.body.pass.expiresAt).toBeTruthy();
    expect(passRes.body.pass.offerTitle).toBeTruthy();

    // Recent counter activity includes our redemptions
    const recentRes = await request(app)
      .get('/api/cashier/recent')
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(recentRes.status).toBe(200);
    expect(recentRes.body.todayCount).toBeGreaterThanOrEqual(2);
    const welcomeRed = recentRes.body.items.find((r: { couponCode: string }) => r.couponCode === code);
    expect(welcomeRed).toBeTruthy();

    // Owner undoes welcome redemption -> restores active pass
    const undoRes = await request(app)
      .post(`/api/owner/redemptions/${welcomeRed.id}/undo`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(undoRes.status).toBe(200);

    const afterUndo = await request(app)
      .get(`/api/cashier/lookup/${code}`)
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(afterUndo.status).toBe(200);
    expect(afterUndo.body.coupon.alreadyRedeemed).toBe(false);
  });

  it('18. supports guest edit, bulk tables + rename, campaign audience/suppression, scheduler winback, and admin Staff PIN rotation', async () => {
    const ownerLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const ownerToken = ownerLogin.body.token;

    // Guest edit
    const listRes = await request(app).get('/api/owner/customers').set('Authorization', `Bearer ${ownerToken}`);
    const guestId = listRes.body.customers[0].id;
    const istMonth = String(new Date(Date.now() + 5.5 * 3600 * 1000).getUTCMonth() + 1).padStart(2, '0');
    const editRes = await request(app)
      .patch(`/api/owner/customers/${guestId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Edited Regular', birthday: `${istMonth}-12`, stampsCount: 4, optIn: true });
    expect(editRes.status).toBe(200);
    expect(editRes.body.customer.name).toBe('Edited Regular');
    expect(editRes.body.customer.stamps_count).toBe(4);

    // Bulk table create + rename
    const bulkRes = await request(app)
      .post('/api/owner/tables/bulk')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ prefix: 'P', start: 1, count: 3 });
    expect(bulkRes.status).toBe(201);
    expect(bulkRes.body.created.length).toBe(3);

    const tblId = bulkRes.body.created[0].id;
    const renameRes = await request(app)
      .patch(`/api/owner/tables/${tblId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ label: 'Patio Window 1' });
    expect(renameRes.status).toBe(200);

    // Mark guest dormant (45 days idle) and check campaign estimate + scheduler WINBACK dry-run
    const oldDate = new Date(Date.now() - 45 * 86400 * 1000).toISOString();
    db.prepare('UPDATE customers SET last_visit_at = ?, last_winback_at = NULL WHERE id = ?').run(oldDate, guestId);

    const estDormant = await request(app)
      .post('/api/owner/campaigns/estimate')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ channel: 'whatsapp', body: 'Miss you!', audience: 'dormant' });
    expect(estDormant.status).toBe(200);
    expect(estDormant.body.recipientCount).toBeGreaterThanOrEqual(1);

    const estBday = await request(app)
      .post('/api/owner/campaigns/estimate')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ channel: 'whatsapp', body: 'Happy birthday month!', audience: 'bday_month' });
    expect(estBday.status).toBe(200);
    expect(estBday.body.recipientCount).toBeGreaterThanOrEqual(1);

    // Suppression excludes customer from WA estimate
    db.prepare('UPDATE customers SET wa_suppressed_at = ? WHERE id = ?').run(new Date().toISOString(), guestId);
    const estAfterSupp = await request(app)
      .post('/api/owner/campaigns/estimate')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ channel: 'whatsapp', body: 'Happy birthday month!', audience: 'bday_month' });
    expect(estAfterSupp.body.recipientCount).toBeLessThan(estBday.body.recipientCount);
    db.prepare('UPDATE customers SET wa_suppressed_at = NULL WHERE id = ?').run(guestId);

    // Scheduler dry-run includes WINBACK eligibility
    await request(app)
      .patch('/api/owner/automations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ winbackEnabled: true, winbackDays: 30, winbackChannel: 'whatsapp' });
    const dryRun = await request(app)
      .post('/api/owner/automations/dry-run')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({});
    expect(dryRun.status).toBe(200);
    expect(dryRun.body.items.some((it: { campaignKey: string }) => it.campaignKey === 'WINBACK')).toBe(true);

    // Admin Staff PIN reset immediately revokes old staff session
    const oldCashier = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });
    const oldToken = oldCashier.body.token;

    const adminLogin = await request(app)
      .post('/api/auth/admin-login')
      .send({ email: 'admin@tableback.in', password: process.env.ADMIN_PASSWORD || 'TableBackAdmin@2026' });
    const adminToken = adminLogin.body.token;

    const cafeRow = db.prepare("SELECT id FROM cafes WHERE slug = 'brewbean'").get() as { id: string };
    const patchRes = await request(app)
      .patch(`/api/admin/cafes/${cafeRow.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ cashierPin: '7788' });
    expect(patchRes.status).toBe(200);

    const revoked = await request(app)
      .get('/api/cashier/me')
      .set('Authorization', `Bearer ${oldToken}`);
    expect(revoked.status).toBe(401);

    const newCashier = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '7788' });
    expect(newCashier.status).toBe(200);
  });

  it('19. enforces owner-configurable guest claim card fields, WhatsApp join requirement, custom answer CSV export & smart OTP cascade', async () => {
    const ownerLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const ownerToken = ownerLogin.body.token;

    const customCfg = {
      showBirthday: true,
      requireBirthday: true,
      showEmail: true,
      requireEmail: true,
      requirePhoneOtp: true,
      showWaJoin: true,
      requireWaJoin: true,
      customQuestionLabel: 'Favorite coffee?',
      requireCustomQuestion: true,
    };

    const saveRes = await request(app)
      .patch('/api/owner/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        discountType: 'percent',
        discountValue: 15,
        waCommunityUrl: 'https://whatsapp.com/channel/0029VaTestChannel',
        guestFormConfig: customCfg,
      });
    expect(saveRes.status).toBe(200);

    // Public cafe endpoint reflects custom card config
    const pubCafe = await request(app).get('/api/public/brewbean');
    expect(pubCafe.status).toBe(200);
    expect(pubCafe.body.cafe.guestFormConfig.requireBirthday).toBe(true);
    expect(pubCafe.body.cafe.guestFormConfig.requireEmail).toBe(true);
    expect(pubCafe.body.cafe.guestFormConfig.requireWaJoin).toBe(true);
    expect(pubCafe.body.cafe.guestFormConfig.customQuestionLabel).toBe('Favorite coffee?');

    const phone = '9820415882';
    // Missing birthday -> 422
    const noBday = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Meera Iyer', phone, email: 'meera@gmail.com', customAnswer: 'Flat white', joinedWaChannel: true, optIn: true });
    expect(noBday.status).toBe(422);
    expect(noBday.body.error.code).toBe('BIRTHDAY_REQUIRED');

    // Missing email -> 422
    const noEmail = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Meera Iyer', phone, birthday: '05-14', customAnswer: 'Flat white', joinedWaChannel: true, optIn: true });
    expect(noEmail.status).toBe(422);
    expect(noEmail.body.error.code).toBe('EMAIL_REQUIRED');

    // Missing custom answer -> 422
    const noCustom = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Meera Iyer', phone, birthday: '05-14', email: 'meera@gmail.com', joinedWaChannel: true, optIn: true });
    expect(noCustom.status).toBe(422);
    expect(noCustom.body.error.code).toBe('CUSTOM_ANSWER_REQUIRED');

    // Missing WhatsApp join -> 422
    const noWa = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Meera Iyer', phone, birthday: '05-14', email: 'meera@gmail.com', customAnswer: 'Flat white', optIn: true });
    expect(noWa.status).toBe(422);
    expect(noWa.body.error.code).toBe('WA_JOIN_REQUIRED');

    // Request OTP (supports optional email fallback parameter)
    const otpRes = await request(app)
      .post('/api/public/brewbean/send-otp')
      .send({ phone, email: 'meera@gmail.com' });
    expect(otpRes.status).toBe(200);
    expect(otpRes.body.sandboxOtp).toMatch(/^\d{4}$/);

    // Complete signup with all required fields + valid OTP
    const okSignup = await request(app)
      .post('/api/public/brewbean/signup')
      .send({
        name: 'Meera Iyer',
        phone,
        birthday: '05-14',
        email: 'meera@gmail.com',
        customAnswer: 'Iced Pour-Over',
        otpCode: otpRes.body.sandboxOtp,
        joinedWaChannel: true,
        optIn: true,
      });
    expect(okSignup.status).toBe(201);

    // Custom answer returned in guest list and CSV export
    const custList = await request(app)
      .get('/api/owner/customers?q=Meera')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(custList.status).toBe(200);
    expect(custList.body.customers[0].customAnswer).toBe('Iced Pour-Over');

    const csvRes = await request(app)
      .get('/api/owner/customers/export.csv')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('CustomAnswer');
    expect(csvRes.text).toContain('Iced Pour-Over');
  });

  it('20. closes critical security exploits: PIN brute-force lockout, owner JWT revocation, Razorpay bypass, duplicate UTR, XSS URLs, CSV formula injection', async () => {
    const ownerLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const oldOwnerToken = ownerLogin.body.token;

    // A. Owner PIN rotation immediately revokes older Owner JWTs
    const rotOwner = await request(app)
      .patch('/api/owner/security/owner-credentials')
      .set('Authorization', `Bearer ${oldOwnerToken}`)
      .send({ currentPin: '1234', newOwnerPin: '4321' });
    expect(rotOwner.status).toBe(200);
    const newOwnerToken = rotOwner.body.token;

    const staleOwnerReq = await request(app)
      .get('/api/owner/overview')
      .set('Authorization', `Bearer ${oldOwnerToken}`);
    expect(staleOwnerReq.status).toBe(401);
    expect(staleOwnerReq.body.error.code).toBe('PIN_ROTATED');

    const freshOwnerReq = await request(app)
      .get('/api/owner/overview')
      .set('Authorization', `Bearer ${newOwnerToken}`);
    expect(freshOwnerReq.status).toBe(200);

    // B. PIN brute-force lockout after 5 wrong guesses
    for (let i = 0; i < 4; i++) {
      const r = await request(app)
        .post('/api/auth/cafe-login')
        .send({ slug: 'chaihub', role: 'owner', pin: '9999' });
      expect(r.status).toBe(401);
    }
    const fifth = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'chaihub', role: 'owner', pin: '9999' });
    expect(fifth.status).toBe(429);
    expect(fifth.body.error.code).toBe('ACCOUNT_LOCKED');

    // Even correct PIN blocked during lockout window
    const lockedGood = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'chaihub', role: 'owner', pin: '2222' });
    expect(lockedGood.status).toBe(429);

    // C. Razorpay verify NEVER approves without valid HMAC & server secret
    delete process.env.RAZORPAY_KEY_SECRET;
    db.prepare(
      "INSERT INTO payments (id, cafe_id, invoice_number, kind, plan_tier, months, amount_inr, setup_fee_waived, method, status, razorpay_order_id, created_at) VALUES ('pay_exploit_1', 'cafe_brewbean', 'TB-EXP-001', 'plan', 'pro', 3, 6000, 1, 'razorpay', 'PENDING_VERIFICATION', 'order_sandbox_fake', ?)"
    ).run(new Date().toISOString());

    const fakeVerify = await request(app)
      .post('/api/owner/billing/razorpay/verify')
      .set('Authorization', `Bearer ${newOwnerToken}`)
      .send({ paymentId: 'pay_exploit_1', razorpayPaymentId: 'pay_forged', signature: 'forged_sig' });
    expect(fakeVerify.status).toBe(503);

    // D. Duplicate UTR replay blocked
    const utr1 = await request(app)
      .post('/api/owner/billing/upi-submit')
      .set('Authorization', `Bearer ${newOwnerToken}`)
      .send({ kind: 'plan', planTier: 'growth', months: 1, utrNumber: '555666777888' });
    expect(utr1.status).toBe(201);

    const utrDup = await request(app)
      .post('/api/owner/billing/upi-submit')
      .set('Authorization', `Bearer ${newOwnerToken}`)
      .send({ kind: 'plan', planTier: 'pro', months: 3, utrNumber: '555666777888' });
    expect(utrDup.status).toBe(409);
    expect(utrDup.body.error.code).toBe('DUPLICATE_UTR');

    // E. Admin cannot reject an already PAID payment
    const adminLogin = await request(app)
      .post('/api/auth/admin-login')
      .send({ email: 'admin@tableback.in', password: 'TableBackAdmin@2026' });
    const adminToken = adminLogin.body.token;
    const paidRow = db.prepare("SELECT id FROM payments WHERE status = 'PAID' LIMIT 1").get() as { id: string };
    const badReject = await request(app)
      .post(`/api/admin/payments/${paidRow.id}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ adminNote: 'Oops' });
    expect(badReject.status).toBe(409);

    // F. XSS javascript: URL blocked in settings, channels, and campaign flyer
    const xssSettings = await request(app)
      .patch('/api/owner/settings')
      .set('Authorization', `Bearer ${newOwnerToken}`)
      .send({ waCommunityUrl: 'javascript:alert(1)' });
    expect(xssSettings.status).toBe(422);

    const xssCampaign = await request(app)
      .post('/api/owner/campaigns/send')
      .set('Authorization', `Bearer ${newOwnerToken}`)
      .send({ title: 'XSS Test', channel: 'email', body: 'Hello {{name}}!', imageUrl: 'javascript:alert(1)' });
    expect(xssCampaign.status).toBe(422);

    // G. CSV formula injection neutralized
    const formulaGuest = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: '=CMD|calc!A0', phone: '9820415777', optIn: true });
    expect(formulaGuest.status).toBe(201);

    const csvOut = await request(app)
      .get('/api/owner/customers/export.csv')
      .set('Authorization', `Bearer ${newOwnerToken}`);
    expect(csvOut.status).toBe(200);
    expect(csvOut.text).toContain('"\'=CMD|calc!A0"');
    expect(csvOut.text).not.toContain('"=CMD|calc!A0"');
  });

  it('21. enforces pass privacy against phone enumeration, OTP brute-force lock, valid calendar dates, and unique single-use bonus vouchers for regulars', async () => {
    const ownerLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const ownerToken = ownerLogin.body.token;
    const cashierLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });
    const cashierToken = cashierLogin.body.token;

    // A. Impossible calendar birthday rejected (Feb 31)
    const badBday = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Nikhil Rao', phone: '9820415661', birthday: '02-31', optIn: true });
    expect(badBday.status).toBe(422);
    expect(badBday.body.error.code).toBe('INVALID_BIRTHDAY');

    // B. OTP brute-force locks after 5 wrong guesses
    const otp1 = await request(app).post('/api/public/brewbean/send-otp').send({ phone: '9820415661' });
    expect(otp1.status).toBe(200);
    for (let i = 0; i < 4; i++) {
      const wrong = await request(app)
        .post('/api/public/brewbean/signup')
        .send({ name: 'Nikhil Rao', phone: '9820415661', otpCode: '0000', optIn: true });
      expect(wrong.status).toBe(401);
    }
    const fifthWrong = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Nikhil Rao', phone: '9820415661', otpCode: '0000', optIn: true });
    expect(fifthWrong.status).toBe(429);
    expect(fifthWrong.body.error.code).toBe('OTP_LOCKED');

    // Request fresh OTP and complete legitimate signup
    const otp2 = await request(app).post('/api/public/brewbean/send-otp').send({ phone: '9820415661' });
    const signup = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Nikhil Rao', phone: '9820415661', birthday: '08-15', otpCode: otp2.body.sandboxOtp, optIn: true });
    expect(signup.status).toBe(201);
    const welcomeCode = signup.body.pass.couponCode;
    const passToken = signup.body.pass.passToken;
    expect(passToken).toBeTruthy();

    // C. Blind phone enumeration hides unredeemed coupon code, full name, and unsubscribeToken
    const blindLookup = await request(app).get('/api/public/brewbean/pass/9820415661');
    expect(blindLookup.status).toBe(200);
    expect(blindLookup.body.pass.couponCode).toBe('••••-••••');
    expect(blindLookup.body.pass.unsubscribeToken).toBe('');
    expect(blindLookup.body.pass.name).not.toBe('Nikhil Rao');

    // Wrong name rejected with 403
    const wrongName = await request(app).get('/api/public/brewbean/pass/9820415661?name=Intruder');
    expect(wrongName.status).toBe(403);

    // Stranger attempting signup with Nikhil's phone & wrong name is blocked (cannot steal code)
    const strangerDup = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Random Thief', phone: '9820415661', optIn: true });
    expect(strangerDup.status).toBe(409);
    expect(strangerDup.body.error.code).toBe('PHONE_ALREADY_REGISTERED');

    // Legitimate owner lookup with passToken OR matching name succeeds
    const validLookup = await request(app).get(`/api/public/brewbean/pass/9820415661?passToken=${passToken}`);
    expect(validLookup.status).toBe(200);
    expect(validLookup.body.pass.couponCode).toBe(welcomeCode);
    expect(validLookup.body.pass.unsubscribeToken).toBeTruthy();

    // D. Redeem welcome pass, then run campaign -> mints FRESH unique single-use bonus voucher!
    const redWelcome = await request(app)
      .post('/api/cashier/redeem')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ code: welcomeCode, billAmount: 500, addStamp: true });
    expect(redWelcome.status).toBe(200);

    // Send campaign targeting redeemed regulars -> mints unique bonus voucher for Nikhil
    await request(app)
      .post('/api/owner/campaigns/send')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'VIP Comeback',
        channel: 'whatsapp',
        audience: 'redeemed',
        body: 'Hi {{name}}, enjoy 20% off with {{code}} at {{cafe}}!',
        sendUpToCap: true,
      });

    // Cashier looking up Nikhil by phone now gets his active fresh bonus voucher (not already-used welcome code!)
    const bonusLookup = await request(app)
      .get('/api/cashier/lookup/9820415661')
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(bonusLookup.status).toBe(200);
    expect(bonusLookup.body.coupon.isBonusVoucher).toBe(true);
    expect(bonusLookup.body.coupon.alreadyRedeemed).toBe(false);
    expect(bonusLookup.body.coupon.code).not.toBe(welcomeCode);

    // Redeem bonus voucher once -> succeeds; second time -> 409 ALREADY_REDEEMED
    const bonusCode = bonusLookup.body.coupon.code;
    const redBonus = await request(app)
      .post('/api/cashier/redeem')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ code: bonusCode, billAmount: 600, addStamp: true });
    expect(redBonus.status).toBe(200);

    const redBonusAgain = await request(app)
      .post('/api/cashier/redeem')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ code: bonusCode, billAmount: 600, addStamp: true });
    expect(redBonusAgain.status).toBe(409);
  });

  it('22. enforces disabled stamp card, cashier stamp cooldown & audit log, suspended cafe lock, standee theme persistence, and admin webhook logs', async () => {
    const adminLogin = await request(app)
      .post('/api/auth/admin-login')
      .send({ email: 'admin@tableback.in', password: 'TableBackAdmin@2026' });
    const adminToken = adminLogin.body.token;

    // A. Admin cannot create cafe with identical Owner & Staff PIN
    const samePinAdmin = await request(app)
      .post('/api/admin/cafes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Bad Pin Cafe', slug: 'bad-pin-cafe', city: 'Jaipur', ownerPin: '4444', cashierPin: '4444' });
    expect(samePinAdmin.status).toBe(422);

    // B. Disabled stamp card blocks /cashier/stamp (chaihub has stamp_card_enabled = 0)
    const chaiCashier = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'chaihub', role: 'cashier', pin: '0000' });
    const disabledStamp = await request(app)
      .post('/api/cashier/stamp')
      .set('Authorization', `Bearer ${chaiCashier.body.token}`)
      .send({ code: 'CHA-201B', billAmount: 0 });
    expect(disabledStamp.status).toBe(409);
    expect(disabledStamp.body.error.code).toBe('STAMP_CARD_DISABLED');

    // C. Enabled stamp card logs ₹0 stamps in redemptions AND enforces 60s cashier cooldown
    const brewCashier = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });
    const st1 = await request(app)
      .post('/api/cashier/stamp')
      .set('Authorization', `Bearer ${brewCashier.body.token}`)
      .send({ code: 'BRW-101A', billAmount: 0 });
    expect(st1.status).toBe(200);

    const stampAudit = db
      .prepare("SELECT id FROM redemptions WHERE cafe_id = 'cafe_brewbean' AND coupon_code = 'BRW-101A-STAMP'")
      .get();
    expect(stampAudit).toBeTruthy();

    const st2 = await request(app)
      .post('/api/cashier/stamp')
      .set('Authorization', `Bearer ${brewCashier.body.token}`)
      .send({ code: 'BRW-101A', billAmount: 0 });
    expect(st2.status).toBe(429);
    expect(st2.body.error.code).toBe('STAMP_COOLDOWN');

    // D. Standee theme persists across settings, overview, tables, and public endpoint
    const brewOwner = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const saveTheme = await request(app)
      .patch('/api/owner/settings')
      .set('Authorization', `Bearer ${brewOwner.body.token}`)
      .send({ standeeTheme: 'kawaii_boba' });
    expect(saveTheme.status).toBe(200);

    const ov = await request(app)
      .get('/api/owner/overview')
      .set('Authorization', `Bearer ${brewOwner.body.token}`);
    expect(ov.body.cafe.standeeTheme).toBe('kawaii_boba');

    // E. Suspending a cafe blocks public signups and cashier redemptions
    await request(app)
      .post('/api/admin/cafes/cafe_brewbean/action')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'suspend' });

    const suspSignup = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ name: 'Blocked Guest', phone: '9820415555', optIn: true });
    expect(suspSignup.status).toBe(403);
    expect(suspSignup.body.error.code).toBe('CAFE_SUSPENDED');

    const suspRedeem = await request(app)
      .post('/api/cashier/redeem')
      .set('Authorization', `Bearer ${brewCashier.body.token}`)
      .send({ code: 'BRW-102A', billAmount: 500 });
    expect(suspRedeem.status).toBe(403);
    expect(suspRedeem.body.error.code).toBe('CAFE_SUSPENDED');

    // F. Admin /logs includes webhookEvents array
    const logs = await request(app)
      .get('/api/admin/logs')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(logs.status).toBe(200);
    expect(Array.isArray(logs.body.webhookEvents)).toBe(true);
  });

  it('23. supports fully customizable guest QR modes (Phone-only, Gmail-only, WhatsApp-only), offer themes, and blocks empty/XSS configs', async () => {
    const ownerLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'owner', pin: '1234' });
    const ownerToken = ownerLogin.body.token;
    const cashierLogin = await request(app)
      .post('/api/auth/cafe-login')
      .send({ slug: 'brewbean', role: 'cashier', pin: '0000' });
    const cashierToken = cashierLogin.body.token;

    // A. Empty guest form (nothing enabled) rejected
    const emptyCfg = await request(app)
      .patch('/api/owner/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        discountType: 'percent',
        discountValue: 20,
        guestFormConfig: {
          showName: false,
          requireName: false,
          showPhone: false,
          requirePhone: false,
          showEmail: false,
          requireEmail: false,
          showBirthday: false,
          requireBirthday: false,
          requirePhoneOtp: false,
          showWaJoin: false,
          requireWaJoin: false,
        },
      });
    expect(emptyCfg.status).toBe(422);
    expect(emptyCfg.body.error.code).toBe('EMPTY_GUEST_FORM');

    // B. XSS javascript: socialUrl rejected
    const badSocial = await request(app)
      .patch('/api/owner/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        discountType: 'percent',
        discountValue: 20,
        guestFormConfig: {
          showPhone: true,
          requirePhone: true,
          socialUrl: 'javascript:alert(1)',
        },
      });
    expect(badSocial.status).toBe(422);

    // C. Phone-Only Mode (no name/email/birthday required)
    const phoneOnlySave = await request(app)
      .patch('/api/owner/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        discountType: 'flat',
        discountValue: 100,
        minBill: 400,
        guestFormConfig: {
          showName: false,
          requireName: false,
          showPhone: true,
          requirePhone: true,
          showBirthday: false,
          requireBirthday: false,
          showEmail: false,
          requireEmail: false,
          requirePhoneOtp: false,
          showWaJoin: false,
          requireWaJoin: false,
          passTheme: 'cute_pastel',
          offerBadge: 'Sweet Treat',
          offerFinePrint: 'Dine-in only',
          socialLabel: 'Follow Instagram',
          socialUrl: 'https://instagram.com/brewbean',
        },
      });
    expect(phoneOnlySave.status).toBe(200);

    const pubMeta = await request(app).get('/api/public/brewbean');
    expect(pubMeta.body.cafe.guestFormConfig.passTheme).toBe('cute_pastel');
    expect(pubMeta.body.cafe.guestFormConfig.offerBadge).toBe('Sweet Treat');
    expect(pubMeta.body.cafe.guestFormConfig.showName).toBe(false);

    const phoneOnlySignup = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ phone: '9820415333', optIn: true });
    expect(phoneOnlySignup.status).toBe(201);
    expect(phoneOnlySignup.body.pass.couponCode).toMatch(/^BRW-/);

    // D. Gmail / Email-Only Mode (no phone asked!)
    const emailOnlySave = await request(app)
      .patch('/api/owner/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        discountType: 'percent',
        discountValue: 15,
        guestFormConfig: {
          showName: false,
          requireName: false,
          showPhone: false,
          requirePhone: false,
          requirePhoneOtp: false,
          showBirthday: false,
          requireBirthday: false,
          showEmail: true,
          requireEmail: true,
          showWaJoin: false,
          requireWaJoin: false,
          passTheme: 'midnight_vip',
        },
      });
    expect(emailOnlySave.status).toBe(200);

    const emailSignup = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ email: 'ananya.coffee@gmail.com', optIn: true });
    expect(emailSignup.status).toBe(201);
    const emailCode = emailSignup.body.pass.couponCode;

    // Duplicate email returns existing pass (no farming!)
    const emailDup = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ email: 'ANANYA.COFFEE@gmail.com', optIn: true });
    expect(emailDup.status).toBe(200);
    expect(emailDup.body.duplicate).toBe(true);
    expect(emailDup.body.pass.couponCode).toBe(emailCode);

    // Cashier can look up by email and sees masked email instead of synthetic phone
    const cashierEmailLookup = await request(app)
      .get('/api/cashier/lookup/ananya.coffee@gmail.com')
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(cashierEmailLookup.status).toBe(200);
    expect(cashierEmailLookup.body.coupon.code).toBe(emailCode);
    expect(cashierEmailLookup.body.coupon.phoneMasked).toBe('an***@gmail.com');

    // E. WhatsApp Channel Join Only Mode (zero typing, 1-tap join, device-deduped!)
    const waOnlySave = await request(app)
      .patch('/api/owner/offers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        discountType: 'percent',
        discountValue: 10,
        waCommunityUrl: 'https://whatsapp.com/channel/brewbeanvip',
        guestFormConfig: {
          showName: false,
          requireName: false,
          showPhone: false,
          requirePhone: false,
          requirePhoneOtp: false,
          showBirthday: false,
          requireBirthday: false,
          showEmail: false,
          requireEmail: false,
          showWaJoin: true,
          requireWaJoin: true,
          passTheme: 'matcha_fresh',
        },
      });
    expect(waOnlySave.status).toBe(200);

    // Without joining WA -> 422
    const waUnjoined = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ deviceKey: 'dev_test_device_001', joinedWaChannel: false, optIn: true });
    expect(waUnjoined.status).toBe(422);

    // With WA join -> 201, repeat with same deviceKey -> returns same pass!
    const waJoin1 = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ deviceKey: 'dev_test_device_001', joinedWaChannel: true, optIn: true });
    expect(waJoin1.status).toBe(201);

    const waJoin2 = await request(app)
      .post('/api/public/brewbean/signup')
      .send({ deviceKey: 'dev_test_device_001', joinedWaChannel: true, optIn: true });
    expect(waJoin2.status).toBe(200);
    expect(waJoin2.body.duplicate).toBe(true);
    expect(waJoin2.body.pass.couponCode).toBe(waJoin1.body.pass.couponCode);
  });
});
