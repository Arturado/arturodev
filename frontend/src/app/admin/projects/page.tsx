"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/admin/ProtectedRoute";
import ImageUpload from "@/components/admin/ImageUpload";
import RichTextEditor from "@/components/admin/RichTextEditor";
import SortableProject from "@/components/admin/SortableProject";
import FeaturedProjectsEditor from "@/components/admin/FeaturedProjectsEditor";
import api from "@/lib/api";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";

type Project = {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  longDescription: string;
  longDescriptionEn: string;
  techs: string[];
  image: string;
  liveUrl: string;
  repoUrl: string;
  year: string;
  published: boolean;
};

type ProjectForm = Omit<Project, "id" | "techs"> & { techs: string[] | string };

const empty: ProjectForm = {
  slug: "", name: "", nameEn: "", description: "", descriptionEn: "",
  longDescription: "", longDescriptionEn: "",
  techs: [], image: "", liveUrl: "", repoUrl: "",
  year: new Date().getFullYear().toString(), published: true,
};

export default function AdminProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [projectsError, setProjectsError] = useState(false);
  const [form, setForm] = useState<ProjectForm>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchProjects = async () => {
    try {
      const res = await api.get("/projects/admin/all");
      setProjects(res.data);
      setProjectsLoaded(true);
      setProjectsError(false);
    } catch {
      setProjectsError(true);
    }
  };

  useEffect(() => {
    api.get("/projects/admin/all").then((res) => {
      setProjects(res.data);
      setProjectsLoaded(true);
    }).catch(() => setProjectsError(true));
  }, []);

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = projects.findIndex(p => p.id === active.id);
    const newIndex = projects.findIndex(p => p.id === over.id);
    const newOrder = arrayMove(projects, oldIndex, newIndex);

    setProjects(newOrder);
    setSaving(true);
    try {
      await api.put("/projects/reorder", { ids: newOrder.map(p => p.id) });
    } catch (err) {
      console.error(err);
      fetchProjects();
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = {
        ...form,
        techs: typeof form.techs === "string"
          ? form.techs.split(",").map(t => t.trim())
          : form.techs,
      };
      if (editing) {
        await api.put(`/projects/${editing}`, data);
      } else {
        await api.post("/projects", data);
      }
      setForm(empty);
      setEditing(null);
      setShowForm(false);
      fetchProjects();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (p: Project) => {
    setForm({
      ...p,
      nameEn: p.nameEn ?? "",
      descriptionEn: p.descriptionEn ?? "",
      longDescriptionEn: p.longDescriptionEn ?? "",
    });
    setEditing(p.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Eliminar proyecto?")) return;
    await api.delete(`/projects/${id}`);
    fetchProjects();
  };

  return (
    <ProtectedRoute>
      <div>
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-white">Proyectos</h1>
            {saving && <span className="text-violet-400 text-xs font-mono animate-pulse">Guardando orden...</span>}
          </div>
          <button
            onClick={() => { setForm(empty); setEditing(null); setShowForm(!showForm); }}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm rounded-xl transition-colors"
          >
            {showForm ? "Cancelar" : "+ Nuevo proyecto"}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-gray-900/50 border border-gray-800 rounded-2xl p-6 mb-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            {([
              { key: "name", label: "Nombre", placeholder: "Mi proyecto" },
              { key: "slug", label: "Slug", placeholder: "mi-proyecto" },
              { key: "year", label: "Año", placeholder: "2024" },
              { key: "liveUrl", label: "URL en vivo", placeholder: "https://..." },
              { key: "repoUrl", label: "Repositorio", placeholder: "https://github.com/..." },
            ] as const).map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="text-gray-600 text-xs font-mono mb-1 block">{label}</label>
                <input
                  value={form[key]}
                  onChange={(e) => setForm(current => ({ ...current, [key]: e.target.value, ...((key === "name" && !editing) ? { slug: e.target.value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-") } : {}) }))}
                  placeholder={placeholder}
                  className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
                />
              </div>
            ))}
            <div className="md:col-span-2">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Imagen</label>
              <ImageUpload value={form.image} onChange={(url) => setForm({ ...form, image: url })} />
            </div>
            <div className="md:col-span-2">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Tecnologías (separadas por coma)</label>
              <input
                value={Array.isArray(form.techs) ? form.techs.join(", ") : form.techs}
                onChange={(e) => setForm({ ...form, techs: e.target.value })}
                placeholder="React, Next.js, PostgreSQL"
                className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
              />
            </div>
            <div>
              <label className="text-gray-600 text-xs font-mono mb-1 block">Nombre EN</label>
              <input
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                placeholder="My project (English)"
                className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Descripción corta ES</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Descripción breve del proyecto"
                className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Descripción corta EN</label>
              <input
                value={form.descriptionEn}
                onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                placeholder="Short project description (English)"
                className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Descripción larga (ES)</label>
              <RichTextEditor value={form.longDescription} onChange={(v) => setForm({ ...form, longDescription: v })} />
            </div>
            <div className="md:col-span-2 border-t border-gray-800 pt-4">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Descripción larga (EN)</label>
              <RichTextEditor value={form.longDescriptionEn} onChange={(v) => setForm({ ...form, longDescriptionEn: v })} />
            </div>
            <div className="md:col-span-2 flex items-center gap-3">
              <input
                type="checkbox"
                id="published"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="w-4 h-4 accent-violet-500"
              />
              <label htmlFor="published" className="text-gray-400 text-sm">Publicado</label>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-colors"
              >
                {loading ? "Guardando..." : editing ? "Actualizar" : "Crear proyecto"}
              </button>
            </div>
          </form>
        )}

        <FeaturedProjectsEditor projects={projects} projectsLoaded={projectsLoaded} projectsError={projectsError} />

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={projects.map(p => p.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {projects.length === 0 && (
                <div className="text-center py-16 text-gray-600">No hay proyectos todavía</div>
              )}
              {projects.map((p) => (
                <SortableProject
                  key={p.id}
                  project={p}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        {projects.length > 1 && (
          <p className="text-center text-gray-700 text-xs font-mono mt-6">
            ⠿ arrastrá para reordenar
          </p>
        )}
      </div>
    </ProtectedRoute>
  );
}
