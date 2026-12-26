"use client";

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/admin/ProtectedRoute';
import api from '@/lib/api';
import { fallbackCurriculum, type CurriculumDocument } from '@/data/curriculum';
import type { CurriculumLocale } from '@/components/curriculum/content';
import { AdminButton, AdminCard, AdminField, AdminNotice } from '@/components/admin/ui';

type Section = 'Información' | 'Perfil' | 'Experiencia' | 'Educación' | 'Competencias' | 'PDF';
const sections: Section[] = ['Información', 'Perfil', 'Experiencia', 'Educación', 'Competencias', 'PDF'];
const contactLabels = { name: 'Nombre', location: 'Ciudad', phone: 'Teléfono', email: 'Correo', website: 'Sitio web', websiteHref: 'Enlace del sitio', github: 'GitHub', githubHref: 'Enlace de GitHub', linkedin: 'LinkedIn', linkedinHref: 'Enlace de LinkedIn' } as const;
const clone = (value: CurriculumDocument): CurriculumDocument => structuredClone(value);
const editable = (value: CurriculumDocument): CurriculumDocument => {
  const next = clone(value);
  for (const language of ['es', 'en'] as const) next[language].educationItems ??= [{ institution: '', qualification: '', period: '', description: next[language].education }];
  return next;
};

