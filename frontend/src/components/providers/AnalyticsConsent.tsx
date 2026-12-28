'use client';

import { useEffect, useRef, useState } from 'react';
import { GoogleTagManager } from '@next/third-parties/google';
import { useLanguage } from '@/contexts/LanguageContext';
import { ANALYTICS_CONSENT_KEY, getAnalyticsChoice, type AnalyticsChoice } from '@/lib/analytics';
import type { AnalyticsConfig } from '@/data/analyticsConfig';

export default function AnalyticsConsent({ config }: { config: AnalyticsConfig }) {
  const { locale } = useLanguage();
  const [choice, setChoice] = useState<AnalyticsChoice | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const manageRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const saved = getAnalyticsChoice();
      setChoice(saved);
      setOpen(saved === null && config.enabled);
      setReady(true);
    });
    return () => { active = false; };
  }, [config.enabled]);

  useEffect(() => {
    if (!ready || choice !== null || manualOpen) return;
    const onScroll = () => {
      if (window.scrollY > 120 && !panelRef.current?.contains(document.activeElement)) setOpen(false);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [ready, choice, manualOpen]);

  useEffect(() => {
    if (open && manualOpen) panelRef.current?.focus({ preventScroll: true });
  }, [open, manualOpen]);

  const returnFocus = () => window.requestAnimationFrame(() => manageRef.current?.focus({ preventScroll: true }));
  const close = () => {
    setOpen(false);
    setManualOpen(false);
    returnFocus();
  };

  const choose = (next: AnalyticsChoice) => {
    const previous = choice;
    try { window.localStorage.setItem(ANALYTICS_CONSENT_KEY, next); } catch { return; }
    setChoice(next);
    setOpen(false);
    setManualOpen(false);
    returnFocus();
    if (previous === 'granted' && next === 'denied') window.location.reload();
  };

  return <>
    {ready && choice === 'granted' && config.enabled && <GoogleTagManager gtmId={config.gtmId} />}
    {ready && <div className="analytics-consent" data-open={open}>
      <button ref={manageRef} type="button" className="analytics-consent-manage" hidden={open} aria-expanded={open} aria-controls="analytics-consent-panel" onClick={() => { setManualOpen(true); setOpen(true); }}>{locale === 'es' ? 'Privacidad y analítica' : 'Privacy and analytics'}</button>
      {open && <div id="analytics-consent-panel" ref={panelRef} tabIndex={-1} role="region" aria-label={locale === 'es' ? 'Preferencias de analítica' : 'Analytics preferences'} className="analytics-consent-panel">
        <div className="analytics-consent-panel-head"><p>{!config.enabled ? (locale === 'es' ? 'La analítica está desactivada en este sitio. Puedes revocar una autorización anterior.' : 'Analytics is disabled on this site. You can revoke a previous permission.') : (locale === 'es' ? '¿Permites analítica para entender el uso del sitio? Solo se activará Google Tag Manager si aceptas. Puedes cambiar tu elección después.' : 'Allow analytics to understand how this site is used? Google Tag Manager loads only if you accept. You can change your choice later.')}</p><button type="button" onClick={close} aria-label={locale === 'es' ? 'Cerrar preferencias' : 'Close preferences'}>×</button></div>
        <div className="analytics-consent-actions">
          <button type="button" onClick={() => choose('denied')}>{locale === 'es' ? 'Rechazar' : 'Decline'}</button>
          <button type="button" disabled={!config.enabled} onClick={() => choose('granted')}>{locale === 'es' ? 'Aceptar analítica' : 'Accept analytics'}</button>
        </div>
      </div>}
    </div>}
  </>;
}
