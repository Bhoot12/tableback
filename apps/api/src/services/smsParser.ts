export interface SmsAnalysis {
  encoding: 'GSM-7' | 'UNICODE';
  length: number;
  credits: number;
  singleLimit: number;
  multiLimit: number;
  warning: string | null;
}

// Basic GSM-7 check: any non-ASCII char (Hindi/Devanagari, emoji, smart quotes) triggers Unicode 70/67 split
const NON_GSM7_REGEX = /[^\x20-\x7E\r\n@£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ¤¡ÄÖÑÜ§¿äöñüà€^{}\[~\]|\\]/;

export function analyzeSmsText(text: string): SmsAnalysis {
  const length = text.length;
  const isUnicode = NON_GSM7_REGEX.test(text);

  if (isUnicode) {
    const singleLimit = 70;
    const multiLimit = 67;
    const credits = length === 0 ? 0 : length <= singleLimit ? 1 : Math.ceil(length / multiLimit);
    return {
      encoding: 'UNICODE',
      length,
      credits,
      singleLimit,
      multiLimit,
      warning:
        credits > 1
          ? `Hindi/Unicode detected (${credits} SMS credits per guest). Keep under 70 chars for 1 credit.`
          : 'Hindi/Unicode detected (70 chars max per credit).',
    };
  }

  const singleLimit = 160;
  const multiLimit = 153;
  const credits = length === 0 ? 0 : length <= singleLimit ? 1 : Math.ceil(length / multiLimit);
  return {
    encoding: 'GSM-7',
    length,
    credits,
    singleLimit,
    multiLimit,
    warning:
      credits > 1
        ? `Message exceeds 160 chars — consumes ${credits} SMS credits per recipient.`
        : null,
  };
}

export function isWithinPromoWindowIST(date = new Date()): { allowed: boolean; istHour: number; istFormatted: string } {
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  const istDate = new Date(istMs);
  const istHour = istDate.getUTCHours();
  const istMin = istDate.getUTCMinutes();
  const allowed = istHour >= 10 && istHour < 21;
  const ampm = istHour >= 12 ? 'PM' : 'AM';
  const h12 = istHour % 12 === 0 ? 12 : istHour % 12;
  return {
    allowed,
    istHour,
    istFormatted: `${h12}:${String(istMin).padStart(2, '0')} ${ampm} IST`,
  };
}

export function mapToDltTemplate(text: string): string {
  return text
    .replace(/\{\{name\}\}/g, '{#var#}')
    .replace(/\{\{code\}\}/g, '{#var#}')
    .replace(/\{\{cafe\}\}/g, '{#var#}')
    .replace(/\{\{expiry\}\}/g, '{#var#}');
}

export function interpolateTemplate(
  template: string,
  vars: { name: string; code: string; cafe: string; expiry?: string }
): string {
  return template
    .replace(/\{\{name\}\}/g, vars.name)
    .replace(/\{\{code\}\}/g, vars.code)
    .replace(/\{\{cafe\}\}/g, vars.cafe)
    .replace(/\{\{expiry\}\}/g, vars.expiry || '30 days');
}
