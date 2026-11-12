import { describe, expect, it } from 'vitest';
import { getAuthErrorMessage } from '@/lib/auth-error';

describe('getAuthErrorMessage', () => {
  it('explains the weak-password rejection in English', () => {
    expect(getAuthErrorMessage('Password is known to be weak and easy to guess, please choose a different one.', 'en'))
      .toBe('This password is too common or easy to guess. Try a longer, unique password that you do not use elsewhere.');
  });

  it('explains the weak-password rejection in Hindi', () => {
    expect(getAuthErrorMessage('Password is known to be weak and easy to guess, please choose a different one.', 'hi'))
      .toBe('यह पासवर्ड बहुत आम है या आसानी से अनुमान लगाया जा सकता है। लंबा और अलग पासवर्ड आज़माएं, जिसका उपयोग आप कहीं और नहीं करते।');
  });

  it('gives reset-link recovery guidance for an expired link', () => {
    expect(getAuthErrorMessage('Email link is invalid or has expired', 'en'))
      .toBe('This password reset link is invalid or expired. Request a new link and try again.');
  });
});