export default function AdminCurriculum() {
  const [document, setDocument] = useState<CurriculumDocument>(() => editable(fallbackCurriculum));
  const [section, setSection] = useState<Section>('Información');
  const [locale, setLocale] = useState<CurriculumLocale>('es');
  const [published, setPublished] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  useEffect(() => {
    let active = true;
    api.get('/curriculum/admin').then(res => { if (active && res.data?.content) { setDocument(editable(res.data.content)); setPublished(!!res.data.published); } })
      .catch(() => { if (active) setError('La API no está disponible. Se muestra el contenido actual como referencia; no se guardó nada.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } };
    const beforeNavigation = (event: MouseEvent) => { if (!dirty) return; const anchor = (event.target as HTMLElement).closest('a'); if (anchor?.href && !anchor.href.includes('/curriculum') && !window.confirm('Hay cambios sin guardar. ¿Salir?')) { event.preventDefault(); event.stopPropagation(); } };
    window.addEventListener('beforeunload', beforeUnload); globalThis.document.addEventListener('click', beforeNavigation, true);
    return () => { window.removeEventListener('beforeunload', beforeUnload); globalThis.document.removeEventListener('click', beforeNavigation, true); };
  }, [dirty]);
  const change = (fn: (next: CurriculumDocument) => void) => { setDocument(current => { const next = clone(current); fn(next); return next; }); setDirty(true); setSuccess(''); };
  const field = (label: string, value: string, onChange: (value: string) => void, multiline = false) => <AdminField label={label}>{multiline ? <textarea value={value ?? ''} onChange={event => onChange(event.target.value)} /> : <input value={value ?? ''} onChange={event => onChange(event.target.value)} />}</AdminField>;
  const content = document[locale];
  const contentField = (key: 'pageTitle' | 'headline' | 'profile' | 'education' | 'languages' | 'downloadEs' | 'downloadEn', label: string, multiline = false) => field(label, content[key], value => change(next => { next[locale][key] = value; }), multiline);
  const save = async () => {
    setBusy(true); setError(''); setSuccess('');
    try { await api.put('/curriculum/admin', { content: document, published }); setDirty(false); setSuccess('Currículum guardado.'); }
    catch { setError('No se pudo guardar. Revisa los campos, enlaces y PDF.'); }
    finally { setBusy(false); }
  };
  const move = (key: 'skills' | 'experience' | 'earlier' | 'educationItems', index: number, offset: number) => change(next => {
    const target = index + offset;
    for (const language of ['es', 'en'] as const) {
      const list = (next[language][key] ?? []) as unknown[];
      if (target < 0 || target >= list.length) continue;
      [list[index], list[target]] = [list[target], list[index]];
    }
  });
  const remove = (key: 'skills' | 'experience' | 'earlier' | 'educationItems', index: number) => { if (window.confirm('¿Eliminar este registro en ambos idiomas?')) change(next => { for (const language of ['es', 'en'] as const) ((next[language][key] ?? []) as unknown[]).splice(index, 1); }); };
  const rowActions = (key: 'skills' | 'experience' | 'earlier' | 'educationItems', index: number) => <div className="admin-actions"><button type="button" onClick={() => move(key, index, -1)} disabled={index === 0}>↑</button><button type="button" onClick={() => move(key, index, 1)} disabled={index === (content[key]?.length ?? 0) - 1}>↓</button><button type="button" onClick={() => remove(key, index)}>Eliminar</button></div>;
  const upload = async (file: File | undefined, lang: 'es' | 'en') => {
    if (!file) return;
    if (file.type !== 'application/pdf' || file.size < 8 || file.size > 4 * 1024 * 1024) { setError('Selecciona un PDF de hasta 4 MiB.'); return; }
    const token = localStorage.getItem('admin_token'); if (!token) { setError('Sesión requerida.'); return; }
    const form = new FormData(); form.append('locale', lang); form.append('file', file);
    setBusy(true); setError('');
    try { const response = await fetch('/api/upload-cv', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form }); const data = await response.json(); if (!response.ok || !data.url) throw new Error();
      change(next => { next[lang === 'es' ? 'pdfEs' : 'pdfEn'] = data.url; }); setSuccess('PDF cargado. Guarda el currículum para publicar el enlace.'); }
    catch { setError('No se pudo cargar el PDF. El documento anterior sigue disponible.'); }
    finally { setBusy(false); }
  };
  return <ProtectedRoute><div className="admin-page admin-cv">
    <header className="admin-page-head"><div><p className="admin-eyebrow">Contenido público</p><h1>Currículum</h1><p>La estructura pública se mantiene; los cambios se guardan solo al confirmar.</p></div><a href="/curriculum" target="_blank" rel="noopener noreferrer">Ver página ↗</a></header>
    {loading ? <p role="status">Cargando currículum…</p> : <>
      {error && <AdminNotice>{error}</AdminNotice>}{success && <AdminNotice kind="success">{success}</AdminNotice>}
      <div className="admin-cv-toolbar"><div className="admin-actions">{sections.map(item => <button type="button" key={item} aria-current={section === item ? 'page' : undefined} onClick={() => setSection(item)}>{item}</button>)}</div><div className="admin-actions"><button type="button" aria-pressed={locale === 'es'} onClick={() => setLocale('es')}>ES</button><button type="button" aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>EN</button></div></div>
      <AdminCard className="admin-editor">
        {section === 'Información' && <><h2>Datos básicos</h2><div className="admin-form-grid">{(['name', 'location', 'phone', 'email', 'website', 'websiteHref', 'github', 'githubHref', 'linkedin', 'linkedinHref'] as const).map(key => <div key={key}>{field(contactLabels[key], document.contact[key], value => change(next => { next.contact[key] = value; }))}</div>)}</div>{contentField('pageTitle', 'Nombre de la página')}{contentField('headline', 'Titular profesional')}</>}
        {section === 'Perfil' && <><h2>Perfil profesional · {locale.toUpperCase()}</h2>{contentField('profile', 'Texto completo', true)}<h3>Rótulos de secciones</h3><div className="admin-form-grid">{(Object.keys(content.labels) as (keyof typeof content.labels)[]).map(key => <div key={key}>{field(key, content.labels[key], value => change(next => { next[locale].labels[key] = value; }))}</div>)}</div></>}
        {section === 'Experiencia' && <><h2>Experiencia profesional · {locale.toUpperCase()}</h2>{content.experience.map((job, index) => <div className="admin-card" key={index}><div className="admin-form-grid">{field('Empresa', job.company, value => change(next => { next[locale].experience[index].company = value; }))}{field('Cargo', job.role, value => change(next => { next[locale].experience[index].role = value; }))}{field('Fechas o periodo', job.period, value => change(next => { next[locale].experience[index].period = value; }))}{field('Nota', job.note ?? '', value => change(next => { next[locale].experience[index].note = value; }))}</div>{field('Logros (uno por línea)', job.points.join('\n'), value => change(next => { next[locale].experience[index].points = value.split('\n').filter(Boolean); }), true)}{rowActions('experience', index)}</div>)}<button type="button" className="admin-button" onClick={() => change(next => { for (const language of ['es', 'en'] as const) next[language].experience.push({ company: '', role: '', period: '', points: [] }); })}>Añadir experiencia</button><h2>Experiencia anterior</h2>{content.earlier.map((item, index) => <div className="admin-card" key={index}><div className="admin-form-grid">{field('Título', item.title, value => change(next => { next[locale].earlier[index].title = value; }))}{field('Detalle', item.detail, value => change(next => { next[locale].earlier[index].detail = value; }), true)}</div>{rowActions('earlier', index)}</div>)}<button type="button" className="admin-button" onClick={() => change(next => { for (const language of ['es', 'en'] as const) next[language].earlier.push({ title: '', detail: '' }); })}>Añadir experiencia anterior</button></>}
        {section === 'Educación' && <><h2>Educación · {locale.toUpperCase()}</h2>{content.educationItems?.map((item, index) => <div className="admin-card" key={index}><div className="admin-form-grid">{field('Institución', item.institution, value => change(next => { next[locale].educationItems![index].institution = value; }))}{field('Formación', item.qualification, value => change(next => { next[locale].educationItems![index].qualification = value; }))}{field('Fechas', item.period, value => change(next => { next[locale].educationItems![index].period = value; }))}{field('Descripción', item.description, value => change(next => { next[locale].educationItems![index].description = value; }), true)}</div>{rowActions('educationItems', index)}</div>)}<button type="button" className="admin-button" onClick={() => change(next => { for (const language of ['es', 'en'] as const) (next[language].educationItems ??= []).push({ institution: '', qualification: '', period: '', description: '' }); })}>Añadir educación</button><h2>Idiomas</h2>{contentField('languages', 'Idiomas', true)}</>}
        {section === 'Competencias' && <><h2>Competencias técnicas · {locale.toUpperCase()}</h2>{content.skills.map((item, index) => <div className="admin-card" key={index}><div className="admin-form-grid">{field('Categoría', item.label, value => change(next => { next[locale].skills[index].label = value; }))}{field('Tecnologías y detalle', item.detail, value => change(next => { next[locale].skills[index].detail = value; }), true)}</div>{rowActions('skills', index)}</div>)}<button type="button" className="admin-button" onClick={() => change(next => { for (const language of ['es', 'en'] as const) next[language].skills.push({ label: '', detail: '' }); })}>Añadir categoría</button></>}
        {section === 'PDF' && <><h2>Documentos PDF</h2>{(['es', 'en'] as const).map(lang => <div className="admin-card" key={lang}><h3>PDF {lang.toUpperCase()}</h3><p>Actual: <a href={lang === 'es' ? document.pdfEs : document.pdfEn} target="_blank" rel="noopener noreferrer">{(lang === 'es' ? document.pdfEs : document.pdfEn).split('/').pop()}</a></p><label className="admin-field"><span>Reemplazar PDF (máximo 4 MiB)</span><input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={event => void upload(event.target.files?.[0], lang)} /></label></div>)}{contentField('downloadEs', 'Texto de descarga ES')}{contentField('downloadEn', 'Texto de descarga EN')}</>}
      </AdminCard>
      <div className="admin-cv-save"><label className="admin-check"><input type="checkbox" checked={published} onChange={event => { setPublished(event.target.checked); setDirty(true); }} /> Publicado</label><span role="status">{dirty ? 'Cambios sin guardar' : 'Sin cambios pendientes'}</span><AdminButton type="button" disabled={busy || !dirty} onClick={save}>{busy ? 'Guardando…' : 'Guardar currículum'}</AdminButton></div>
    </>}
  </div></ProtectedRoute>;
}
