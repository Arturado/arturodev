"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/admin/ProtectedRoute";
import api from "@/lib/api";

type DashboardStats = {
  posts: { published: number; drafts: number };
  projects: { published: number; drafts: number };
  messages: { received: number; unread: number };
};

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchStats = async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await api.get<DashboardStats>("/admin/dashboard/stats");
      setStats(response.data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      if (localStorage.getItem("admin_token")) void fetchStats();
    });
  }, []);

  const cards = [
    { title: "Artículos", href: "/admin/posts", primaryLabel: "Publicados", primary: stats?.posts.published, secondaryLabel: "Borradores", secondary: stats?.posts.drafts },
    { title: "Proyectos", href: "/admin/projects", primaryLabel: "Publicados", primary: stats?.projects.published, secondaryLabel: "Borradores", secondary: stats?.projects.drafts },
    { title: "Mensajes", href: "/admin/messages", primaryLabel: "Recibidos", primary: stats?.messages.received, secondaryLabel: "Sin leer", secondary: stats?.messages.unread },
  ];
  const count = (value: number | undefined) => loading ? "…" : error ? "—" : value ?? 0;
  const empty = !loading && !error && stats !== null &&
    stats.posts.published + stats.posts.drafts + stats.projects.published + stats.projects.drafts + stats.messages.received === 0;

  return (
    <ProtectedRoute>
      <div className="admin-page admin-dashboard">
        <div className="admin-page-head">
          <div>
            <p className="admin-eyebrow">Resumen administrativo</p>
            <h1>Estado del sitio</h1>
            <p>Contenido y solicitudes que requieren seguimiento.</p>
          </div>
        </div>

        {error && <div className="admin-alert" role="alert">No se pudieron cargar los indicadores. <button type="button" onClick={() => void fetchStats()} disabled={loading}>Reintentar</button></div>}
        {loading && <p className="admin-dashboard-loading" role="status">Cargando indicadores…</p>}

        <section className="admin-dashboard-stats" aria-label="Indicadores del sitio">
          {cards.map(card => (
            <Link key={card.href} href={card.href} className="admin-card admin-dashboard-stat">
              <div className="admin-dashboard-stat-header"><h2>{card.title}</h2><span aria-hidden="true">↗</span></div>
              <div className="admin-dashboard-stat-main"><strong>{count(card.primary)}</strong><span>{card.primaryLabel}</span></div>
              <div className="admin-dashboard-stat-secondary"><span>{card.secondaryLabel}</span><strong>{count(card.secondary)}</strong></div>
            </Link>
          ))}
        </section>

        {empty && <p className="admin-dashboard-empty" role="status">Aún no hay artículos, proyectos ni mensajes. Puedes comenzar desde las tarjetas superiores.</p>}
      </div>
    </ProtectedRoute>
  );
}
