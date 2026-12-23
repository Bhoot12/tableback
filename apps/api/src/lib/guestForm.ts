import { z } from 'zod';

export interface GuestFormConfig {
  showBirthday: boolean;
  requireBirthday: boolean;
  showEmail: boolean;
  requireEmail: boolean;
  requirePhoneOtp: boolean;
  showWaJoin: boolean;
  requireWaJoin: boolean;
  customQuestionLabel: string;
  requireCustomQuestion: boolean;
}

export const DEFAULT_GUEST_FORM_CONFIG: GuestFormConfig = {
  showBirthday: true,
  requireBirthday: false,
  showEmail: true,
  requireEmail: false,
  requirePhoneOtp: true,
  showWaJoin: true,
  requireWaJoin: false,
  customQuestionLabel: '',
  requireCustomQuestion: false,
};

export const guestFormConfigSchema = z.object({
  showBirthday: z.boolean().default(true),
  requireBirthday: z.boolean().default(false),
  showEmail: z.boolean().default(true),
  requireEmail: z.boolean().default(false),
  requirePhoneOtp: z.boolean().default(true),
  showWaJoin: z.boolean().default(true),
  requireWaJoin: z.boolean().default(false),
  customQuestionLabel: z.string().trim().max(80).default(''),
  requireCustomQuestion: z.boolean().default(false),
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
