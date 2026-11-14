import type { Language } from '@/lib/i18n';

export function getAuthErrorMessage(message: string, language: Language): string {
  const normalized = message.toLowerCase();
  const weakPassword = ['weak password', 'easy to guess', 'known to be weak', 'hibp', 'pwned']
    .some((phrase) => normalized.includes(phrase));

  if (weakPassword) {
    return language === 'hi'
      ? 'कृपया कम से कम 6 अक्षरों या अंकों का पासवर्ड चुनें। ऐसा पासवर्ड रख सकते हैं जिसे याद रखना आसान हो।'
      : 'Please choose a password with at least 6 characters. It can be easy to remember.';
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