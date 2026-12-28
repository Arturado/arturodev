"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLanguage } from "@/contexts/LanguageContext";
import { publicIdentity, type SiteConfig } from '@/data/config';
import { visiblePublicLinks, type PublicAvailability } from './publicNavigation';
import { publicHref, publicPath } from '@/lib/publicRoutes';

export default function Navbar({ config, available, translatedPosts, translatedProjects }: { config: SiteConfig; available: PublicAvailability; translatedPosts: string[]; translatedProjects: string[] }) {
  const { t, locale } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const links = visiblePublicLinks(config, available);
  const identity = publicIdentity(config);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggleLocale = () => {
    const nextLocale = locale === "es" ? "en" : "es";
    const url = new URL(window.location.href);
    const postSlug = pathname.match(/^\/blog\/([^/]+)$/)?.[1];
    const projectSlug = pathname.match(/^\/portfolio\/([^/]+)$/)?.[1];
    const targetPath = nextLocale === 'en' && postSlug && !translatedPosts.includes(postSlug) ? '/blog'
      : nextLocale === 'en' && projectSlug && !translatedProjects.includes(projectSlug) ? '/#work'
        : pathname;
    url.pathname = publicPath(targetPath.split('#')[0], nextLocale);
    if (targetPath.includes('#')) url.hash = targetPath.split('#')[1];
    url.searchParams.delete('lang');
    router.push(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
  };

  return (
    <>
      <motion.header
        className={`nav ${scrolled ? "scrolled" : ""}`}
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <Link href={publicHref('/', locale)} className="nav-mono" onClick={() => setMenuOpen(false)}>
          <span className="dot" />
          <span className="av">{identity.name}</span>
          <span className="role">/ {identity.title}</span>
        </Link>

        <nav className="nav-links">
          {links.map((link) => (
            <Link key={link.key} href={publicHref(link.href, locale)} className="nav-link">
              {t(link.key)}
            </Link>
          ))}
        </nav>

        <div className="nav-right">
          <button
            className="lang-toggle"
            onClick={toggleLocale}
            aria-label={t("nav.languageToggle")}
          >
            {locale === "es" ? "EN" : "ES"}
          </button>
          <Link href={publicHref('/#contacto', locale)} className="nav-cta">
            {t("nav.cta")} <span className="arrow">→</span>
          </Link>
          <button
            className="flex min-[1180px]:hidden flex-col justify-center gap-[5px] w-9 h-9"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? t("nav.menuClose") : t("nav.menuOpen")}
            aria-expanded={menuOpen}
          >
            <motion.span
              className="block h-px w-6 bg-[var(--fg)]"
              animate={menuOpen ? { rotate: 45, y: 3 } : { rotate: 0, y: 0 }}
            />
            <motion.span
              className="block h-px w-6 bg-[var(--fg)]"
              animate={menuOpen ? { rotate: -45, y: -3 } : { rotate: 0, y: 0 }}
            />
          </button>
        </div>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="fixed inset-0 z-[90] min-[1180px]:hidden"
            style={{ background: "var(--bg)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <motion.nav
              className="flex h-full flex-col justify-center gap-2 px-8"
              initial="closed"
              animate="open"
              exit="closed"
              variants={{
                open: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
                closed: {},
              }}
            >
              {links.map((link) => (
                <motion.div
                  key={link.key}
                  variants={{
                    open: { opacity: 1, y: 0 },
                    closed: { opacity: 0, y: 24 },
                  }}
                  transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <Link
                    href={publicHref(link.href, locale)}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-baseline gap-4 py-3"
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: "clamp(32px, 8vw, 48px)",
                      fontWeight: 700,
                      letterSpacing: "-0.03em",
                    }}
                  >
                    {t(link.key)}
                  </Link>
                </motion.div>
              ))}
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
