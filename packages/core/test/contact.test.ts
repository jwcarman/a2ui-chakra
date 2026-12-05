import {describe, expect, it} from 'vitest';
import email from './fixtures/roux/email.json';
import phone from './fixtures/roux/phone.json';
import {
  EMAIL_MESSAGE,
  emailPattern,
  PHONE_MESSAGE,
  URL_MESSAGE,
  isEmail,
  isWebUrl,
  phoneDisplay,
  toE164,
} from '../src/contact';

describe('toE164', () => {
  it.each(Object.entries(phone.e164))('maps %j to %s', (input, expected) => {
    expect(toE164(input)).toBe(expected);
  });

  it.each(phone.invalid)('refuses %j', input => {
    expect(toE164(input)).toBeUndefined();
  });

  it("uses roux's message", () => {
    expect(PHONE_MESSAGE).toBe(phone.message);
  });

  it('refuses a ten-digit number and accepts country-coded ones when North American is off', () => {
    const off = {northAmerican: false};
    expect(toE164('6145550142', off)).toBeUndefined();
    expect(toE164('+16145550142', off)).toBe('+16145550142');
    expect(toE164('+44 20 7946 0958', off)).toBe('+442079460958');
  });
});

describe('phoneDisplay', () => {
  it('formats a North American number', () => {
    expect(phoneDisplay('+16145550142')).toBe('(614) 555-0142');
  });

  it('leaves other numbers unchanged', () => {
    expect(phoneDisplay('+442079460958')).toBe('+442079460958');
  });
});

describe('isEmail', () => {
  it.each(email.valid)('accepts %j', text => {
    expect(isEmail(text)).toBe(true);
  });

  it.each(email.invalid)('refuses %j', text => {
    expect(isEmail(text)).toBe(false);
  });

  // A `-` at the end of a character class needs no escape; roux's pattern escapes it, ours doesn't. Otherwise the same.
  it("compiles roux's pattern", () => {
    expect(emailPattern.source).toBe(new RegExp(email.pattern.replaceAll('\\-]', '-]')).source);
  });

  it("uses roux's message", () => {
    expect(EMAIL_MESSAGE).toBe(email.message);
  });
});

describe('isWebUrl', () => {
  it.each(['https://example.com/a?b', 'http://x.io'])('accepts %j', text => {
    expect(isWebUrl(text)).toBe(true);
  });

  it.each(['javascript:alert(1)', 'ftp://x.io', 'example.com', ''])('refuses %j', text => {
    expect(isWebUrl(text)).toBe(false);
  });

  it('has its message', () => {
    expect(URL_MESSAGE).toBe('Must be a web address starting with https://');
  });
});
