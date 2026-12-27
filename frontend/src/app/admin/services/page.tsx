'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/admin/ProtectedRoute';
import { AdminButton, AdminConfirmDialog, AdminNotice } from '@/components/admin/ui';
import { LocalizedField, OrderActions, moveOrdered } from '@/components/admin/EditorialFields';
import Services from '@/components/sections/Services';
import { fallbackServices, newId, readServices, serviceIcons, validateServicesDocument, type ServiceItem, type ServicesDocument } from '@/data/editorialContent';
import api from '@/lib/api';

const blank = () => ({ es: '', en: '' });
const createItem = (order: number): ServiceItem => ({ id: newId(), order, visible: true, icon: 'spark', title: blank(), description: blank(), detail: blank(), cta: { label: blank(), href: '' } });

export default function AdminServices() {
  const [document, setDocument] = useState<ServicesDocument>(() => structuredClone(fallbackServices));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [previewLocale, setPreviewLocale] = useState<'es' | 'en'>('es');
  const [deleting, setDeleting] = useState<string | null>(null);
  useEffect(() => { let active = true; api.get('/config').then(response => { if (active) setDocument(structuredClone(readServices(response.data))); }).catch(() => { if (active) setError('No se pudo cargar Servicios.'); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, []);
  const update = (id: string, change: (item: ServiceItem) => ServiceItem) => setDocument(current => ({ ...current, items: current.items.map(item => item.id === id ? change(item) : item) }));
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setNotice('');
    const issue = validateServicesDocument(document); if (issue) { setError(issue); return; }
    setBusy(true); setError('');
    try { await api.put('/config', { services_editorial_v1: JSON.stringify(document) }); setNotice('Servicios guardados.'); }
    catch { setError('No se pudieron guardar los servicios. Revisa textos y destinos.'); }
    finally { setBusy(false); }
  };
  return <ProtectedRoute><div className="admin-page">
    <header className="admin-page-head"><div><p className="admin-eyebrow">Contenido público · ES/EN</p><h1>Servicios</h1><p>Edita el contenido editorial; la portada conserva el diseño actual.</p></div></header>
    {error && <AdminNotice>{error}</AdminNotice>}{notice && <AdminNotice kind="success">{notice}</AdminNotice>}
    {loading ? <p className="admin-empty">Cargando Servicios…</p> : <form onSubmit={save} className="admin-editorial-layout"><div className="admin-editorial-fields">
      <section className="admin-card"><h2>Encabezado</h2><LocalizedField label="Rótulo" value={document.heading.eyebrow} onChange={value => setDocument(current => ({ ...current, heading: { ...current.heading, eyebrow: value } }))} /><LocalizedField label="Título" value={document.heading.title} onChange={value => setDocument(current => ({ ...current, heading: { ...current.heading, title: value } }))} /><LocalizedField label="Descripción" value={document.heading.description} multiline onChange={value => setDocument(current => ({ ...current, heading: { ...current.heading, description: value } }))} /></section>
      <section className="admin-card"><div className="admin-page-head"><h2>Servicios</h2><AdminButton type="button" disabled={document.items.length >= 12} onClick={() => setDocument(current => ({ ...current, items: [...current.items, createItem(current.items.length)] }))}>Agregar servicio</AdminButton></div>{document.items.length === 0 && <p className="admin-empty">La lista está vacía: la sección no aparecerá en la portada.</p>}
        {[...document.items].sort((a, b) => a.order - b.order).map((item, index) => <div className="admin-editorial-item" key={item.id}><div className="admin-page-head"><h3>{item.title.es || 'Nuevo servicio'}</h3><OrderActions label={item.title.es || `servicio ${index + 1}`} index={index} total={document.items.length} onMove={offset => setDocument(current => ({ ...current, items: moveOrdered(current.items, index, offset) }))} onDelete={() => setDeleting(item.id)} /></div>
          <div className="admin-form-grid"><label className="admin-check"><input type="checkbox" checked={item.visible} onChange={event => update(item.id, current => ({ ...current, visible: event.target.checked }))} /> Visible</label><label className="admin-field"><span>Icono</span><select value={item.icon} onChange={event => update(item.id, current => ({ ...current, icon: event.target.value as ServiceItem['icon'] }))}>{serviceIcons.map(icon => <option key={icon} value={icon}>{icon}</option>)}</select></label></div>
          <LocalizedField label="Título" value={item.title} onChange={value => update(item.id, current => ({ ...current, title: value }))} /><LocalizedField label="Descripción" value={item.description} multiline onChange={value => update(item.id, current => ({ ...current, description: value }))} /><LocalizedField label="Contenido adicional" value={item.detail} multiline required={false} onChange={value => update(item.id, current => ({ ...current, detail: value }))} /><LocalizedField label="CTA opcional" value={item.cta.label} required={false} onChange={value => update(item.id, current => ({ ...current, cta: { ...current.cta, label: value } }))} /><label className="admin-field"><span>Destino CTA (HTTPS o ruta interna)</span><input value={item.cta.href} onChange={event => update(item.id, current => ({ ...current, cta: { ...current.cta, href: event.target.value } }))} /></label>
        </div>)}</section>
      <AdminButton disabled={busy}>{busy ? 'Guardando…' : 'Guardar Servicios'}</AdminButton>
    </div><aside className="admin-editorial-preview"><div className="admin-page-head"><h2>Vista previa</h2><div className="admin-actions"><button type="button" aria-pressed={previewLocale === 'es'} onClick={() => setPreviewLocale('es')}>ES</button><button type="button" aria-pressed={previewLocale === 'en'} onClick={() => setPreviewLocale('en')}>EN</button></div></div><Services document={document} previewLocale={previewLocale} /></aside></form>}
    <AdminConfirmDialog open={!!deleting} title="Eliminar servicio" onCancel={() => setDeleting(null)} onConfirm={() => { setDocument(current => ({ ...current, items: current.items.filter(item => item.id !== deleting).map((item, order) => ({ ...item, order })) })); setDeleting(null); }}>¿Eliminar este servicio? Se aplicará al guardar.</AdminConfirmDialog>
  </div></ProtectedRoute>;
}
