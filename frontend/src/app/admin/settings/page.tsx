"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/admin/ProtectedRoute";
import api from "@/lib/api";
import { encodeFooterLinks, readFooterLinks, validateFooterLinks, type FooterLink } from '@/data/footerLinks';
import { readPalette, readTypography } from '@/data/appearance';
import AppearancePreview from '@/components/admin/AppearancePreview';
import { encodeAnalyticsConfig, readAnalyticsConfig, type AnalyticsConfig } from '@/data/analyticsConfig';

type Config = {
  site_name: string;
  site_title: string;
  site_description: string;
  site_email: string;
  site_location: string;
  site_available: string;
  social_github: string;
  social_linkedin: string;
  social_twitter: string;
  primary_color: string;
  appearance_palette: string;
  appearance_typography: string;
  show_blog: string;
  show_experience: string;
  show_portfolio: string;
  footer_copyright: string;
  footer_links_v1: string;
  footer_link_1_label_es: string; footer_link_1_label_en: string; footer_link_1_href: string;
  footer_link_2_label_es: string; footer_link_2_label_en: string; footer_link_2_href: string;
  footer_link_3_label_es: string; footer_link_3_label_en: string; footer_link_3_href: string;
};

export default function AdminSettings() {
  const [config, setConfig] = useState<Config>({
    site_name: "",
    site_title: "",
    site_description: "",
    site_email: "",
    site_location: "",
    site_available: "true",
    social_github: "",
    social_linkedin: "",
    social_twitter: "",
    primary_color: "#7c3aed",
    appearance_palette: "editorial",
    appearance_typography: "current",
    show_blog: "true",
    show_experience: "true",
    show_portfolio: "true",
    footer_copyright: "",
    footer_links_v1: "",
    footer_link_1_label_es: "", footer_link_1_label_en: "", footer_link_1_href: "",
    footer_link_2_label_es: "", footer_link_2_label_en: "", footer_link_2_href: "",
    footer_link_3_label_es: "", footer_link_3_label_en: "", footer_link_3_href: "",
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [footerLinks, setFooterLinks] = useState<FooterLink[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsConfig>(readAnalyticsConfig());

  useEffect(() => {
    api.get("/config").then(res => {
      setConfig(current => Object.fromEntries(Object.keys(current).map(key => [key, key === 'appearance_palette' ? readPalette(res.data[key]) : key === 'appearance_typography' ? readTypography(res.data[key]) : typeof res.data[key] === 'string' ? res.data[key] : current[key as keyof Config]])) as Config);
      setFooterLinks(readFooterLinks(res.data));
      setAnalytics(readAnalyticsConfig(res.data.analytics_v1));
      setLoading(false);
    }).catch(() => { setLoadError(true); setLoading(false); });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const invalid = validateFooterLinks(footerLinks);
    if (invalid) { setSaveError(invalid); return; }
    if (!/^GTM-[A-Z0-9]{6,12}$/.test(analytics.gtmId)) { setSaveError('Introduce un ID GTM válido, por ejemplo GTM-ABC1234.'); return; }
    setSaving(true);
    setSaveError('');
    try {
      await api.put("/config", { ...config, footer_links_v1: encodeFooterLinks(footerLinks), analytics_v1: encodeAnalyticsConfig(analytics) });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setSaveError('No se pudo guardar. Revisa los campos y enlaces e inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="flex items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
        </div>
      </ProtectedRoute>
    );
  }

  if (loadError) return <ProtectedRoute><p role="alert" className="text-red-400">No se pudo cargar la configuración. Recarga la página para intentarlo de nuevo.</p></ProtectedRoute>;

  return (
    <ProtectedRoute>
      <div>
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-white">Configuración</h1>
          {saved && <span role="status" className="text-green-400 text-sm font-mono">✓ Guardado</span>}
        </div>
        {saveError && <p role="alert" className="text-red-400 text-sm mb-4">{saveError}</p>}

        <form onSubmit={handleSubmit} className="space-y-8">

          {/* Información personal */}
          <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-6">
            <h2 className="text-white font-semibold mb-6 pb-3 border-b border-gray-800">Información personal</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { key: "site_name", label: "Tu nombre", placeholder: "Arturo" },
                { key: "site_title", label: "Título profesional", placeholder: "Full Stack Developer" },
                { key: "site_email", label: "Email de contacto", placeholder: "hola@tudominio.com" },
                { key: "site_location", label: "Ubicación", placeholder: "Santiago, Chile" },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="text-gray-600 text-xs font-mono mb-1 block">{label}</label>
                  <input
                    value={config[key as keyof Config]}
                    onChange={(e) => setConfig({ ...config, [key]: e.target.value })}
                    placeholder={placeholder}
                    className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
                  />
                </div>
              ))}
              <div className="md:col-span-2">
                <label className="text-gray-600 text-xs font-mono mb-1 block">Descripción / Bio</label>
                <textarea
                  value={config.site_description}
                  onChange={(e) => setConfig({ ...config, site_description: e.target.value })}
                  placeholder="+7 años construyendo productos digitales..."
                  rows={3}
                  className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors resize-none"
                />
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="available"
                  checked={config.site_available === "true"}
                  onChange={(e) => setConfig({ ...config, site_available: e.target.checked ? "true" : "false" })}
                  className="w-4 h-4 accent-violet-500"
                />
                <label htmlFor="available" className="text-gray-400 text-sm">Disponible para freelance</label>
              </div>
            </div>
          </div>

          {/* Redes sociales */}
          <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-6">
            <h2 className="text-white font-semibold mb-6 pb-3 border-b border-gray-800">Redes sociales</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { key: "social_github", label: "GitHub URL", placeholder: "https://github.com/usuario" },
                { key: "social_linkedin", label: "LinkedIn URL", placeholder: "https://linkedin.com/in/usuario" },
                { key: "social_twitter", label: "Twitter/X URL", placeholder: "https://twitter.com/usuario" },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="text-gray-600 text-xs font-mono mb-1 block">{label}</label>
                  <input
                    value={config[key as keyof Config]}
                    onChange={(e) => setConfig({ ...config, [key]: e.target.value })}
                    placeholder={placeholder}
                    className="w-full bg-gray-800/50 border border-gray-700 focus:border-violet-500 text-gray-300 placeholder-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Secciones visibles */}
          <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-6">
            <h2 className="text-white font-semibold mb-6 pb-3 border-b border-gray-800">Secciones visibles</h2>
            <div className="flex flex-wrap gap-6">
              {[
                { key: "show_portfolio", label: "Portfolio" },
                { key: "show_blog", label: "Blog" },
              ].map(({ key, label }) => (
                <div key={key} className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id={key}
                    checked={config[key as keyof Config] === "true"}
                    onChange={(e) => setConfig({ ...config, [key]: e.target.checked ? "true" : "false" })}
                    className="w-4 h-4 accent-violet-500"
                  />
                  <label htmlFor={key} className="text-gray-400 text-sm">{label}</label>
                </div>
              ))}
            </div>
          </div>

          <section className="admin-card admin-appearance" aria-labelledby="appearance-heading">
            <div><h2 id="appearance-heading">Apariencia</h2><p>Elige una combinación cerrada. La vista previa no cambia el sitio público hasta guardar.</p></div>
            <div className="admin-form-grid">
              <label className="admin-field"><span>Paleta</span><select value={config.appearance_palette} onChange={event => setConfig(current => ({ ...current, appearance_palette: event.target.value }))}><option value="editorial">Editorial actual</option><option value="neutral">Neutro</option><option value="warm">Cálido</option></select></label>
              <label className="admin-field"><span>Tipografía</span><select value={config.appearance_typography} onChange={event => setConfig(current => ({ ...current, appearance_typography: event.target.value }))}><option value="current">Actual</option><option value="alternative">Alternativa editorial</option></select></label>
            </div>
            <AppearancePreview palette={readPalette(config.appearance_palette)} typography={readTypography(config.appearance_typography)} />
          </section>

          <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-6">
            <h2 className="text-white font-semibold mb-6 pb-3 border-b border-gray-800">Footer</h2>
            <label className="text-gray-400 text-sm block mb-2" htmlFor="footer-copyright">Copyright (sin año)</label>
            <input id="footer-copyright" maxLength={180} value={config.footer_copyright} onChange={e => setConfig({ ...config, footer_copyright: e.target.value })} className="w-full bg-gray-800 text-white rounded-lg p-2 mb-5" />
            {footerLinks.map((link, index) => <div key={index} className="border border-gray-700 rounded-lg p-3 mb-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {([['labelEs', 'Texto ES'], ['labelEn', 'Texto EN'], ['href', 'Destino HTTPS o interno']] as const).map(([field, label]) => <label key={field} className="text-gray-400 text-sm">{label}
                  <input value={link[field]} maxLength={field === 'href' ? 500 : 80} onChange={e => setFooterLinks(current => current.map((item, position) => position === index ? { ...item, [field]: e.target.value } : item))} className="w-full bg-gray-800 text-white rounded-lg p-2 mt-1" />
                </label>)}
              </div>
              <div className="flex gap-2 mt-3">
                <button type="button" disabled={index === 0} onClick={() => setFooterLinks(current => { const next = [...current]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; return next; })} aria-label={`Subir enlace ${index + 1}`} className="px-3 py-1 border rounded disabled:opacity-40">↑</button>
                <button type="button" disabled={index === footerLinks.length - 1} onClick={() => setFooterLinks(current => { const next = [...current]; [next[index], next[index + 1]] = [next[index + 1], next[index]]; return next; })} aria-label={`Bajar enlace ${index + 1}`} className="px-3 py-1 border rounded disabled:opacity-40">↓</button>
                <button type="button" onClick={() => setFooterLinks(current => current.filter((_, position) => position !== index))} className="px-3 py-1 border rounded">Eliminar</button>
              </div>
            </div>)}
            <button type="button" disabled={footerLinks.length >= 8} onClick={() => setFooterLinks(current => [...current, { labelEs: '', labelEn: '', href: '' }])} className="px-3 py-2 border rounded disabled:opacity-40">+ Agregar enlace</button>
          </div>

          <section className="bg-gray-900/50 border border-gray-800 rounded-2xl p-6">
            <h2 className="text-white font-semibold mb-3">Analítica</h2>
            <p className="text-gray-400 text-sm mb-5">GTM se carga solo en páginas públicas después de aceptar la analítica.</p>
            <label className="flex items-center gap-3 text-gray-200 mb-5"><input type="checkbox" checked={analytics.enabled} onChange={event => setAnalytics(current => ({ ...current, enabled: event.target.checked }))} className="w-4 h-4 accent-violet-500" />Activar Google Tag Manager</label>
            <label className="admin-field"><span>ID de GTM</span><input type="text" value={analytics.gtmId} maxLength={16} pattern="GTM-[A-Z0-9]{6,12}" required aria-describedby="analytics-id-help" onChange={event => setAnalytics(current => ({ ...current, gtmId: event.target.value.trim().toUpperCase() }))} /></label>
            <p id="analytics-id-help" className="text-gray-400 text-sm mt-2">Formato GTM- seguido de 6 a 12 letras mayúsculas o números.</p>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium rounded-xl transition-all duration-300 hover:shadow-lg hover:shadow-violet-500/25"
          >
            {saving ? "Guardando..." : "Guardar configuración"}
          </button>
        </form>
      </div>
    </ProtectedRoute>
  );
}
