'use client';

import { useEffect, useRef, useState } from 'react';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import type { SiteConfig } from '@/data/config';
import { publicPath } from '@/lib/publicRoutes';
import { budgetRanges, categories, progressState, questionById, summary, urgentQuestion, validateAll, welcome, type Answer, type ContactAnswer, type Locale, type Question } from './flow';
import { useContactFlow } from './ContactFlowProvider';
import { callRequest, projectRequest, requestIdentity, whatsappUrl, type CallFields } from './request';
import styles from './conversation.module.css';
import Acceptance from './Acceptance';
import { isServiceKind, recordAcceptedLead, trackEvent } from '@/lib/analytics';

const ui = {
  es: { demo: 'Demostración local · sin envíos reales', call: 'Solicitar una llamada', back: 'Atrás', next: 'Continuar', review: 'Resumen editable', edit: 'Editar', progress: 'Paso', of: 'de', name: 'Nombre', email: 'Correo', country: 'País (opcional)', phone: 'Teléfono (opcional)', clp: 'CLP', usd: 'USD', discuss: 'Prefiero conversarlo.', omit: 'No tengo un presupuesto definido', orientative: 'Montos orientativos para conversar sobre el alcance; no son cotizaciones ni precios garantizados.', consent: 'Consentimiento pendiente de texto definitivo (solo demostración).', submit: 'Simular envío', accept: 'Simular aceptación', fail: 'Simular error', accepted: 'Solicitud aceptada en la simulación. No se registró ni envió nada.', failed: 'Error simulado. Tus respuestas siguen disponibles.', retry: 'Reintentar simulación', reset: 'Nueva conversación', required: 'Completa esta respuesta para continuar.', too_short: 'Escribe al menos 15 caracteres.', too_long: 'Máximo 1.500 caracteres.', invalid: 'Selecciona una opción válida.', intro: 'Selecciona una opción para comenzar.', simulated: 'Esta vista no envía datos ni solicita una llamada.', callTitle: 'Solicitar una llamada', callNote: 'Solicitud de coordinación. No se reserva una hora.', reason: 'Motivo', availability: 'Disponibilidad horaria', timezone: 'Zona horaria', message: 'Mensaje opcional', close: 'Cerrar', noSend: 'Sin envío en esta demostración', urgent: 'Puedes ir directamente a la descripción y tus datos o continuar el cuestionario. No se promete atención inmediata.' },
  en: { demo: 'Local demo · no real submissions', call: 'Request a call', back: 'Back', next: 'Continue', review: 'Editable summary', edit: 'Edit', progress: 'Step', of: 'of', name: 'Name', email: 'Email', country: 'Country (optional)', phone: 'Phone (optional)', clp: 'CLP', usd: 'USD', discuss: "I'd rather discuss it.", omit: 'I do not have a defined budget', orientative: 'Indicative amounts to discuss the scope; these are not quotes or guaranteed prices.', consent: 'Consent wording pending approval (demo only).', submit: 'Simulate submission', accept: 'Simulate acceptance', fail: 'Simulate error', accepted: 'Request accepted in this simulation. Nothing was saved or sent.', failed: 'Simulated error. Your answers are still available.', retry: 'Retry simulation', reset: 'New conversation', required: 'Please answer before continuing.', too_short: 'Please write at least 15 characters.', too_long: 'Maximum 1,500 characters.', invalid: 'Choose a valid option.', intro: 'Choose an option to begin.', simulated: 'This page does not send data or request a call.', callTitle: 'Request a call', callNote: 'This requests coordination; it does not book a time.', reason: 'Reason', availability: 'Availability', timezone: 'Time zone', message: 'Optional message', close: 'Close', noSend: 'No submission in this demo', urgent: 'You can go straight to the description and your contact details or continue the questionnaire. Immediate attention is not promised.' },
};

