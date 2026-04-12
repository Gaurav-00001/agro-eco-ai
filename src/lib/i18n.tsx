import React, { createContext, useContext, useState, useCallback } from 'react';

export type Language = 'en' | 'hi';

const translations = {
  en: {
    // Auth
    login: 'Login',
    signup: 'Sign Up',
    email: 'Email',
    password: 'Password',
    fullName: 'Full Name',
    forgotPassword: 'Forgot Password?',
    resetPassword: 'Reset Password',
    sendResetLink: 'Send Reset Link',
    backToLogin: 'Back to Login',
    noAccount: "Don't have an account?",
    haveAccount: 'Already have an account?',
    loginSubtitle: 'Sign in to your agro-ecosystem platform',
    signupSubtitle: 'Create your account to get started',
    resetSubtitle: 'Enter your email to receive a reset link',
    
    // Nav
    dashboard: 'Dashboard',
    wheatManagement: 'Wheat Management',
    oilPalmAnalytics: 'Oil Palm Analytics',
    livestockTracking: 'Livestock Tracking',
    marketInsights: 'Market Insights',
    language: 'Language',
    logout: 'Logout',
    
    // Dashboard
    welcomeBack: 'Welcome Back',
    dashboardSubtitle: 'Overview of your agro-ecosystem',
    totalPlots: 'Total Plots',
    totalLivestock: 'Total Livestock',
    healthyTrees: 'Healthy Trees',
    totalArea: 'Total Area',
    
    // Wheat
    wheatPlots: 'Wheat Plots',
    addPlot: 'Add Plot',
    plotName: 'Plot Name',
    length: 'Length (m)',
    breadth: 'Breadth (m)',
    area: 'Area (m²)',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    
    // Livestock
    animalManagement: 'Animal Management',
    addAnimal: 'Add Animal',
    tagId: 'Tag ID',
    species: 'Species',
    healthScore: 'Health Score',
    capturePhoto: 'Capture Photo',
    notes: 'Notes',
    photo: 'Photo',
    
    // Oil Palm
    healthMonitoring: 'Health Monitoring',
    addTree: 'Add Tree',
    treeId: 'Tree ID',
    status: 'Status',
    healthy: 'Healthy',
    infected: 'Infected',
    pendingScan: 'Pending Scan',
    lastScan: 'Last Scan',
    location: 'Location',
    
    // Market
    marketOverview: 'Market Overview',
    comingSoon: 'Coming Soon',
    marketDesc: 'Real-time market data and insights will appear here.',
    
    // AI Analysis
    analyzeWithAI: 'Analyze with AI',
    analyzing: 'Analyzing...',
    aiAnalysis: 'AI Analysis',
    retake: 'Retake',
    breed: 'Breed',
    aiHealthReport: 'AI Health Report',
    captureAndAnalyze: 'Capture & Analyze',
    
    // Crop Advisory
    cropAdvisory: 'Smart Crop Advisory',
    cropAdvisoryDesc: 'Ask any farming question — get expert AI advice in simple language',
    askAnything: 'Ask me anything about farming!',
    cropAdvisoryHint: 'Tap a question below or type your own',
    typeQuestion: 'Type your farming question...',
    clearChat: 'Clear',
    noResponse: 'No response received. Please try again.',

    sqm: 'm²',
  },
  hi: {
    login: 'लॉगिन',
    signup: 'साइन अप',
    email: 'ईमेल',
    password: 'पासवर्ड',
    fullName: 'पूरा नाम',
    forgotPassword: 'पासवर्ड भूल गए?',
    resetPassword: 'पासवर्ड रीसेट',
    sendResetLink: 'रीसेट लिंक भेजें',
    backToLogin: 'लॉगिन पर वापस जाएं',
    noAccount: 'खाता नहीं है?',
    haveAccount: 'पहले से खाता है?',
    loginSubtitle: 'अपने कृषि-पारिस्थितिकी मंच में साइन इन करें',
    signupSubtitle: 'शुरू करने के लिए अपना खाता बनाएं',
    resetSubtitle: 'रीसेट लिंक प्राप्त करने के लिए अपना ईमेल दर्ज करें',
    
    dashboard: 'डैशबोर्ड',
    wheatManagement: 'गेहूं प्रबंधन',
    oilPalmAnalytics: 'ऑयल पाम एनालिटिक्स',
    livestockTracking: 'पशुधन ट्रैकिंग',
    marketInsights: 'बाजार अंतर्दृष्टि',
    language: 'भाषा',
    logout: 'लॉगआउट',
    
    welcomeBack: 'वापस स्वागत है',
    dashboardSubtitle: 'आपके कृषि-पारिस्थितिकी का अवलोकन',
    totalPlots: 'कुल भूखंड',
    totalLivestock: 'कुल पशुधन',
    healthyTrees: 'स्वस्थ पेड़',
    totalArea: 'कुल क्षेत्रफल',
    
    wheatPlots: 'गेहूं के भूखंड',
    addPlot: 'भूखंड जोड़ें',
    plotName: 'भूखंड का नाम',
    length: 'लंबाई (मी)',
    breadth: 'चौड़ाई (मी)',
    area: 'क्षेत्रफल (वर्ग मी)',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    delete: 'हटाएं',
    edit: 'संपादित करें',
    
    animalManagement: 'पशु प्रबंधन',
    addAnimal: 'पशु जोड़ें',
    tagId: 'टैग आईडी',
    species: 'प्रजाति',
    healthScore: 'स्वास्थ्य स्कोर',
    capturePhoto: 'फोटो लें',
    notes: 'टिप्पणियाँ',
    photo: 'फोटो',
    
    healthMonitoring: 'स्वास्थ्य निगरानी',
    addTree: 'पेड़ जोड़ें',
    treeId: 'पेड़ आईडी',
    status: 'स्थिति',
    healthy: 'स्वस्थ',
    infected: 'संक्रमित',
    pendingScan: 'स्कैन लंबित',
    lastScan: 'अंतिम स्कैन',
    location: 'स्थान',
    
    marketOverview: 'बाजार अवलोकन',
    comingSoon: 'जल्द आ रहा है',
    marketDesc: 'रीयल-टाइम बाजार डेटा और अंतर्दृष्टि यहां दिखाई देगी।',
    
    // AI Analysis
    analyzeWithAI: 'AI से जांच करें',
    analyzing: 'जांच हो रही है...',
    aiAnalysis: 'AI विश्लेषण',
    retake: 'दोबारा लें',
    breed: 'नस्ल',
    aiHealthReport: 'AI स्वास्थ्य रिपोर्ट',
    captureAndAnalyze: 'फोटो लें और जांचें',
    
    // Crop Advisory
    cropAdvisory: 'स्मार्ट फसल सलाहकार',
    cropAdvisoryDesc: 'खेती से जुड़ा कोई भी सवाल पूछें — आसान भाषा में AI सलाह पाएं',
    askAnything: 'खेती के बारे में कुछ भी पूछें!',
    cropAdvisoryHint: 'नीचे कोई सवाल चुनें या अपना खुद का लिखें',
    typeQuestion: 'अपना खेती का सवाल लिखें...',
    clearChat: 'मिटाएं',
    noResponse: 'कोई जवाब नहीं मिला। कृपया फिर से कोशिश करें।',

    sqm: 'वर्ग मी',
  },
} as const;

type TranslationKey = keyof typeof translations.en;

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');

  const t = useCallback(
    (key: TranslationKey): string => {
      return translations[language][key] || key;
    },
    [language]
  );

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within I18nProvider');
  return context;
}
