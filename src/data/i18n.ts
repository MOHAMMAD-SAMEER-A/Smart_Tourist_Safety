import type { LanguageCode } from '../types/safety';

export interface PhraseEntry {
  english: string;
  local: string;
  pronunciation: string;
  category: 'Medical' | 'Police' | 'Directions' | 'Urgent';
}

export interface TranslationBundle {
  label: string;
  nativeName: string;
  commandCenter: string;
  touristCompanion: string;
  splitDemo: string;
  digitalIdTitle: string;
  verifiedChain: string;
  tamperDetected: string;
  safetyScore: string;
  sosTitle: string;
  sosHint: string;
  checkInTitle: string;
  checkInNow: string;
  phrasebookTitle: string;
  emergencyNumbers: string;
  demoDisclaimer: string;
  offlineBanner: string;
  phrasebook: PhraseEntry[];
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    label: 'EN',
    nativeName: 'English',
    commandCenter: 'Command Center',
    touristCompanion: 'Tourist Companion',
    splitDemo: 'Split Demo',
    digitalIdTitle: 'Verified Digital Tourist ID',
    verifiedChain: 'Hash-Chain Verified',
    tamperDetected: 'Ledger Tamper Detected',
    safetyScore: 'Live Safety Score',
    sosTitle: 'SOS Emergency',
    sosHint: 'Hold 1.5s or tap for 3-second cancelable countdown',
    checkInTitle: 'Trip Check-In Dead-Man Timer',
    checkInNow: 'I Am Safe — Check In',
    phrasebookTitle: 'Emergency Phrasebook',
    emergencyNumbers: 'Local Emergency Helplines',
    demoDisclaimer: 'Interactive Demo: Emergency dispatch & SMS relays are simulated locally with no real 112/police calls.',
    offlineBanner: 'Offline mode active — cached Digital ID, emergency numbers & SMS packer remain available.',
    phrasebook: [
      { category: 'Urgent', english: 'Please help me, it is an emergency.', local: 'Please help me, it is an emergency.', pronunciation: 'Call 112 / local ERSS' },
      { category: 'Medical', english: 'I need a doctor / ambulance right away.', local: 'I need a doctor / ambulance right away.', pronunciation: 'Share exact GPS coordinates' },
      { category: 'Police', english: 'Take me to the nearest police station.', local: 'Take me to the nearest police station.', pronunciation: 'Show verified Digital ID' },
      { category: 'Directions', english: 'I am lost. Can you show the main road?', local: 'I am lost. Can you show the main road?', pronunciation: 'Use nearest safe zone marker' },
    ],
  },
  ta: {
    label: 'TA',
    nativeName: 'தமிழ்',
    commandCenter: 'கட்டுப்பாட்டு மையம்',
    touristCompanion: 'சுற்றுலா துணை',
    splitDemo: 'இரு திரை',
    digitalIdTitle: 'சரிபார்க்கப்பட்ட டிஜிட்டல் சுற்றுலா அடையாள அட்டை',
    verifiedChain: 'சங்கிலி சரிபார்க்கப்பட்டது',
    tamperDetected: 'தரவு மாற்றம் கண்டறியப்பட்டது',
    safetyScore: 'நேரடி பாதுகாப்பு மதிப்பெண்',
    sosTitle: 'SOS அவசரம்',
    sosHint: '1.5 வினாடி அழுத்தவும் அல்லது 3 வினாடி எண்ணிக்கை தொடங்க தட்டவும்',
    checkInTitle: 'பயண பாதுகாப்பு சரிபார்ப்பு கடிகாரம்',
    checkInNow: 'நான் பாதுகாப்பாக இருக்கிறேன்',
    phrasebookTitle: 'அவசர தமிழ் வாக்கியங்கள்',
    emergencyNumbers: 'உள்ளூர் அவசர எண்கள்',
    demoDisclaimer: 'செயல்விளக்க முறை: அவசர அனுப்பல் மற்றும் SMS அனைத்தும் உருவகப்படுத்தப்பட்டவை (உண்மையான 112 அழைப்புகள் இல்லை).',
    offlineBanner: 'இணையம் இல்லை — சேமிக்கப்பட்ட டிஜிட்டல் அட்டை, அவசர எண்கள் மற்றும் SMS பேக்கர் இயங்கும்.',
    phrasebook: [
      { category: 'Urgent', english: 'Please help me, it is an emergency.', local: 'தயவுசெய்து உதவுங்கள், இது அவசரநிலை.', pronunciation: 'Thayavuseydhu udhavungal, idhu avasaranilai.' },
      { category: 'Medical', english: 'I need a doctor / ambulance right away.', local: 'எனக்கு உடனடியாக மருத்துவர் / ஆம்புலன்ஸ் வேண்டும்.', pronunciation: 'Enakku udanadiyaga maruthuvar / ambulance vendum.' },
      { category: 'Police', english: 'Take me to the nearest police station.', local: 'என்னை அருகிலுள்ள காவல் நிலையத்திற்கு அழைத்துச் செல்லுங்கள்.', pronunciation: 'Ennai arugilulla kaaval nilaiyathirku azhaithu sellungal.' },
      { category: 'Directions', english: 'I am lost. Can you show the main road?', local: 'நான் வழி தவறிவிட்டேன். முக்கிய சாலையை காட்டுவீர்களா?', pronunciation: 'Naan vazhi thavarivitten. Mukkiya saalaiyai kaattuveergala?' },
    ],
  },
  hi: {
    label: 'HI',
    nativeName: 'हिन्दी',
    commandCenter: 'कमांड सेंटर',
    touristCompanion: 'पर्यटक साथी',
    splitDemo: 'स्प्लिट डेमो',
    digitalIdTitle: 'सत्यापित डिजिटल पर्यटक पहचान पत्र',
    verifiedChain: 'हैश-चेन सत्यापित',
    tamperDetected: 'लेजर छेड़छाड़ मिली',
    safetyScore: 'लाइव सुरक्षा स्कोर',
    sosTitle: 'SOS आपातकाल',
    sosHint: '1.5s दबाकर रखें या 3-सेकंड काउंटडाउन के लिए टैप करें',
    checkInTitle: 'ट्रिप चेक-इन टाइमर',
    checkInNow: 'मैं सुरक्षित हूँ — चेक-इन',
    phrasebookTitle: 'आपातकालीन हिन्दी वाक्यांश',
    emergencyNumbers: 'स्थानीय आपातकालीन हेल्पलाइन',
    demoDisclaimer: 'इंटरैक्टिव डेमो: आपातकालीन डिस्पैच और SMS सिमुलेटेड हैं (वास्तविक 112 कॉल नहीं जाती)।',
    offlineBanner: 'ऑफ़लाइन मोड सक्रिय — सहेजा गया डिजिटल आईडी, आपातकालीन नंबर और SMS पैकर उपलब्ध हैं।',
    phrasebook: [
      { category: 'Urgent', english: 'Please help me, it is an emergency.', local: 'कृपया मेरी मदद करें, यह आपात स्थिति है।', pronunciation: 'Kripya meri madad karein, yah aapat sthiti hai.' },
      { category: 'Medical', english: 'I need a doctor / ambulance right away.', local: 'मुझे तुरंत डॉक्टर / एम्बुलेंस चाहिए।', pronunciation: 'Mujhe turant doctor / ambulance chahiye.' },
      { category: 'Police', english: 'Take me to the nearest police station.', local: 'मुझे नजदीकी पुलिस स्टेशन ले चलिए।', pronunciation: 'Mujhe nazdeeki police station le chaliye.' },
      { category: 'Directions', english: 'I am lost. Can you show the main road?', local: 'मैं रास्ता भटक गया/गई हूँ। मुख्य सड़क किधर है?', pronunciation: 'Main raasta bhatak gaya/gayi hoon. Mukhya sadak kidhar hai?' },
    ],
  },
};

export const LANGUAGE_OPTIONS: { code: LanguageCode; label: string; nativeName: string }[] = [
  { code: 'en', label: 'EN', nativeName: 'English' },
  { code: 'ta', label: 'TA', nativeName: 'தமிழ்' },
  { code: 'hi', label: 'HI', nativeName: 'हिन्दी' },
];