function QuestionField({ question, value, locale, categoryId, errors, onChange }: { question: Question; value: Answer | undefined; locale: Locale; categoryId: string | null; errors: string[]; onChange: (value: Answer) => void }) {
  const t = ui[locale];
  if (question.type === 'single' || question.type === 'multiple' || question.type === 'decision') {
    const selected = question.type === 'multiple' && Array.isArray(value) ? value : [];
    return <fieldset className={styles.options} aria-describedby={errors.length ? 'contact-step-error' : undefined} aria-invalid={errors.length > 0}><legend className={styles.srOnly}>{question.label[locale]}</legend>{question.options?.map(option => {
      const checked = question.type === 'multiple' ? selected.includes(option.id) : value === option.id;
      return <label key={option.id} className={`${styles.option} ${checked ? styles.selected : ''}`}><input type={question.type === 'multiple' ? 'checkbox' : 'radio'} name={question.id} value={option.id} checked={checked} onChange={() => onChange(question.type === 'multiple' ? (checked ? selected.filter(id => id !== option.id) : [...selected, option.id]) : option.id)} /><span>{option.label[locale]}</span></label>;
    })}</fieldset>;
  }
  if (question.type === 'text') return <textarea aria-label={question.label[locale]} aria-describedby={errors.length ? 'contact-step-error' : undefined} aria-invalid={errors.length > 0} className={styles.textarea} value={typeof value === 'string' ? value : ''} onChange={event => onChange(event.target.value)} minLength={question.min} maxLength={question.max} rows={6} />;
  if (question.type === 'budget') {
    const budget = value && typeof value === 'object' && !Array.isArray(value) && 'mode' in value ? value : null;
    const ranges = budgetRanges[categoryId ?? ''];
    return <div className={styles.fieldStack} aria-describedby={errors.length ? 'contact-step-error' : undefined}><div className={styles.optionRow}><button type="button" className={budget?.mode === 'skip' ? styles.activeButton : styles.softButton} onClick={() => onChange({ mode: 'skip' })}>{t.omit}</button><button type="button" className={budget?.mode === 'discuss' ? styles.activeButton : styles.softButton} onClick={() => onChange({ mode: 'discuss' })}>{t.discuss}</button></div><p className={styles.budgetNote}>{t.orientative}</p>{ranges && (['CLP','USD'] as const).map(currency => ranges[currency].length > 0 && <fieldset key={currency} className={styles.ranges}><legend>{currency}</legend>{ranges[currency].map(range => <label key={range.id} className={styles.option}><input type="radio" name="budget-range" checked={budget?.mode === 'range' && budget.currency === currency && budget.rangeId === range.id} onChange={() => onChange({ mode: 'range', currency, rangeId: range.id })} />{range.label[locale]}</label>)}</fieldset>)}</div>;
  }
  const contact: ContactAnswer = value && typeof value === 'object' && !Array.isArray(value) && 'name' in value ? value : { name: '', email: '', country: '', phone: '' };
  const update = (key: keyof ContactAnswer, next: string) => onChange({ ...contact, [key]: next });
  return <div className={styles.fieldGrid}>{(['name','email','country','phone'] as const).map(key => {
    const invalid = errors.includes(key) || (errors.includes('required') && (key === 'name' || key === 'email'));
    return <label key={key}>{t[key]}<input type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'} autoComplete={key === 'name' ? 'name' : key === 'email' ? 'email' : key === 'country' ? 'country-name' : 'tel'} aria-invalid={invalid} aria-describedby={invalid ? 'contact-step-error' : undefined} value={contact[key]} onChange={event => update(key, event.target.value)} /></label>;
  })}</div>;
}

