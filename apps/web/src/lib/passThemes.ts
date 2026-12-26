export type PassThemeId =
  | 'warm_cream'
  | 'cute_pastel'
  | 'midnight_vip'
  | 'matcha_fresh'
  | 'jaipur_clay'
  | 'festive_gold';

export interface PassThemeStyle {
  id: PassThemeId;
  name: string;
  tag: string;
  swatchBg: string;
  swatchAccent: string;
  headerBg: string;
  headerBorder: string;
  badgeClass: string;
  titleClass: string;
  subTextClass: string;
  accentTextClass: string;
  canvasHeaderBg: string;
  canvasBadgeColor: string;
  canvasTitleColor: string;
  dark?: boolean;
}

export const PASS_THEMES: PassThemeStyle[] = [
  {
    id: 'warm_cream',
    name: 'Porcelain Spruce',
    tag: 'Signature',
    swatchBg: '#F6F8F7',
    swatchAccent: '#D94F2A',
    headerBg: 'bg-[#EEF1EC]',
    headerBorder: 'border-[#D7DDD5]',
    badgeClass: 'text-[#BC3F1E]',
    titleClass: 'text-[#0D241C]',
    subTextClass: 'text-[#465850]',
    accentTextClass: 'text-[#BC3F1E]',
    canvasHeaderBg: '#EEF1EC',
    canvasBadgeColor: '#BC3F1E',
    canvasTitleColor: '#0D241C',
  },
  {
    id: 'cute_pastel',
    name: 'Cute Pastel',
    tag: 'Cute',
    swatchBg: '#FFEBF0',
    swatchAccent: '#E06C8E',
    headerBg: 'bg-gradient-to-br from-[#FFF0F5] via-[#FFF6E9] to-[#EEFAF4]',
    headerBorder: 'border-[#F5C6D4]',
    badgeClass: 'text-[#C94F73]',
    titleClass: 'text-[#3A222C]',
    subTextClass: 'text-[#7A5463]',
    accentTextClass: 'text-[#C94F73]',
    canvasHeaderBg: '#FFF0F5',
    canvasBadgeColor: '#C94F73',
    canvasTitleColor: '#3A222C',
  },
  {
    id: 'midnight_vip',
    name: 'Midnight VIP',
    tag: 'Luxury',
    swatchBg: '#0D241C',
    swatchAccent: '#E5C687',
    headerBg: 'bg-gradient-to-br from-[#16382C] to-[#0D241C]',
    headerBorder: 'border-[#D94F2A]/45',
    badgeClass: 'text-[#E5C687]',
    titleClass: 'text-[#F6F8F7]',
    subTextClass: 'text-[#C6D0CA]',
    accentTextClass: 'text-[#E5C687]',
    canvasHeaderBg: '#0D241C',
    canvasBadgeColor: '#E5C687',
    canvasTitleColor: '#F6F8F7',
    dark: true,
  },
  {
    id: 'matcha_fresh',
    name: 'Botanical Matcha',
    tag: 'Fresh',
    swatchBg: '#E8F6EE',
    swatchAccent: '#146C43',
    headerBg: 'bg-gradient-to-br from-[#E8F6EE] to-[#D9EFE3]',
    headerBorder: 'border-[#B5D6C2]',
    badgeClass: 'text-[#146C43]',
    titleClass: 'text-[#0D241C]',
    subTextClass: 'text-[#465850]',
    accentTextClass: 'text-[#146C43]',
    canvasHeaderBg: '#E8F6EE',
    canvasBadgeColor: '#146C43',
    canvasTitleColor: '#0D241C',
  },
  {
    id: 'jaipur_clay',
    name: 'Jaipur Clay',
    tag: 'Artisan',
    swatchBg: '#FAECE1',
    swatchAccent: '#B85A3A',
    headerBg: 'bg-gradient-to-br from-[#FBF0E6] to-[#F4DEC9]',
    headerBorder: 'border-[#DFB195]',
    badgeClass: 'text-[#A04728]',
    titleClass: 'text-[#2E1A12]',
    subTextClass: 'text-[#755040]',
    accentTextClass: 'text-[#A04728]',
    canvasHeaderBg: '#FBF0E6',
    canvasBadgeColor: '#A04728',
    canvasTitleColor: '#2E1A12',
  },
  {
    id: 'festive_gold',
    name: 'Indian Festive',
    tag: 'Festive',
    swatchBg: '#FFF3D4',
    swatchAccent: '#D97706',
    headerBg: 'bg-gradient-to-br from-[#FFF6DF] via-[#FDE8BD] to-[#FCE0C2]',
    headerBorder: 'border-[#E6A946]',
    badgeClass: 'text-[#B45309]',
    titleClass: 'text-[#3A1E08]',
    subTextClass: 'text-[#784A1E]',
    accentTextClass: 'text-[#B45309]',
    canvasHeaderBg: '#FFF4D6',
    canvasBadgeColor: '#B45309',
    canvasTitleColor: '#3A1E08',
  },
];

export function getPassTheme(id?: string | null): PassThemeStyle {
  return PASS_THEMES.find((t) => t.id === id) || PASS_THEMES[0];
}
