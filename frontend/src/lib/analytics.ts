export const ANALYTICS_CONSENT_KEY = 'arturodev-analytics-consent-v1';

export type AnalyticsChoice = 'granted' | 'denied';
export type ContactKind = 'project' | 'call';
export type ProfileKind = 'linkedin' | 'github' | 'x';
export type ServiceKind = 'online_store' | 'integration_automation' | 'custom_software' | 'audit_modernization' | 'other_need';

export type AnalyticsEvent =
  | { event: 'contact_start'; contact_type: ContactKind }
  | { event: 'service_select'; service: ServiceKind }
  | { event: 'generate_lead'; contact_type: ContactKind }
  | { event: 'whatsapp_click'; contact_type: ContactKind }
  | { event: 'cv_download'; language: 'es' | 'en' }
  | { event: 'external_profile_click'; profile: ProfileKind };

const services: readonly string[] = ['online_store', 'integration_automation', 'custom_software', 'audit_modernization', 'other_need'];

export function isServiceKind(value: string): value is ServiceKind {
  return services.includes(value);
}

export function getAnalyticsChoice(): AnalyticsChoice | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

export function trackEvent(event: AnalyticsEvent): void {
  if (getAnalyticsChoice() !== 'granted') return;
  let safeEvent: AnalyticsEvent;
  switch (event.event) {
    case 'contact_start':
    case 'generate_lead':
    case 'whatsapp_click':
      if (event.contact_type !== 'project' && event.contact_type !== 'call') return;
      safeEvent = { event: event.event, contact_type: event.contact_type };
      break;
    case 'service_select':
      if (!isServiceKind(event.service)) return;
      safeEvent = { event: event.event, service: event.service };
      break;
    case 'cv_download':
      if (event.language !== 'es' && event.language !== 'en') return;
      safeEvent = { event: event.event, language: event.language };
      break;
    case 'external_profile_click':
      if (event.profile !== 'linkedin' && event.profile !== 'github' && event.profile !== 'x') return;
      safeEvent = { event: event.event, profile: event.profile };
      break;
    default:
      return;
  }
  const browser = window as typeof window & { dataLayer?: AnalyticsEvent[] };
  (browser.dataLayer ??= []).push(safeEvent);
}

export async function recordAcceptedLead(response: Pick<Response, 'status' | 'json'>, contactType: ContactKind): Promise<boolean> {
  if (response.status !== 202) return false;
  const result = await response.json();
  if (result?.accepted !== true) return false;
  trackEvent({ event: 'generate_lead', contact_type: contactType });
  return true;
}
