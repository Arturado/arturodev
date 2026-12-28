"use client";

import { useEffect, useState } from "react";
import { AdminButton, AdminNotice } from "@/components/admin/ui";
import { FALLBACK_FEATURED_SLUGS, selectFeaturedProjects } from "@/components/sections/selectFeaturedProjects";
import { encodeFeaturedProjectIds, MAX_FEATURED_PROJECTS, readFeaturedProjectIds } from "@/data/featuredProjects";
import api from "@/lib/api";

type ProjectOption = { id: string; slug: string; name: string; nameEn?: string; published: boolean };
const fallbackIds = (projects: ProjectOption[]) => selectFeaturedProjects(projects, FALLBACK_FEATURED_SLUGS).selection.map(project => project.id);

export default function FeaturedProjectsEditor({ projects, projectsLoaded, projectsError }: { projects: ProjectOption[]; projectsLoaded: boolean; projectsError: boolean }) {
  const [ids, setIds] = useState<string[]>([]);
  const [fallback, setFallback] = useState(true);
  const [candidate, setCandidate] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!projectsLoaded) return;
    let active = true;
    api.get("/config").then(response => {
      if (!active) return;
      const configured = readFeaturedProjectIds(response.data.featured_projects_v1);
      setFallback(configured === null);
      setIds(configured ?? fallbackIds(projects));
    }).catch(() => { if (active) setError("No se pudo cargar la selección destacada."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
    // Initial catalog load only; later project edits should not discard an unsaved selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectsLoaded]);

  const available = projects.filter(project => project.published && !ids.includes(project.id));
  const move = (index: number, offset: number) => setIds(current => {
    const next = [...current];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    return next;
  });
  const save = async () => {
    setError(""); setNotice("");
    if (ids.some(id => !projects.some(project => project.id === id && project.published))) {
      setError("Quita los proyectos no publicados o eliminados antes de guardar."); return;
    }
    setSaving(true);
    try {
      await api.put("/config", { featured_projects_v1: encodeFeaturedProjectIds(ids) });
      setFallback(false);
      setNotice("Destacados guardados.");
    } catch {
      setError("No se pudo guardar la selección destacada.");
    } finally { setSaving(false); }
  };
  const restore = async () => {
    if (!window.confirm("¿Restaurar la selección predeterminada de la portada?")) return;
    setSaving(true); setError(""); setNotice("");
    try {
      await api.put("/config", { featured_projects_v1: "" });
      setIds(fallbackIds(projects)); setFallback(true); setCandidate("");
      setNotice("Selección predeterminada restaurada.");
    } catch { setError("No se pudo restaurar la selección predeterminada."); }
    finally { setSaving(false); }
  };

  if (projectsError) return <section className="admin-card admin-featured"><AdminNotice>No se pudo cargar el catálogo de proyectos. Recarga la página para editar destacados.</AdminNotice></section>;

  return <section className="admin-card admin-featured" aria-labelledby="featured-projects-title">
    <div className="admin-page-head"><div><h2 id="featured-projects-title">Destacados de la portada</h2><p>Selecciona hasta cinco proyectos publicados. El orden del catálogo se administra abajo.</p></div></div>
    {error && <AdminNotice>{error}</AdminNotice>}{notice && <AdminNotice kind="success">{notice}</AdminNotice>}
    {loading ? <p className="admin-empty">Cargando destacados…</p> : <>
      {fallback && <p className="admin-featured-hint">Se usa la selección predeterminada hasta que guardes una nueva.</p>}
      <ol className="admin-featured-list">{ids.map((id, index) => {
        const project = projects.find(item => item.id === id);
        return <li key={id}><span className="admin-featured-position">{String(index + 1).padStart(2, "0")}</span><span className="admin-featured-name">{project?.name ?? "Proyecto eliminado"}<small>{project?.nameEn || project?.slug || id}{!project?.published && " · No publicado"}</small></span><div className="admin-actions"><button type="button" aria-label={`Subir ${project?.name ?? id}`} disabled={index === 0 || saving} onClick={() => move(index, -1)}>↑</button><button type="button" aria-label={`Bajar ${project?.name ?? id}`} disabled={index === ids.length - 1 || saving} onClick={() => move(index, 1)}>↓</button><button type="button" aria-label={`Quitar ${project?.name ?? id}`} disabled={saving} onClick={() => setIds(current => current.filter(item => item !== id))}>Quitar</button></div></li>;
      })}</ol>
      {ids.length === 0 && <p className="admin-featured-hint">Sin destacados: el catálogo publicado permanece accesible en la portada.</p>}
      <div className="admin-featured-controls"><label className="admin-field"><span>Agregar proyecto publicado</span><select value={candidate} onChange={event => setCandidate(event.target.value)} disabled={ids.length >= MAX_FEATURED_PROJECTS || saving}><option value="">Seleccionar proyecto</option>{available.map(project => <option key={project.id} value={project.id}>{project.name}{project.nameEn ? ` / ${project.nameEn}` : ""}</option>)}</select></label><AdminButton type="button" disabled={!candidate || ids.length >= MAX_FEATURED_PROJECTS || saving} onClick={() => { setIds(current => [...current, candidate]); setCandidate(""); }}>Agregar</AdminButton></div>
      <div className="admin-featured-save"><AdminButton type="button" disabled={saving} onClick={save}>{saving ? "Guardando…" : "Guardar destacados"}</AdminButton><button type="button" disabled={saving || fallback} onClick={restore}>Restaurar selección predeterminada</button></div>
    </>}
  </section>;
}
