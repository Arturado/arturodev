"use client";

import { createContext, useContext, useEffect } from "react";
import { usePathname } from "next/navigation";
import { localeFromPath } from "@/lib/publicRoutes";
import es from "@/messages/es.json";
import en from "@/messages/en.json";

export type Locale = "es" | "en";
type Messages = typeof es;

interface LanguageContextValue {
  locale: Locale;
  t: (key: keyof Messages) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const messages: Record<Locale, Messages> = { es, en: en as Messages };

export function LanguageProvider({ children, initialLocale = 'es' }: { children: React.ReactNode; initialLocale?: Locale }) {
  const pathname = usePathname();
  const locale = pathname ? localeFromPath(pathname) : initialLocale;

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = (key: keyof Messages): string =>
    (messages[locale][key] as string) ?? (key as string);

  return (
    <LanguageContext.Provider value={{ locale, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
