import { z } from 'zod';

export type PassThemeId =
  | 'warm_cream'
  | 'cute_pastel'
  | 'midnight_vip'
  | 'matcha_fresh'
  | 'jaipur_clay'
  | 'festive_gold';

export interface GuestFormConfig {
  showName: boolean;
  requireName: boolean;
  showPhone: boolean;
  requirePhone: boolean;
  showBirthday: boolean;
  requireBirthday: boolean;
  showEmail: boolean;
  requireEmail: boolean;
  requirePhoneOtp: boolean;
  showWaJoin: boolean;
  requireWaJoin: boolean;
  customQuestionLabel: string;
  requireCustomQuestion: boolean;
  passTheme: PassThemeId;
  offerBadge: string;
  offerFinePrint: string;
  offerBannerUrl: string;
  socialLabel: string;
  socialUrl: string;
}

export const DEFAULT_GUEST_FORM_CONFIG: GuestFormConfig = {
  showName: true,
  requireName: true,
  showPhone: true,
  requirePhone: true,
  showBirthday: true,
  requireBirthday: false,
  showEmail: true,
  requireEmail: false,
  requirePhoneOtp: true,
  showWaJoin: true,
  requireWaJoin: false,
  customQuestionLabel: '',
  requireCustomQuestion: false,
  passTheme: 'warm_cream',
  offerBadge: 'Welcome reward',
  offerFinePrint: '',
  offerBannerUrl: '',
  socialLabel: '',
  socialUrl: '',
};

export const guestFormConfigSchema = z.object({
  showName: z.boolean().default(true),
  requireName: z.boolean().default(true),
  showPhone: z.boolean().default(true),
  requirePhone: z.boolean().default(true),
  showBirthday: z.boolean().default(true),
  requireBirthday: z.boolean().default(false),
  showEmail: z.boolean().default(true),
  requireEmail: z.boolean().default(false),
  requirePhoneOtp: z.boolean().default(true),
  showWaJoin: z.boolean().default(true),
  requireWaJoin: z.boolean().default(false),
  customQuestionLabel: z.string().trim().max(80).default(''),
  requireCustomQuestion: z.boolean().default(false),
  passTheme: z
    .enum(['warm_cream', 'cute_pastel', 'midnight_vip', 'matcha_fresh', 'jaipur_clay', 'festive_gold'])
    .default('warm_cream'),
  offerBadge: z.string().trim().max(40).default('Welcome reward'),
  offerFinePrint: z.string().trim().max(160).default(''),
  offerBannerUrl: z.string().max(1_500_000).default(''),
  socialLabel: z.string().trim().max(50).default(''),
  socialUrl: z.string().trim().max(300).default(''),
});

export function parseGuestFormConfig(raw: string | null | undefined): GuestFormConfig {
  if (!raw) return { ...DEFAULT_GUEST_FORM_CONFIG };
  try {
    const parsed = JSON.parse(raw);
    const result = guestFormConfigSchema.safeParse({
      ...DEFAULT_GUEST_FORM_CONFIG,
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    });
    if (result.success) return result.data;
  } catch {
    // fallback to defaults
  }
  return { ...DEFAULT_GUEST_FORM_CONFIG };
}
