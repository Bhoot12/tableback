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
    name: 'Classic Cream',
    tag: 'Warm',
    swatchBg: '#F7F1E3',
    swatchAccent: '#B58A42',
    headerBg: 'bg-[#F7F1E3]',
    headerBorder: 'border-[#E6DFD3]',
    badgeClass: 'text-[#966F2F]',
    titleClass: 'text-[#1F1A17]',
    subTextClass: 'text-[#6B6056]',
    accentTextClass: 'text-[#966F2F]',
    canvasHeaderBg: '#F7F1E3',
    canvasBadgeColor: '#966F2F',
    canvasTitleColor: '#1F1A17',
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
    swatchBg: '#1F1A17',
    swatchAccent: '#E5C687',
    headerBg: 'bg-gradient-to-br from-[#231D19] to-[#14100E]',
    headerBorder: 'border-[#B58A42]/50',
    badgeClass: 'text-[#E5C687]',
    titleClass: 'text-[#FAF7F2]',
    subTextClass: 'text-[#D8CEBF]',
    accentTextClass: 'text-[#E5C687]',
    canvasHeaderBg: '#1F1A17',
    canvasBadgeColor: '#E5C687',
    canvasTitleColor: '#FAF7F2',
    dark: true,
  },
  {
    id: 'matcha_fresh',
    name: 'Botanical Matcha',
    tag: 'Fresh',
    swatchBg: '#E7F3EC',
    swatchAccent: '#2D6A4F',
    headerBg: 'bg-gradient-to-br from-[#EAF5EE] to-[#DCEEE3]',
    headerBorder: 'border-[#B5D6C2]',
    badgeClass: 'text-[#2D6A4F]',
    titleClass: 'text-[#163125]',
    subTextClass: 'text-[#446756]',
    accentTextClass: 'text-[#2D6A4F]',
    canvasHeaderBg: '#EAF5EE',
    canvasBadgeColor: '#2D6A4F',
    canvasTitleColor: '#163125',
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
