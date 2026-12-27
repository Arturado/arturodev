'use client';

import type { Localized } from '@/data/editorialContent';

export function LocalizedField({ label, value, onChange, multiline = false, required = true }: { label: string; value: Localized; onChange: (value: Localized) => void; multiline?: boolean; required?: boolean }) {
  return <div className="admin-form-grid">{(['es', 'en'] as const).map(locale => <label className="admin-field" key={locale}><span>{label} {locale.toUpperCase()}</span>{multiline ? <textarea required={required} value={value[locale]} onChange={event => onChange({ ...value, [locale]: event.target.value })} /> : <input required={required} value={value[locale]} onChange={event => onChange({ ...value, [locale]: event.target.value })} />}</label>)}</div>;
}

export function OrderActions({ label, index, total, onMove, onDelete }: { label: string; index: number; total: number; onMove: (offset: number) => void; onDelete: () => void }) {
  return <div className="admin-actions"><button type="button" disabled={index === 0} aria-label={`Subir ${label}`} onClick={() => onMove(-1)}>↑</button><button type="button" disabled={index === total - 1} aria-label={`Bajar ${label}`} onClick={() => onMove(1)}>↓</button><button type="button" onClick={onDelete}>Eliminar</button></div>;
}

export function moveOrdered<T extends { order: number }>(items: T[], index: number, offset: number): T[] {
  const next = [...items].sort((a, b) => a.order - b.order);
  const target = index + offset;
  if (target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next.map((item, order) => ({ ...item, order }));
}
