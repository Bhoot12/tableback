export type VerticalType =
  | 'cafe'
  | 'sweets_snacks'
  | 'gym'
  | 'corner_shop'
  | 'salon'
  | 'generic';

export type WaLinkKind = 'channel' | 'community' | 'group';
export type OtpMode = 'off' | 'on_high_value_reward_claim' | 'always';
export type SupportedLocale = 'en' | 'hinglish' | 'hi';

export interface VerticalPreset {
  verticalType: VerticalType;
  displayName: string;
  verticalLabel: string;
  singularItemLabel: string;
  memberLabel: string;
  unitLabel: 'stamps' | 'check-ins' | 'visits';
  defaultLocale: SupportedLocale;
  billPresets: number[];
  defaultOtpMode: OtpMode;
  counterDefaultMode: 'scan' | 'type';
  rushStampOnlyDefault: boolean;
  defaultOfferBadge: string;
  defaultOfferTitle: string;
  defaultStampTarget: number;
  defaultStampReward: string;
}

export const BILL_PRESETS: Record<VerticalType, number[]> = {
  cafe: [30, 50, 80, 110, 140, 160, 200],
  sweets_snacks: [30, 50, 100, 140, 250, 500],
  gym: [500, 1000, 1500, 3000, 4000, 12000],
  corner_shop: [20, 30, 40, 50, 60, 80, 100],
  salon: [150, 300, 500, 800, 1200],
  generic: [50, 100, 150, 250, 500],
};

export const VERTICAL_PRESETS: Record<VerticalType, VerticalPreset> = {
  cafe: {
    verticalType: 'cafe',
    displayName: 'Cafe / Chai / Bakery',
    verticalLabel: 'shop',
    singularItemLabel: 'drink',
    memberLabel: 'guest',
    unitLabel: 'stamps',
    defaultLocale: 'en',
    billPresets: BILL_PRESETS.cafe,
    defaultOtpMode: 'off',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: true,
    defaultOfferBadge: 'Welcome reward',
    defaultOfferTitle: 'Free extra kulhad chai on next visit',
    defaultStampTarget: 6,
    defaultStampReward: 'Free cup',
  },
  sweets_snacks: {
    verticalType: 'sweets_snacks',
    displayName: 'Sweets, Namkeen & Snacks',
    verticalLabel: 'shop',
    singularItemLabel: 'order',
    memberLabel: 'guest',
    unitLabel: 'stamps',
    defaultLocale: 'hinglish',
    billPresets: BILL_PRESETS.sweets_snacks,
    defaultOtpMode: 'off',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: false,
    defaultOfferBadge: 'Welcome treat',
    defaultOfferTitle: 'Free mini samosa / sweet bite on next order',
    defaultStampTarget: 6,
    defaultStampReward: 'Free snack box',
  },
  gym: {
    verticalType: 'gym',
    displayName: 'Gym / Fitness Studio',
    verticalLabel: 'gym',
    singularItemLabel: 'check-in',
    memberLabel: 'member',
    unitLabel: 'check-ins',
    defaultLocale: 'en',
    billPresets: BILL_PRESETS.gym,
    defaultOtpMode: 'off',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: true,
    defaultOfferBadge: 'Streak perk',
    defaultOfferTitle: '1 free guest workout pass for a friend',
    defaultStampTarget: 10,
    defaultStampReward: '1 free PT intro / shake',
  },
  corner_shop: {
    verticalType: 'corner_shop',
    displayName: 'Small Shop / Corner Store',
    verticalLabel: 'shop',
    singularItemLabel: 'visit',
    memberLabel: 'regular',
    unitLabel: 'stamps',
    defaultLocale: 'hinglish',
    billPresets: BILL_PRESETS.corner_shop,
    defaultOtpMode: 'off',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: true,
    defaultOfferBadge: 'Regular reward',
    defaultOfferTitle: 'Free small addon on your next visit',
    defaultStampTarget: 6,
    defaultStampReward: 'Free bonus item',
  },
  salon: {
    verticalType: 'salon',
    displayName: 'Salon / Spa / Clinic',
    verticalLabel: 'salon',
    singularItemLabel: 'visit',
    memberLabel: 'client',
    unitLabel: 'visits',
    defaultLocale: 'en',
    billPresets: BILL_PRESETS.salon,
    defaultOtpMode: 'off',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: false,
    defaultOfferBadge: 'Welcome reward',
    defaultOfferTitle: '₹150 off your next appointment',
    defaultStampTarget: 5,
    defaultStampReward: 'Free add-on service',
  },
  generic: {
    verticalType: 'generic',
    displayName: 'Local Business',
    verticalLabel: 'business',
    singularItemLabel: 'visit',
    memberLabel: 'guest',
    unitLabel: 'stamps',
    defaultLocale: 'en',
    billPresets: BILL_PRESETS.generic,
    defaultOtpMode: 'off',
    counterDefaultMode: 'scan',
    rushStampOnlyDefault: false,
    defaultOfferBadge: 'Welcome reward',
    defaultOfferTitle: 'Special reward on your next visit',
    defaultStampTarget: 5,
    defaultStampReward: 'Free reward',
  },
};

export function resolveVerticalPreset(raw?: string | null): VerticalPreset {
  if (raw && raw in VERTICAL_PRESETS) {
    return VERTICAL_PRESETS[raw as VerticalType];
  }
  return VERTICAL_PRESETS.generic;
}

export const LOCKED_ECONOMICS = {
  SETUP_FEE_INR: 0,
  FREE_SURVIVAL_MAX_ACTIVE_PASSES: 250,
  DAYS_1_7_PILOT_MSG_CAP: 5,
  MARKETING_WALLET_BASE_INR: 1.35,
  META_MARKETING_COST_INR: 0.95,
  META_UTILITY_COST_INR: 0.14,
  PACK_25_MARKETING_BASE_INR: 33.75,
  PACK_25_MARKETING_GST_INCL_INR: 39.83,
  PACK_75_MARKETING_BASE_INR: 101.25,
  PACK_370_MARKETING_BASE_INR: 500,
  PACK_740_MARKETING_BASE_INR: 1000,
} as const;
