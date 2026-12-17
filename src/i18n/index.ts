import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { MESSAGES, type Locale } from './messages';
import { SW_TEXT } from './swahili';

interface LocaleState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

function deviceLocale(): Locale {
  return getLocales()[0]?.languageCode === 'sw' ? 'sw' : 'en';
}

/** The chosen language is kept on the device. It starts from the phone's language on first launch. */
export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: deviceLocale(),
      setLocale: (locale) => set({ locale }),
    }),
    {
      name: 'kfz.locale',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

/**
 * Translate text in the current language. `key` is either a dotted message key (for example
 * `tabs.home`) or the English text itself. Missing Kiswahili text falls back to English.
 */
export function t(key: string): string {
  const { locale } = useLocaleStore.getState();
  const english = (MESSAGES.en as Record<string, string>)[key] ?? key;
  if (locale !== 'sw') return english;
  return (MESSAGES.sw as Record<string, string>)[key] ?? SW_TEXT[key] ?? english;
}

export function useTranslation() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  return { locale, setLocale, t };
}
