"use client";

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/admin/ProtectedRoute';
import ImageUpload from '@/components/admin/ImageUpload';
import api from '@/lib/api';
import type { HeroSlide } from '@/data/heroSlides';
import { AdminButton, AdminConfirmDialog, AdminNotice } from '@/components/admin/ui';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const initial = (): Omit<HeroSlide, 'id' | 'order'> => ({
  title: '', titleEn: '', subtitle: '', subtitleEn: '', description: '', descriptionEn: '',
  ctaText: '', ctaTextEn: '', ctaUrl: '/#work', linkTarget: 'internal',
  secondaryCtaText: '', secondaryCtaTextEn: '', secondaryCtaUrl: '', secondaryLinkTarget: 'internal',
  imageUrl: '', backgroundColor: '#F7F6F2', textColor: '#191919', isActive: false,
});
type Form = ReturnType<typeof initial>;
const keys: { key: keyof Form; label: string; required?: boolean }[] = [
  { key: 'title', label: 'Título ES', required: true }, { key: 'titleEn', label: 'Título EN' },
  { key: 'subtitle', label: 'Subtítulo ES' }, { key: 'subtitleEn', label: 'Subtítulo EN' },
  { key: 'description', label: 'Descripción ES', required: true }, { key: 'descriptionEn', label: 'Descripción EN' },
  { key: 'ctaText', label: 'Botón principal ES', required: true }, { key: 'ctaTextEn', label: 'Botón principal EN' },
  { key: 'secondaryCtaText', label: 'Botón secundario ES' }, { key: 'secondaryCtaTextEn', label: 'Botón secundario EN' },
];
const contentKeys = keys.slice(0, 6);
const buttonKeys = keys.slice(6);
function luminance(hex: string) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
}
function validate(form: Form): string {
  if (!form.title.trim() || !form.description.trim() || !form.ctaText.trim()) return 'Título, descripción y botón principal ES son obligatorios.';
  for (const hex of [form.backgroundColor, form.textColor]) if (!/^#[0-9a-fA-F]{6}$/.test(hex ?? '')) return 'Los colores deben usar formato #RRGGBB.';
  const ratio = (Math.max(luminance(form.backgroundColor!), luminance(form.textColor!)) + .05) / (Math.min(luminance(form.backgroundColor!), luminance(form.textColor!)) + .05);
  if (ratio < 4.5) return 'El texto y el fondo necesitan un contraste de al menos 4.5:1.';
  for (const [url, target] of [[form.ctaUrl, form.linkTarget], [form.secondaryCtaUrl, form.secondaryLinkTarget]]) {
    if (!url) continue;
    if (target === 'external') {
      try { const parsed = new URL(url); if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return 'Los enlaces externos deben usar HTTPS.'; }
      catch { return 'URL externa inválida.'; }
    } else if (!((url.startsWith('/') && !url.startsWith('//') && !/[\\\s]/.test(url)) || /^#[a-zA-Z][\w-]*$/.test(url))) return 'Enlace interno inválido.';
  }
  if (form.secondaryCtaText && !form.secondaryCtaUrl) return 'El botón secundario necesita un destino.';
  return '';
}

function Row({ slide, onEdit, onDuplicate, onToggle, onDelete }: { slide: HeroSlide; onEdit: () => void; onDuplicate: () => void; onToggle: () => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: slide.id });
  return <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className="admin-card admin-slide-row">
    <button type="button" {...attributes} {...listeners} aria-label={`Reordenar ${slide.title}`} className="admin-drag">⠿</button>
    <div className="admin-slide-name"><strong>{slide.title}</strong><span>{slide.isActive ? 'Publicado' : 'Borrador'} · {slide.ctaUrl}</span></div>
    <div className="admin-actions"><button onClick={onEdit}>Editar</button><button onClick={onDuplicate}>Duplicar</button><button onClick={onToggle}>{slide.isActive ? 'Desactivar' : 'Publicar'}</button><button onClick={onDelete}>Eliminar</button></div>
  </div>;
}

export default function AdminHeroSlides() {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [form, setForm] = useState<Form>(initial());
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState<'desktop' | 'mobile'>('desktop');
  const [deleting, setDeleting] = useState<HeroSlide | null>(null);
  const previewImage = /^(https:\/\/res\.cloudinary\.com\/[\w/.-]+|\/[\w/.-]+)$/.test(form.imageUrl ?? '') ? form.imageUrl : '';
  const fields = (items: typeof keys) => <div className="admin-form-grid">{items.map(({ key, label, required }) => <label key={key} className="admin-field"><span>{label}</span>{key.includes('description') ? <textarea required={required} value={String(form[key] ?? '')} onChange={e => setForm({ ...form, [key]: e.target.value })} /> : <input required={required} value={String(form[key] ?? '')} onChange={e => setForm({ ...form, [key]: e.target.value })} />}</label>)}</div>;
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const load = async () => { try { const res = await api.get<HeroSlide[]>('/hero-slides/admin'); setSlides(res.data); } catch { setError('No se pudieron cargar los slides.'); } };
  useEffect(() => { let active = true; api.get<HeroSlide[]>('/hero-slides/admin').then(res => { if (active) setSlides(res.data); }).catch(() => { if (active) setError('No se pudieron cargar los slides.'); }); return () => { active = false; }; }, []);
  const start = (slide?: HeroSlide) => { setForm(slide ? { ...initial(), ...slide } : initial()); setEditing(slide?.id ?? null); setOpen(true); setError(''); };
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); const issue = validate(form); if (issue) { setError(issue); return; }
    setBusy(true); setError('');
    try { if (editing) await api.put(`/hero-slides/${editing}`, form); else await api.post('/hero-slides', form);
      setOpen(false); setNotice('Slide guardado.'); await load(); }
    catch { setError('No se pudo guardar el slide.'); } finally { setBusy(false); }
  };
  const mutate = async (action: () => Promise<unknown>) => { try { setError(''); await action(); await load(); } catch { setError('No se pudo completar la operación.'); } };
  const reorder = async (event: DragEndEvent) => {
    if (!event.over || event.active.id === event.over.id) return;
    const before = slides; const next = arrayMove(slides, slides.findIndex(s => s.id === event.active.id), slides.findIndex(s => s.id === event.over?.id));
    setSlides(next); try { await api.put('/hero-slides/reorder', { ids: next.map(s => s.id) }); } catch { setSlides(before); setError('No se pudo guardar el orden.'); }
  };
  return <ProtectedRoute><div className="admin-page">
    <header className="admin-page-head"><div><p className="admin-eyebrow">Contenido público</p><h1>Hero Slides</h1><p>El hero editorial aparece cuando no hay slides publicados.</p></div><AdminButton onClick={() => start()}>Nuevo slide</AdminButton></header>
    {error && <AdminNotice>{error}</AdminNotice>}{notice && <AdminNotice kind="success">{notice}</AdminNotice>}
    {open && <form className="admin-card admin-editor admin-slide-editor" onSubmit={save}>
      <div className="admin-page-head"><h2>{editing ? 'Editar slide' : 'Nuevo slide'}</h2><button type="button" onClick={() => setOpen(false)}>Cerrar</button></div>
      <div className="admin-slide-workspace"><div className="admin-slide-fields">
        <section className="admin-slide-section"><h3>Contenido</h3><p>Textos que se muestran en la portada según el idioma.</p>{fields(contentKeys)}</section>
        <section className="admin-slide-section"><h3>Botones</h3><p>Etiquetas y destinos de las llamadas a la acción.</p>{fields(buttonKeys)}<div className="admin-form-grid">{(['cta', 'secondaryCta'] as const).map(kind => <div key={kind} className="admin-link-group"><label className="admin-field"><span>Destino {kind === 'cta' ? 'principal' : 'secundario'}</span><input value={form[`${kind}Url`] ?? ''} onChange={e => setForm({ ...form, [`${kind}Url`]: e.target.value })} /></label><label className="admin-field"><span>Tipo de enlace</span><select value={form[kind === 'cta' ? 'linkTarget' : 'secondaryLinkTarget']} onChange={e => setForm({ ...form, [kind === 'cta' ? 'linkTarget' : 'secondaryLinkTarget']: e.target.value })}><option value="internal">Interno</option><option value="external">Externo HTTPS</option></select></label></div>)}</div></section>
        <section className="admin-slide-section"><h3>Apariencia</h3><p>Comprueba el contraste sobre cada fondo.</p><div className="admin-form-grid"><label className="admin-field"><span>Fondo</span><input type="color" value={form.backgroundColor} onChange={e => setForm({ ...form, backgroundColor: e.target.value })} /></label><label className="admin-field"><span>Texto</span><input type="color" value={form.textColor} onChange={e => setForm({ ...form, textColor: e.target.value })} /></label></div><label className="admin-field"><span>Imagen de fondo opcional</span><ImageUpload value={form.imageUrl ?? ''} onChange={url => setForm({ ...form, imageUrl: url })} /></label></section>
        <section className="admin-slide-section"><h3>Publicación</h3><label className="admin-check"><input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} /> Publicado</label></section>
      </div><aside className="admin-slide-preview-panel"><div className="admin-page-head"><h3>Vista previa</h3><div className="admin-actions"><button type="button" aria-pressed={preview === 'desktop'} onClick={() => setPreview('desktop')}>Escritorio</button><button type="button" aria-pressed={preview === 'mobile'} onClick={() => setPreview('mobile')}>Móvil</button></div></div><div className={`admin-slide-preview ${preview}`} style={{ backgroundColor: form.backgroundColor, color: form.textColor, backgroundImage: previewImage ? `linear-gradient(90deg, ${form.backgroundColor}ee, ${form.backgroundColor}88), url("${previewImage}")` : undefined }}><span>{form.subtitle || 'Subtítulo'}</span><h2>{form.title || 'Título del slide'}</h2><p>{form.description || 'Descripción'}</p><b>{form.ctaText || 'Botón'} ↗</b></div></aside></div>
      <div className="admin-actions"><AdminButton disabled={busy}>{busy ? 'Guardando…' : 'Guardar slide'}</AdminButton><button type="button" onClick={() => setOpen(false)}>Cancelar</button></div>
    </form>}
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={reorder}><SortableContext items={slides.map(s => s.id)} strategy={verticalListSortingStrategy}><div className="admin-list">{slides.map(slide => <Row key={slide.id} slide={slide} onEdit={() => start(slide)} onDuplicate={() => mutate(() => api.post('/hero-slides', { ...slide, isActive: false, title: `${slide.title} (copia)` }))} onToggle={() => mutate(() => api.put(`/hero-slides/${slide.id}`, { ...slide, isActive: !slide.isActive }))} onDelete={() => setDeleting(slide)} />)}{slides.length === 0 && <p className="admin-empty">No hay slides. La portada usa el hero editorial.</p>}</div></SortableContext></DndContext>
    <AdminConfirmDialog open={!!deleting} title="Eliminar slide" onCancel={() => setDeleting(null)} onConfirm={() => { if (deleting) void mutate(() => api.delete(`/hero-slides/${deleting.id}`)); setDeleting(null); }}>¿Eliminar {deleting?.title}? Esta acción no se puede deshacer.</AdminConfirmDialog>
  </div></ProtectedRoute>;
}
