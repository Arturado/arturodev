'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/admin/ProtectedRoute';
import { AdminButton, AdminConfirmDialog, AdminNotice } from '@/components/admin/ui';
import { LocalizedField, OrderActions, moveOrdered } from '@/components/admin/EditorialFields';
import Collaboration from '@/components/sections/Collaboration';
import { fallbackCollaboration, newId, readCollaboration, validateCollaborationDocument, type CollaborationBlock, type CollaborationDocument, type CollaborationStep } from '@/data/editorialContent';
import api from '@/lib/api';

const blank = () => ({ es: '', en: '' });
const createMode = (order: number): CollaborationBlock => ({ id: newId(), order, visible: true, title: blank(), description: blank() });
const createStep = (order: number): CollaborationStep => ({ id: newId(), order, visible: true, text: blank() });

export default function AdminCollaboration() {
  const [document, setDocument] = useState<CollaborationDocument>(() => structuredClone(fallbackCollaboration));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [previewLocale, setPreviewLocale] = useState<'es' | 'en'>('es');
  const [deleting, setDeleting] = useState<{ kind: 'mode' | 'step'; id: string } | null>(null);
  useEffect(() => { let active = true; api.get('/config').then(response => { if (active) setDocument(structuredClone(readCollaboration(response.data))); }).catch(() => { if (active) setError('No se pudo cargar Colaboración.'); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, []);
  const updateMode = (id: string, change: (item: CollaborationBlock) => CollaborationBlock) => setDocument(current => ({ ...current, modes: current.modes.map(item => item.id === id ? change(item) : item) }));
  const updateStep = (id: string, change: (item: CollaborationStep) => CollaborationStep) => setDocument(current => ({ ...current, method: { ...current.method, steps: current.method.steps.map(item => item.id === id ? change(item) : item) } }));
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setNotice('');
    const issue = validateCollaborationDocument(document); if (issue) { setError(issue); return; }
    setBusy(true); setError('');
    try { await api.put('/config', { collaboration_editorial_v1: JSON.stringify(document) }); setNotice('Colaboración guardada.'); }
    catch { setError('No se pudo guardar Colaboración. Revisa textos y destinos.'); }
    finally { setBusy(false); }
  };
  return <ProtectedRoute><div className="admin-page">
    <header className="admin-page-head"><div><p className="admin-eyebrow">Contenido público · ES/EN</p><h1>Colaboración</h1><p>Administra modalidades y forma de trabajo sin duplicar Servicios.</p></div></header>
    {error && <AdminNotice>{error}</AdminNotice>}{notice && <AdminNotice kind="success">{notice}</AdminNotice>}
    {loading ? <p className="admin-empty">Cargando Colaboración…</p> : <form onSubmit={save} className="admin-editorial-layout"><div className="admin-editorial-fields">
      <section className="admin-card"><h2>Encabezado</h2><LocalizedField label="Rótulo" value={document.heading.eyebrow} onChange={value => setDocument(current => ({ ...current, heading: { ...current.heading, eyebrow: value } }))} /><LocalizedField label="Título" value={document.heading.title} onChange={value => setDocument(current => ({ ...current, heading: { ...current.heading, title: value } }))} /><LocalizedField label="Descripción opcional" value={document.heading.description} multiline required={false} onChange={value => setDocument(current => ({ ...current, heading: { ...current.heading, description: value } }))} /></section>
      <section className="admin-card"><div className="admin-page-head"><h2>Modalidades</h2><AdminButton type="button" disabled={document.modes.length >= 6} onClick={() => setDocument(current => ({ ...current, modes: [...current.modes, createMode(current.modes.length)] }))}>Agregar bloque</AdminButton></div>{[...document.modes].sort((a, b) => a.order - b.order).map((mode, index) => <div className="admin-editorial-item" key={mode.id}><div className="admin-page-head"><h3>{mode.title.es || 'Nuevo bloque'}</h3><OrderActions label={mode.title.es || `bloque ${index + 1}`} index={index} total={document.modes.length} onMove={offset => setDocument(current => ({ ...current, modes: moveOrdered(current.modes, index, offset) }))} onDelete={() => setDeleting({ kind: 'mode', id: mode.id })} /></div><label className="admin-check"><input type="checkbox" checked={mode.visible} onChange={event => updateMode(mode.id, current => ({ ...current, visible: event.target.checked }))} /> Visible</label><LocalizedField label="Título" value={mode.title} onChange={value => updateMode(mode.id, current => ({ ...current, title: value }))} /><LocalizedField label="Descripción" value={mode.description} multiline onChange={value => updateMode(mode.id, current => ({ ...current, description: value }))} /></div>)}{document.modes.length === 0 && <p className="admin-empty">No hay modalidades.</p>}</section>
      <section className="admin-card"><h2>Forma de trabajo</h2><LocalizedField label="Título" value={document.method.title} onChange={value => setDocument(current => ({ ...current, method: { ...current.method, title: value } }))} /><div className="admin-page-head"><h3>Pasos</h3><AdminButton type="button" disabled={document.method.steps.length >= 8} onClick={() => setDocument(current => ({ ...current, method: { ...current.method, steps: [...current.method.steps, createStep(current.method.steps.length)] } }))}>Agregar paso</AdminButton></div>{[...document.method.steps].sort((a, b) => a.order - b.order).map((step, index) => <div className="admin-editorial-item" key={step.id}><div className="admin-page-head"><h3>{step.text.es || 'Nuevo paso'}</h3><OrderActions label={step.text.es || `paso ${index + 1}`} index={index} total={document.method.steps.length} onMove={offset => setDocument(current => ({ ...current, method: { ...current.method, steps: moveOrdered(current.method.steps, index, offset) } }))} onDelete={() => setDeleting({ kind: 'step', id: step.id })} /></div><label className="admin-check"><input type="checkbox" checked={step.visible} onChange={event => updateStep(step.id, current => ({ ...current, visible: event.target.checked }))} /> Visible</label><LocalizedField label="Texto" value={step.text} onChange={value => updateStep(step.id, current => ({ ...current, text: value }))} /></div>)}{document.method.steps.length === 0 && <p className="admin-empty">No hay pasos.</p>}</section>
      <section className="admin-card"><h2>CTA opcional</h2><LocalizedField label="Etiqueta" value={document.cta.label} required={false} onChange={value => setDocument(current => ({ ...current, cta: { ...current.cta, label: value } }))} /><label className="admin-field"><span>Destino HTTPS o ruta interna</span><input value={document.cta.href} onChange={event => setDocument(current => ({ ...current, cta: { ...current.cta, href: event.target.value } }))} /></label></section>
      <AdminButton disabled={busy}>{busy ? 'Guardando…' : 'Guardar Colaboración'}</AdminButton>
    </div><aside className="admin-editorial-preview"><div className="admin-page-head"><h2>Vista previa</h2><div className="admin-actions"><button type="button" aria-pressed={previewLocale === 'es'} onClick={() => setPreviewLocale('es')}>ES</button><button type="button" aria-pressed={previewLocale === 'en'} onClick={() => setPreviewLocale('en')}>EN</button></div></div><Collaboration document={document} previewLocale={previewLocale} /></aside></form>}
    <AdminConfirmDialog open={!!deleting} title="Eliminar contenido" onCancel={() => setDeleting(null)} onConfirm={() => { if (!deleting) return; setDocument(current => deleting.kind === 'mode' ? { ...current, modes: current.modes.filter(item => item.id !== deleting.id).map((item, order) => ({ ...item, order })) } : { ...current, method: { ...current.method, steps: current.method.steps.filter(item => item.id !== deleting.id).map((item, order) => ({ ...item, order })) } }); setDeleting(null); }}>¿Eliminar este bloque? Se aplicará al guardar.</AdminConfirmDialog>
  </div></ProtectedRoute>;
}