function CallRequestDialog({ locale, owner }: { locale: Locale; owner: string }) {
  const t = ui[locale]; const ref = useRef<HTMLDialogElement>(null); const trigger = useRef<HTMLButtonElement>(null);
  const { executeRecaptcha } = useGoogleReCaptcha();
  const [fields, setFields] = useState<CallFields>({ name: '', email: '', reason: '', availability: '', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', message: '' });
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle'|'submitting'|'accepted'|'error'>('idle');
  const requestRef = useRef<{ id: string; content: string } | null>(null);
  const inFlightRef = useRef(false);
  const [errorCode, setErrorCode] = useState<number | null>(null);
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (inFlightRef.current || status === 'accepted' || !consent) return;
    inFlightRef.current = true;
    setStatus('submitting'); setErrorCode(null);
    try {
      if (!executeRecaptcha) throw new Error('recaptcha unavailable');
      const content = JSON.stringify({ fields, locale });
      requestRef.current = requestIdentity(requestRef.current, content, () => crypto.randomUUID());
      const token = await executeRecaptcha('contact_call');
      const response = await fetch('/api/contact/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(callRequest(fields, locale, requestRef.current.id, token)) });
      if (!(await recordAcceptedLead(response, 'call'))) { setErrorCode(response.status); throw new Error('rejected'); }
      setStatus('accepted');
    } catch { setStatus('error'); } finally { inFlightRef.current = false; }
  };
  const wa = status === 'accepted' ? whatsappUrl(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER, locale) : null;
  const labels: { key: keyof CallFields; label: string; type: string; min: number; max: number; required: boolean }[] = [
    { key: 'name', label: t.name, type: 'text', min: 1, max: 120, required: true },
    { key: 'email', label: t.email, type: 'email', min: 3, max: 254, required: true },
    { key: 'reason', label: t.reason, type: 'text', min: 10, max: 200, required: true },
    { key: 'availability', label: t.availability, type: 'text', min: 10, max: 500, required: true },
    { key: 'timezone', label: t.timezone, type: 'text', min: 1, max: 64, required: true },
    { key: 'message', label: t.message, type: 'text', min: 0, max: 1000, required: false },
  ];
  return <>
    <button ref={trigger} type="button" className={styles.softButton} onClick={() => { trackEvent({ event: 'contact_start', contact_type: 'call' }); ref.current?.showModal(); }}>{t.call}</button>
    <dialog ref={ref} className={styles.dialog} onClose={() => trigger.current?.focus()} aria-labelledby="call-title">
      <div className={styles.dialogInner}>
        <h2 id="call-title">{t.callTitle}</h2>
        {status === 'accepted' ? <Acceptance locale={locale} whatsappHref={wa} contactType="call" onReset={() => { requestRef.current = null; setFields({ name: '', email: '', reason: '', availability: '', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Santiago', message: '' }); setConsent(false); setStatus('idle'); }} /> : <>
          <p>{t.callNote}</p>
          <form onSubmit={send}>
            <div className={styles.fieldGrid}>{labels.map(({ key, label, type, min, max, required }) => <label key={key}>{label}<input type={type} required={required} minLength={min} maxLength={max} value={fields[key]} disabled={status === 'submitting'} onChange={event => { setFields({ ...fields, [key]: event.target.value }); setStatus('idle'); }} /></label>)}</div>
            <ConsentField locale={locale} owner={owner} checked={consent} disabled={status === 'submitting'} required onChange={setConsent} />
            {status === 'error' && <p role="alert" className={styles.error}>{requestError(locale, errorCode)}</p>}
            <div className={styles.controls}><button type="button" className={styles.softButton} onClick={() => ref.current?.close()}>{t.close}</button><button type="submit" className={styles.primaryButton} disabled={status === 'submitting'}>{status === 'submitting' ? sendingLabel(locale) : status === 'error' ? retryLabel(locale) : submitLabel(locale)}</button></div>
          </form>
        </>}
        {status === 'accepted' && <button type="button" className={styles.softButton} onClick={() => ref.current?.close()}>{t.close}</button>}
      </div>
    </dialog>
  </>;
}

const consentLabel = (locale: Locale, owner: string) => locale === 'es' ? `Acepto que ${owner} use mis datos y esta solicitud solo para responderme y coordinar una conversación. No me suscribo a comunicaciones comerciales.` : `I agree that ${owner} may use my details and this request only to respond and coordinate a conversation. I am not subscribing to marketing messages.`;
function ConsentField({ locale, owner, checked, disabled, required, invalid, onChange }: { locale: Locale; owner: string; checked: boolean; disabled: boolean; required?: boolean; invalid?: boolean; onChange: (value: boolean) => void }) {
  return <div className={styles.consent}><label><input type="checkbox" required={required} checked={checked} disabled={disabled} aria-invalid={invalid} aria-describedby={invalid ? 'contact-step-error' : undefined} onChange={event => onChange(event.target.checked)} />{consentLabel(locale, owner)}</label><Link href={locale === 'en' ? '/en/privacidad' : '/privacidad'} target="_blank" rel="noopener noreferrer" lang={locale}>{locale === 'es' ? 'Leer la política de privacidad' : 'Read the privacy policy'}</Link></div>;
}

const submitLabel = (locale: Locale) => locale === 'es' ? 'Enviar solicitud' : 'Send request';
const sendingLabel = (locale: Locale) => locale === 'es' ? 'Enviando…' : 'Sending…';
const retryLabel = (locale: Locale) => locale === 'es' ? 'Reintentar' : 'Retry';
const requestError = (locale: Locale, status: number | null) => status === 409 ? (locale === 'es' ? 'La solicitud cambió. Revisa tus datos antes de volver a enviar.' : 'The request changed. Review your details before sending again.') : (locale === 'es' ? 'No pudimos confirmar la solicitud. Puedes reintentar con tus respuestas guardadas.' : 'We could not confirm the request. You can retry with your answers saved.');

export default function ConversationDemo({ config }: { config?: Partial<SiteConfig> }) {
  const { locale } = useLanguage(); const t = ui[locale];
  const owner = config?.site_name?.trim() || (locale === 'es' ? 'el responsable del sitio' : 'the site owner');
  const router = useRouter();
  const toggleLocale = () => {
    const url = new URL(window.location.href);
    url.pathname = publicPath(url.pathname, locale === 'es' ? 'en' : 'es');
    url.searchParams.delete('lang');
    url.hash = 'contacto';
    router.push(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
  };
  const { executeRecaptcha } = useGoogleReCaptcha();
  const { state, dispatch, requestRef, inFlightRef, errorCode, setErrorCode } = useContactFlow();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const previousStepRef = useRef(state.stepId);
  const progress = progressState(state);
  const category = categories.find(item => item.id === state.categoryId);
  const question = state.stepId === 'urgent_choice' ? urgentQuestion : questionById(state.stepId);
  useEffect(() => {
    if (previousStepRef.current === state.stepId) return;
    previousStepRef.current = state.stepId;
    titleRef.current?.focus();
  }, [state.stepId]);
  const error = state.errors[0] ? ({
    name: locale === 'es' ? 'Escribe tu nombre (máximo 120 caracteres).' : 'Enter your name (up to 120 characters).',
    email: locale === 'es' ? 'Escribe un correo válido.' : 'Enter a valid email address.',
    country: locale === 'es' ? 'El país es demasiado largo.' : 'The country is too long.',
    phone: locale === 'es' ? 'El teléfono es demasiado largo.' : 'The phone number is too long.',
    consent: locale === 'es' ? 'Confirma el consentimiento para continuar.' : 'Confirm consent to continue.',
  } as Record<string,string>)[state.errors[0]] ?? t[state.errors[0] as keyof typeof t] ?? t.required : null;
  const change = (value: Answer) => state.stepId === 'urgent_choice' ? dispatch({ type: 'chooseUrgency', mode: value as 'fast' | 'full' }) : dispatch({ type: 'setAnswer', id: state.stepId, value });
  const submitProject = async () => {
    if (inFlightRef.current || state.status === 'accepted') return;
    const validation = validateAll(state);
    dispatch({ type: 'submit' });
    if (Object.keys(validation).length) return;
    inFlightRef.current = true;
    setErrorCode(null);
    try {
      if (!executeRecaptcha) throw new Error('recaptcha unavailable');
      const content = JSON.stringify({ state: { categoryId: state.categoryId, answers: state.answers, urgencyMode: state.urgencyMode, consent: state.consent }, locale });
      requestRef.current = requestIdentity(requestRef.current, content, () => crypto.randomUUID());
      const token = await executeRecaptcha('contact_project');
      const body = projectRequest(state, locale, requestRef.current.id, token);
      const response = await fetch('/api/contact/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!(await recordAcceptedLead(response, 'project'))) { setErrorCode(response.status); throw new Error('rejected'); }
      dispatch({ type: 'accept' });
    } catch { dispatch({ type: 'fail' }); } finally { inFlightRef.current = false; }
  };
  const wa = state.status === 'accepted' ? whatsappUrl(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER, locale) : null;
  return <section id="contacto" className={styles.shell}><header className={styles.top}><span>{locale === 'es' ? 'Contacto' : 'Contact'}</span><div className={styles.topActions}><button type="button" className={styles.softButton} aria-label={locale === 'es' ? 'Cambiar a inglés' : 'Switch to Spanish'} onClick={toggleLocale}>{locale === 'es' ? 'EN' : 'ES'}</button><CallRequestDialog locale={locale} owner={owner} /></div></header><div className={`${styles.card} ${state.categoryId ? styles.compact : ''}`}><p className={styles.kicker}>{config?.site_name?.trim() || 'Portafolio'} / Contact</p><h2>{welcome.title[locale]}</h2>{!state.categoryId && <p className={styles.lead}>{welcome.message[locale]}</p>}{progress && <div className={styles.progress}><span>{t.progress} {progress.current} {t.of} {progress.total}</span><progress value={progress.current} max={progress.total} aria-label={`${t.progress} ${progress.current} ${t.of} ${progress.total}`} /></div>}
    {state.stepId === 'category' ? <section key="category" className={styles.stepPanel}><h3 ref={titleRef} tabIndex={-1}>{welcome.prompt[locale]}</h3><p>{t.intro}</p><div className={styles.categoryGrid}>{categories.map(item => <button type="button" key={item.id} className={styles.option} onClick={() => { if (isServiceKind(item.id)) { trackEvent({ event: 'contact_start', contact_type: 'project' }); trackEvent({ event: 'service_select', service: item.id }); } dispatch({ type: 'chooseCategory', id: item.id }); }}>{item.label[locale]}</button>)}</div></section>  : state.stepId === 'review' ? <section key="review" className={styles.stepPanel}>
      {state.status === 'accepted' ? <Acceptance locale={locale} whatsappHref={wa} contactType="project" onReset={() => { requestRef.current = null; dispatch({ type: 'reset' }); }} /> : <>
        <h3 ref={titleRef} tabIndex={-1}>{t.review}</h3>
        <dl className={styles.summary}>{summary(state, locale).map(row => <div key={row.id}><dt>{row.question}</dt><dd>{row.answer}</dd><button type="button" onClick={() => dispatch({ type: 'edit', id: row.id })}>{t.edit}</button></div>)}</dl>
        <ConsentField locale={locale} owner={owner} checked={state.consent} disabled={state.status === 'submitting'} invalid={state.errors.includes('consent')} onChange={value => dispatch({ type: 'setConsent', value })} />
        {error && <p id="contact-step-error" role="alert" className={styles.error}>{error}</p>}
        <div className={styles.controls}><button type="button" className={styles.softButton} onClick={() => dispatch({ type: 'back' })}>{t.back}</button><button type="button" className={styles.primaryButton} disabled={state.status === 'submitting'} onClick={submitProject}>{state.status === 'submitting' ? sendingLabel(locale) : state.status === 'error' ? retryLabel(locale) : submitLabel(locale)}</button></div>
        {state.status === 'error' && <p role="alert" className={styles.error}>{requestError(locale, errorCode)}</p>}
      </>}
    </section> : question && <section key={state.stepId} className={styles.stepPanel}><h3 ref={titleRef} tabIndex={-1}>{question.label[locale]}</h3>{state.stepId === category?.questions[0].id && <p className={styles.intro}>{category.intro[locale]}</p>}{state.stepId === 'urgent_choice' && <p className={styles.notice}>{t.urgent}</p>}<QuestionField question={question} value={state.stepId === 'urgent_choice' ? state.urgencyMode ?? undefined : state.answers[state.stepId]} locale={locale} categoryId={state.categoryId} errors={state.errors} onChange={change} />{error && <p id="contact-step-error" role="alert" className={styles.error}>{error}</p>}<div className={styles.controls}><button type="button" className={styles.softButton} onClick={() => dispatch({ type: 'back' })}>{t.back}</button><button type="button" className={styles.primaryButton} onClick={() => dispatch({ type: 'next' })}>{t.next}</button></div></section>}
    {state.categoryId && state.status !== 'accepted' && <button type="button" className={styles.reset} onClick={() => { requestRef.current = null; dispatch({ type: 'reset' }); }}>{t.reset}</button>}
  </div></section>;
}
