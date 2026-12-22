import type { AppDb } from './client.js';

/**
 * Shared tenant-scoped repository helper.
 * Guarantees every query filters strictly by cafe_id so Tenant A can never
 * read, update, or delete Tenant B records.
 */
export function createTenantRepo(db: AppDb, cafeId: string) {
  if (!cafeId) {
    throw new Error('TenantRepo requires a non-empty cafeId');
  }

  return {
    getCafe() {
      return db.prepare('SELECT * FROM cafes WHERE id = ?').get(cafeId) as Record<string, unknown> | undefined;
    },

    listCustomers(limit = 200) {
      return db
        .prepare('SELECT * FROM customers WHERE cafe_id = ? ORDER BY created_at DESC LIMIT ?')
        .all(cafeId, limit) as Array<Record<string, unknown>>;
    },

    getCustomerById(customerId: string) {
      return db
        .prepare('SELECT * FROM customers WHERE id = ? AND cafe_id = ?')
        .get(customerId, cafeId) as Record<string, unknown> | undefined;
    },

    getCustomerByPhone(phone: string) {
      return db
        .prepare('SELECT * FROM customers WHERE phone = ? AND cafe_id = ?')
        .get(phone, cafeId) as Record<string, unknown> | undefined;
    },

    getCustomerByCoupon(couponCode: string) {
      return db
        .prepare('SELECT * FROM customers WHERE coupon_code = ? AND cafe_id = ?')
        .get(couponCode, cafeId) as Record<string, unknown> | undefined;
    },

    deleteCustomer(customerId: string) {
      return db.prepare('DELETE FROM customers WHERE id = ? AND cafe_id = ?').run(customerId, cafeId);
    },

    listQrPasses(limit = 200) {
      return db
        .prepare('SELECT * FROM qr_passes WHERE cafe_id = ? ORDER BY created_at DESC LIMIT ?')
        .all(cafeId, limit) as Array<Record<string, unknown>>;
    },

    listCampaigns(limit = 100) {
      return db
        .prepare('SELECT * FROM campaigns WHERE cafe_id = ? ORDER BY created_at DESC LIMIT ?')
        .all(cafeId, limit) as Array<Record<string, unknown>>;
    },

    updateCampaignStatus(campaignId: string, sentCount: number, status: string) {
      return db
        .prepare('UPDATE campaigns SET sent_count = ?, status = ? WHERE id = ? AND cafe_id = ?')
        .run(sentCount, status, campaignId, cafeId);
    },

    listRedemptions(limit = 100) {
      return db
        .prepare('SELECT * FROM redemptions WHERE cafe_id = ? ORDER BY created_at DESC LIMIT ?')
        .all(cafeId, limit) as Array<Record<string, unknown>>;
    },

    listTemplates() {
      return db
        .prepare('SELECT * FROM message_templates WHERE cafe_id = ? OR cafe_id IS NULL ORDER BY created_at DESC')
        .all(cafeId) as Array<Record<string, unknown>>;
    },

    deleteTable(tableId: string) {
      return db.prepare('DELETE FROM cafe_tables WHERE id = ? AND cafe_id = ?').run(tableId, cafeId);
    },

    getQuota() {
      return db
        .prepare('SELECT * FROM tenant_quotas WHERE cafe_id = ?')
        .get(cafeId) as Record<string, unknown> | undefined;
    },

    listCreditLedger(limit = 100) {
      return db
        .prepare('SELECT * FROM credit_ledger WHERE cafe_id = ? ORDER BY created_at DESC LIMIT ?')
        .all(cafeId, limit) as Array<Record<string, unknown>>;
    },
  };
}
