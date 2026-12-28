"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/admin/ProtectedRoute";
import ImageUpload from "@/components/admin/ImageUpload";
import { AdminButton, AdminNotice } from "@/components/admin/ui";
import api from "@/lib/api";

type About = { bio: string; bioEn: string; photoUrl: string; available: boolean };
const empty: About = { bio: "", bioEn: "", photoUrl: "", available: true };

export default function AdminAbout() {
  const [form, setForm] = useState<About>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/about").then((res) => {
      if (active) setForm({ bio: res.data.bio ?? "", bioEn: res.data.bioEn ?? "", photoUrl: res.data.photoUrl ?? "", available: res.data.available ?? true });
    }).catch(() => { if (active) setError("No se pudo cargar Sobre mí."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      await api.put("/about", form);
      setSaved(true);
    } catch {
      setError("No se pudo guardar Sobre mí.");
    } finally {
      setSaving(false);
    }
  };

  return <ProtectedRoute><div className="admin-page admin-about">
    <header className="admin-page-head"><div><p className="admin-eyebrow">Contenido público · ES/EN</p><h1>Sobre mí</h1><p>Actualiza la fotografía y la presentación bilingüe.</p></div></header>
    {error && <AdminNotice>{error}</AdminNotice>}
    {saved && <AdminNotice kind="success">Sobre mí guardado.</AdminNotice>}
    {loading ? <p className="admin-empty">Cargando Sobre mí…</p> : <form onSubmit={handleSubmit} className="admin-card admin-about-form">
      <div className="admin-about-photo-field"><h2>Fotografía</h2><p>La vista previa conserva la proporción 3:4 de la portada.</p><ImageUpload value={form.photoUrl} onChange={(photoUrl) => setForm(current => ({ ...current, photoUrl }))} previewClassName="admin-about-photo-preview" previewFit="contain" previewSizes="240px" /></div>
      <div className="admin-about-copy-fields"><h2>Presentación</h2><div className="admin-about-bios">
        <label className="admin-field"><span>Biografía ES</span><textarea value={form.bio} onChange={(event) => setForm(current => ({ ...current, bio: event.target.value }))} placeholder="Cuenta quién eres y a qué te dedicas…" rows={12} /></label>
        <label className="admin-field"><span>Biografía EN</span><textarea value={form.bioEn} onChange={(event) => setForm(current => ({ ...current, bioEn: event.target.value }))} placeholder="Tell who you are and what you do…" rows={12} /></label>
      </div></div>
      <label className="admin-check admin-about-availability"><input type="checkbox" checked={form.available} onChange={(event) => setForm(current => ({ ...current, available: event.target.checked }))} /> Disponible para proyectos</label>
      <div className="admin-about-save"><AdminButton type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</AdminButton></div>
    </form>}
  </div></ProtectedRoute>;
}
