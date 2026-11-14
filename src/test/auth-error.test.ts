import { describe, expect, it } from 'vitest';
import { getAuthErrorMessage } from '@/lib/auth-error';

describe('getAuthErrorMessage', () => {
  it('gives simple minimum-length guidance for password rejections in English', () => {
    expect(getAuthErrorMessage('Password is known to be weak and easy to guess, please choose a different one.', 'en'))
      .toBe('Please choose a password with at least 6 characters. It can be easy to remember.');
  });

  it('gives simple minimum-length guidance for password rejections in Hindi', () => {
    expect(getAuthErrorMessage('Password is known to be weak and easy to guess, please choose a different one.', 'hi'))
      .toBe('कृपया कम से कम 6 अक्षरों या अंकों का पासवर्ड चुनें। ऐसा पासवर्ड रख सकते हैं जिसे याद रखना आसान हो।');
  });

  it('gives reset-link recovery guidance for an expired link', () => {
    expect(getAuthErrorMessage('Email link is invalid or has expired', 'en'))
      .toBe('This password reset link is invalid or expired. Request a new link and try again.');
  });
});