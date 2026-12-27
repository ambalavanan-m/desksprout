import { useEffect, useState } from 'react';
import { normalizeLocale, translate } from '../../shared/i18n';

export function useTranslation() {
  const [locale, setLocale] = useState('en');

  useEffect(() => {
    let active = true;
    void window.deskSprout.settings.get().then((settings) => {
      if (active) setLocale(normalizeLocale(settings.locale));
    });
    const unsubscribe = window.deskSprout.settings.onChanged((settings) => {
      setLocale(normalizeLocale(settings.locale));
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return {
    locale,
    t: (key: string, params?: Record<string, string | number>) =>
      translate(locale, key, params),
  };
}
