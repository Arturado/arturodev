import type { Locale } from './flow';
import styles from './conversation.module.css';
import { trackEvent, type ContactKind } from '@/lib/analytics';

const copy = {
  es: {
    title: '¡Recibí tu solicitud!',
    lead: 'Ya tengo los detalles de tu proyecto y podré revisarlos para responderte.',
    prompt: '¿Quieres adelantar la conversación? Puedes escribirme directamente por WhatsApp.',
    action: 'Continuar por WhatsApp',
    note: 'Opcional. Tu solicitud ya fue enviada correctamente.',
    reset: 'Nueva conversación',
  },
  en: {
    title: 'I received your request!',
    lead: 'I have the details of your project and can review them before replying.',
    prompt: 'Want to get the conversation started? You can message me directly on WhatsApp.',
    action: 'Continue on WhatsApp',
    note: 'Optional. Your request has already been submitted.',
    reset: 'New conversation',
  },
} as const;

export default function Acceptance({ locale, whatsappHref, contactType, onReset }: {
  locale: Locale;
  whatsappHref: string | null;
  contactType: ContactKind;
  onReset?: () => void;
}) {
  const text = copy[locale];
  return <div className={styles.acceptance} role="status">
    <h3>{text.title}</h3>
    <p>{text.lead}</p>
    {whatsappHref && <>
      <p>{text.prompt}</p>
      <a className={styles.primaryButton} href={whatsappHref} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent({ event: 'whatsapp_click', contact_type: contactType })}>{text.action}</a>
      <p className={styles.acceptanceNote}>{text.note}</p>
    </>}
    {onReset && <button type="button" className={styles.reset} onClick={onReset}>{text.reset}</button>}
  </div>;
}
