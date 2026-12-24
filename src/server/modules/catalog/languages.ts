export type LanguageSeed = {
  code: string;
  name: string;
  nativeName: string;
  direction: "LTR" | "RTL";
};

export const LANGUAGE_CATALOG: readonly LanguageSeed[] = [
  { code: "en", name: "English", nativeName: "English", direction: "LTR" },
  { code: "fa", name: "Persian", nativeName: "فارسی", direction: "RTL" },
  { code: "de", name: "German", nativeName: "Deutsch", direction: "LTR" },
  { code: "fr", name: "French", nativeName: "Français", direction: "LTR" },
  { code: "es", name: "Spanish", nativeName: "Español", direction: "LTR" },
  { code: "ar", name: "Arabic", nativeName: "العربية", direction: "RTL" },
  { code: "zh", name: "Chinese", nativeName: "中文", direction: "LTR" },
  { code: "ja", name: "Japanese", nativeName: "日本語", direction: "LTR" },
  { code: "ko", name: "Korean", nativeName: "한국어", direction: "LTR" },
  { code: "it", name: "Italian", nativeName: "Italiano", direction: "LTR" },
  { code: "pt", name: "Portuguese", nativeName: "Português", direction: "LTR" },
  { code: "tr", name: "Turkish", nativeName: "Türkçe", direction: "LTR" },
  { code: "ru", name: "Russian", nativeName: "Русский", direction: "LTR" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", direction: "LTR" },
];
