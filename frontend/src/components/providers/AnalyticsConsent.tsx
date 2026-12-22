'use client';

import { useEffect, useState } from 'react';
import { GoogleTagManager } from '@next/third-parties/google';
import { useLanguage } from '@/contexts/LanguageContext';
import { ANALYTICS_CONSENT_KEY, getAnalyticsChoice, type AnalyticsChoice } from '@/lib/analytics';

const GTM_ID = 'GTM-MWH2HPZ6';

export default function AnalyticsConsent() {
  const { locale } = useLanguage();
  const [choice, setChoice] = useState<AnalyticsChoice | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const saved = getAnalyticsChoice();
      setChoice(saved);
      setOpen(saved === null);
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  const choose = (next: AnalyticsChoice) => {
    const previous = choice;
    try { window.localStorage.setItem(ANALYTICS_CONSENT_KEY, next); } catch { return; }
    setChoice(next);
    setOpen(false);
    if (previous === 'granted' && next === 'denied') window.location.reload();
  };

  return <>
    {ready && choice === 'granted' && <GoogleTagManager gtmId={GTM_ID} />}
    {ready && <div className="analytics-consent">
      {open ? <div role="region" aria-label={locale === 'es' ? 'Preferencias de analítica' : 'Analytics preferences'} className="analytics-consent-panel">
        <p>{locale === 'es' ? '¿Permites analítica para entender el uso del sitio? Solo se activará Google Tag Manager si aceptas. Puedes cambiar tu elección después.' : 'Allow analytics to understand how this site is used? Google Tag Manager loads only if you accept. You can change your choice later.'}</p>
        <div className="analytics-consent-actions">
          <button type="button" onClick={() => choose('denied')}>{locale === 'es' ? 'Rechazar' : 'Decline'}</button>
          <button type="button" onClick={() => choose('granted')}>{locale === 'es' ? 'Aceptar analítica' : 'Accept analytics'}</button>
        </div>
      </div> : <button type="button" className="analytics-consent-manage" onClick={() => setOpen(true)}>{locale === 'es' ? 'Privacidad y analítica' : 'Privacy and analytics'}</button>}
    </div>}
  </>;
}
