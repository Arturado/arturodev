export const ANALYTICS_CONSENT_KEY = 'arturodev-analytics-consent-v1';

export type AnalyticsChoice = 'granted' | 'denied';
export type ContactKind = 'project' | 'call';
export type ProfileKind = 'linkedin' | 'github' | 'x';
export type ServiceKind = 'online_store' | 'integration_automation' | 'custom_software' | 'audit_modernization' | 'other_need';
export type OutboundKind = 'project_live' | 'project_repository' | 'footer_link' | 'cv_website';

export type AnalyticsEvent =
  | { event: 'contact_start'; contact_type: ContactKind }
  | { event: 'service_select'; service: ServiceKind }
  | { event: 'generate_lead'; contact_type: ContactKind }
  | { event: 'whatsapp_click'; contact_type: ContactKind }
  | { event: 'cv_download'; language: 'es' | 'en' }
  | { event: 'external_profile_click'; profile: ProfileKind }
  | { event: 'project_view'; project_id: string }
  | { event: 'cv_view'; language: 'es' | 'en' }
  | { event: 'outbound_click'; destination: OutboundKind };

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
  if (/^\/admin(?:\/|$)/.test(window.location?.pathname ?? '')) return;
  if (typeof document !== 'undefined' && document.querySelector('.public-site')?.getAttribute('data-analytics-enabled') !== 'true') return;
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
    case 'cv_view':
      if (event.language !== 'es' && event.language !== 'en') return;
      safeEvent = { event: event.event, language: event.language };
      break;
    case 'project_view':
      if (!/^[a-zA-Z0-9-]{1,64}$/.test(event.project_id)) return;
      safeEvent = { event: event.event, project_id: event.project_id };
      break;
    case 'outbound_click':
      if (!['project_live', 'project_repository', 'footer_link', 'cv_website'].includes(event.destination)) return;
      safeEvent = { event: event.event, destination: event.destination };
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
