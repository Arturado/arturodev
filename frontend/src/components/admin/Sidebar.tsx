"use client";

import { useLayoutEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { adminIdentity } from '@/data/config';
import { useAdminConfig } from '@/contexts/AdminConfigContext';

const links = [
  ['Dashboard', '/admin/dashboard'], ['About', '/admin/about'], ['Proyectos', '/admin/projects'],
  ['Servicios', '/admin/services'], ['Colaboración', '/admin/collaboration'],
  ['Experiencia', '/admin/experience'], ['Posts', '/admin/posts'], ['Categorías', '/admin/categories'],
  ['Mensajes', '/admin/messages'], ['Comentarios', '/admin/comments'], ['Hero Slides', '/admin/hero-slides'],
  ['Currículum', '/admin/curriculum'], ['Configuración', '/admin/settings'],
] as const;

function ThemeToggle() {
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>('system');
  useLayoutEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const choice = localStorage.getItem('admin_theme');
    const current = choice === 'light' || choice === 'dark' ? choice : 'system';
    document.documentElement.dataset.adminTheme = current === 'system' ? (media.matches ? 'dark' : 'light') : current;
    queueMicrotask(() => setTheme(current));
    const sync = () => { if (!localStorage.getItem('admin_theme')) { document.documentElement.dataset.adminTheme = media.matches ? 'dark' : 'light'; setTheme('system'); } };
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  const choose = (next: 'system' | 'light' | 'dark') => {
    if (next === 'system') localStorage.removeItem('admin_theme'); else localStorage.setItem('admin_theme', next);
    document.documentElement.dataset.adminTheme = next === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : next;
    setTheme(next);
  };
  return <div className="admin-theme-control"><label htmlFor="admin-theme-choice">◐ &nbsp; Apariencia</label><select id="admin-theme-choice" value={theme} onChange={event => choose(event.target.value as 'system' | 'light' | 'dark')}><option value="system">Sistema</option><option value="light">Claro</option><option value="dark">Oscuro</option></select></div>;
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const config = useAdminConfig();
  const panelName = adminIdentity(config).panelName;
  const logout = () => { localStorage.removeItem('admin_token'); router.push('/admin'); };
  return <>
    <div className="admin-mobile-bar"><strong>{panelName}</strong><button type="button" aria-expanded={open} aria-controls="admin-navigation" onClick={() => setOpen(value => !value)}>{open ? 'Cerrar menú' : 'Abrir menú'}</button></div>
    {open && <button className="admin-nav-scrim" type="button" aria-label="Cerrar menú" onClick={() => setOpen(false)} />}
    <aside className={`admin-sidebar ${open ? 'is-open' : ''}`} id="admin-navigation">
      <Link href="/admin/dashboard" className="admin-brand">{panelName}</Link>
      <p className="admin-nav-label">Espacio de trabajo</p>
      <nav aria-label="Navegación del panel">{links.map(([label, href]) => <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={pathname === href ? 'page' : undefined} className={pathname === href ? 'active' : ''}>{label}</Link>)}</nav>
      <div className="admin-sidebar-footer"><ThemeToggle /><a href="/" target="_blank" rel="noopener noreferrer">Ver sitio público ↗</a><button type="button" onClick={logout}>Cerrar sesión</button></div>
    </aside>
  </>;
}
