"use client";

import { useEffect, useRef, type ReactNode } from 'react';

export function AdminButton({ children, className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`admin-button ${className}`} {...props}>{children}</button>;
}
export function AdminCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`admin-card ${className}`}>{children}</div>;
}
export function AdminNotice({ children, kind = 'error' }: { children: ReactNode; kind?: 'error' | 'success' }) {
  return <p className={kind === 'error' ? 'admin-alert' : 'admin-success'} role={kind === 'error' ? 'alert' : 'status'}>{children}</p>;
}
export function AdminField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="admin-field"><span>{label}</span>{children}</label>;
}
export function AdminTable<T>({ rows, columns, rowKey, empty }: { rows: T[]; columns: { heading: string; cell: (row: T) => ReactNode }[]; rowKey: (row: T) => string; empty: string }) {
  if (!rows.length) return <p className="admin-empty">{empty}</p>;
  return <div className="admin-table-wrap"><table className="admin-table"><thead><tr>{columns.map(column => <th scope="col" key={column.heading}>{column.heading}</th>)}</tr></thead><tbody>{rows.map(row => <tr key={rowKey(row)}>{columns.map(column => <td key={column.heading} data-label={column.heading}>{column.cell(row)}</td>)}</tr>)}</tbody></table></div>;
}
export function AdminConfirmDialog({ open, title, children, onCancel, onConfirm }: { open: boolean; title: string; children: ReactNode; onCancel: () => void; onConfirm: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; if (!dialog) return; if (open && !dialog.open) dialog.showModal(); if (!open && dialog.open) dialog.close(); }, [open]);
  return <dialog ref={ref} className="admin-dialog" aria-labelledby="admin-dialog-title" aria-describedby="admin-dialog-description" onCancel={onCancel}><h2 id="admin-dialog-title">{title}</h2><p id="admin-dialog-description">{children}</p><div className="admin-actions"><button type="button" onClick={onCancel} autoFocus>Cancelar</button><AdminButton type="button" onClick={onConfirm}>Confirmar</AdminButton></div></dialog>;
}
