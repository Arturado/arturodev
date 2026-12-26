"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/admin/ProtectedRoute";
import ImageUpload from "@/components/admin/ImageUpload";
import api from "@/lib/api";
import { sanitizeBlogHtml } from "@/lib/sanitize-blog-html.mjs";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { AdminButton, AdminNotice, AdminTable } from '@/components/admin/ui';

type Category = {
  id: string;
  name: string;
  nameEn: string;
  slug: string;
};

type Post = {
  id: string;
  slug: string;
  title: string;
  titleEn: string;
  excerpt: string;
  excerptEn: string;
  content: string;
  contentEn: string;
  tags: string[];
  readTime: string;
  imageUrl: string;
  categoryId: string;
  published: boolean;
  category?: { id: string; name: string };
};

type PostForm = Omit<Post, 'id' | 'tags'> & { tags: string[] | string };
const empty: PostForm = {
  slug: "", title: "", titleEn: "", excerpt: "", excerptEn: "",
  content: "", contentEn: "", tags: [], readTime: "5 min",
  imageUrl: "", categoryId: "", published: true,
};

export default function AdminPosts() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<PostForm>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchPosts = async () => {
    try { const res = await api.get("/posts/admin/all"); setPosts(res.data); }
    catch { setError('No se pudieron cargar los posts.'); }
  };

  useEffect(() => {
    let active = true;
    api.get<Post[]>('/posts/admin/all').then(res => { if (active) setPosts(res.data); }).catch(() => { if (active) setError('No se pudieron cargar los posts.'); });
    api.get<Category[]>('/categories').then(res => { if (active) setCategories(res.data); }).catch(() => { if (active) setError('No se pudieron cargar las categorías.'); });
    return () => { active = false; };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = {
        ...form,
        tags: typeof form.tags === "string" ? (form.tags as string).split(",").map(t => t.trim()) : form.tags,
        categoryId: form.categoryId || null,
      };
      if (editing) {
        await api.put(`/posts/${editing}`, data);
      } else {
        await api.post("/posts", data);
      }
      setForm(empty);
      setEditing(null);
      setShowForm(false);
      fetchPosts();
    } catch {
      setError('No se pudo guardar el post.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (p: Post) => {
    setForm({
      ...p,
      titleEn: p.titleEn ?? "",
      excerptEn: p.excerptEn ?? "",
      content: sanitizeBlogHtml(p.content),
      contentEn: sanitizeBlogHtml(p.contentEn ?? ""),
      imageUrl: p.imageUrl ?? "",
      categoryId: p.category?.id ?? p.categoryId ?? "",
    });
    setEditing(p.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Eliminar post?")) return;
    try { await api.delete(`/posts/${id}`); await fetchPosts(); }
    catch { setError('No se pudo eliminar el post.'); }
  };

  return (
    <ProtectedRoute>
      <div className="admin-page admin-posts">
        {error && <AdminNotice>{error}</AdminNotice>}
        <div className="admin-page-head">
          <div><p className="admin-eyebrow">Contenido público</p><h1>Posts</h1><p>Administra artículos y traducciones.</p></div>
          <AdminButton onClick={() => { setForm(empty); setEditing(null); setShowForm(!showForm); }}>
            {showForm ? "Cancelar" : "+ Nuevo post"}
          </AdminButton>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-gray-900/50 border border-gray-800 rounded-2xl p-6 mb-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            {([
              { key: "title", label: "Título", placeholder: "Mi primer post" },
              { key: "slug", label: "Slug", placeholder: "mi-primer-post" },
              { key: "readTime", label: "Tiempo de lectura", placeholder: "5 min" },
            ] as const).map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="text-gray-600 text-xs font-mono mb-1 block">{label}</label>
                <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={placeholder} className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors" />
              </div>
            ))}
            <div>
              <label className="text-gray-600 text-xs font-mono mb-1 block">Categoría</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
              >
                <option value="">Sin categoría</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-gray-600 text-xs font-mono mb-1 block">Tags (separados por coma)</label>
              <input value={Array.isArray(form.tags) ? form.tags.join(", ") : form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="Next.js, React, Backend" className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors" />
            </div>
            <div className="md:col-span-2">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Imagen</label>
              <ImageUpload value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} />
            </div>
            <div className="md:col-span-2">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Excerpt</label>
              <input value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} placeholder="Resumen corto del post..." className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors" />
            </div>
            <div className="md:col-span-2">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Contenido</label>
              <RichTextEditor value={form.content} onChange={(v) => setForm({ ...form, content: v })} />
            </div>

            <div className="md:col-span-2 border-t border-gray-800 pt-4">
              <span className="text-violet-400 text-xs font-mono uppercase tracking-wide">Versión EN (opcional)</span>
            </div>
            <div className="md:col-span-2">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Título (EN)</label>
              <input value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} placeholder="My first post" className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors" />
            </div>
            <div className="md:col-span-2">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Extracto (EN)</label>
              <textarea value={form.excerptEn} onChange={(e) => setForm({ ...form, excerptEn: e.target.value })} rows={3} placeholder="Short summary of the post..." className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors resize-none" />
            </div>
            <div className="md:col-span-2">
              <label className="text-gray-600 text-xs font-mono mb-1 block">Contenido (EN)</label>
              <RichTextEditor value={form.contentEn} onChange={(v) => setForm({ ...form, contentEn: v })} />
            </div>

            <div className="md:col-span-2 flex items-center gap-3">
              <input type="checkbox" id="published" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} className="w-4 h-4 accent-violet-500" />
              <label htmlFor="published" className="text-gray-400 text-sm">Publicado</label>
            </div>
            <div className="md:col-span-2">
              <button type="submit" disabled={loading} className="px-6 py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-colors">
                {loading ? "Guardando..." : editing ? "Actualizar" : "Crear post"}
              </button>
            </div>
          </form>
        )}

        <AdminTable rows={posts} rowKey={post => post.id} empty="No hay posts todavía" columns={[
          { heading: 'Artículo', cell: post => <div><strong>{post.title}</strong><small>{post.slug} · {post.readTime}</small></div> },
          { heading: 'Estado', cell: post => <span className={post.published ? 'admin-status published' : 'admin-status'}>{post.published ? 'Publicado' : 'Borrador'}</span> },
          { heading: 'Etiquetas', cell: post => post.tags.slice(0, 3).join(', ') || '—' },
          { heading: 'Acciones', cell: post => <div className="admin-actions"><button onClick={() => handleEdit(post)}>Editar</button><button onClick={() => handleDelete(post.id)}>Eliminar</button></div> },
        ]} />
      </div>
    </ProtectedRoute>
  );
}
