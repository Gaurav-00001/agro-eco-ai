import type { Language } from '@/lib/i18n';

export function getAuthErrorMessage(message: string, language: Language): string {
  const normalized = message.toLowerCase();
  const weakPassword = ['weak password', 'easy to guess', 'known to be weak', 'hibp', 'pwned']
    .some((phrase) => normalized.includes(phrase));

  if (weakPassword) {
    return language === 'hi'
      ? 'यह पासवर्ड बहुत आम है या आसानी से अनुमान लगाया जा सकता है। लंबा और अलग पासवर्ड आज़माएं, जिसका उपयोग आप कहीं और नहीं करते।'
      : 'This password is too common or easy to guess. Try a longer, unique password that you do not use elsewhere.';
  }

  const resetLinkError = normalized.includes('expired') ||
    ((normalized.includes('invalid') || normalized.includes('missing')) &&
      (normalized.includes('link') || normalized.includes('otp') || normalized.includes('token')));

  if (resetLinkError) {
    return language === 'hi'
      ? 'पासवर्ड रीसेट लिंक गलत है या इसकी समय-सीमा समाप्त हो गई है। नया लिंक मांगकर फिर कोशिश करें।'
      : 'This password reset link is invalid or expired. Request a new link and try again.';
  }

  return message;
}