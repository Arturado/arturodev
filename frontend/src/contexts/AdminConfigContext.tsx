'use client';

import { createContext, useContext } from 'react';
import type { SiteConfig } from '@/data/config';

const AdminConfigContext = createContext<SiteConfig | null>(null);

export function AdminConfigProvider({ config, children }: { config: SiteConfig; children: React.ReactNode }) {
  return <AdminConfigContext.Provider value={config}>{children}</AdminConfigContext.Provider>;
}

export function useAdminConfig(): SiteConfig {
  const config = useContext(AdminConfigContext);
  if (!config) throw new Error('AdminConfigProvider is required');
  return config;
}
