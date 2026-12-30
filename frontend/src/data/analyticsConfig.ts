import type { SiteConfig } from './config';

export type AnalyticsConfig = { enabled: boolean; gtmId: string };

export function readAnalyticsConfig(value?: SiteConfig['analytics_v1']): AnalyticsConfig {
  if (value === undefined || value === '') return { enabled: false, gtmId: '' };
  try {
    const document: unknown = JSON.parse(value);
    if (!document || typeof document !== 'object' || Array.isArray(document)) throw new Error('Invalid analytics document');
    const fields = document as Record<string, unknown>;
    if (Object.keys(fields).sort().join(',') !== 'enabled,gtmId,version' ||
      fields.version !== 1 || typeof fields.enabled !== 'boolean' ||
      typeof fields.gtmId !== 'string' ||
      !(fields.gtmId === '' && fields.enabled === false) && !/^GTM-[A-Z0-9]{6,12}$/.test(fields.gtmId)) {
      throw new Error('Invalid analytics document');
    }
    return { enabled: fields.enabled, gtmId: fields.gtmId };
  } catch {
    return { enabled: false, gtmId: '' };
  }
}

export function encodeAnalyticsConfig(config: AnalyticsConfig): string {
  return JSON.stringify({ version: 1, enabled: config.enabled, gtmId: config.gtmId });
}
