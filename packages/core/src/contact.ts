export const PHONE_MESSAGE = 'Must have its area code, or + and its country code';
export const EMAIL_MESSAGE = 'Must be a valid email address';
export const URL_MESSAGE = 'Must be a web address starting with https://';

// roux's contracts/email.json pattern, less its needless `\-` escapes; contact.test.ts checks it still matches.
export const emailPattern =
  /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;
const NORTH_AMERICAN = /^(?:\+1|1)?([2-9]\d{2}[2-9]\d{6})$/;
const INTERNATIONAL = /^\+[2-9]\d{7,14}$/;
const INTERNATIONAL_ANY = /^\+[1-9]\d{7,14}$/;

/** Turns what a person typed into E.164, or undefined when it is not a phone number. */
export function toE164(text: string, opts?: {northAmerican?: boolean}): string | undefined {
  if (text.includes('(0)')) {
    return undefined;
  }
  const stripped = text.replace(/[ \-().]/g, '');
  if (opts?.northAmerican === false) {
    return INTERNATIONAL_ANY.test(stripped) ? stripped : undefined;
  }
  const national = NORTH_AMERICAN.exec(stripped);
  if (national) {
    return `+1${national[1]}`;
  }
  return INTERNATIONAL.test(stripped) ? stripped : undefined;
}

/** Shows +1 and ten digits as (614) 555-0142; anything else is returned unchanged. */
export function phoneDisplay(e164: string): string {
  const match = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164);
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : e164;
}

export function isEmail(text: string): boolean {
  return emailPattern.test(text);
}

export function isWebUrl(text: string): boolean {
  try {
    const {protocol} = new URL(text);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}
