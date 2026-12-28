"use client";

import type { PalettePreset, TypographyPreset } from "@/data/appearance";

export default function AppearancePreview({ palette, typography }: { palette: PalettePreset; typography: TypographyPreset }) {
  return <div className="appearance-preview" data-palette={palette} data-typography={typography} aria-label="Vista previa de apariencia">
    <span className="appearance-preview-eyebrow">Vista previa · ES / EN</span>
    <h3>Ideas claras, tecnología útil.</h3>
    <p>Una presentación editorial para mostrar proyectos, experiencia y formas de colaborar con claridad.</p>
    <div className="appearance-preview-actions"><a href="#appearance-preview-card" onClick={event => event.preventDefault()}>Ver proyecto ↗</a><button type="button">Hablemos ↗</button></div>
    <article id="appearance-preview-card"><small>PROYECTO DESTACADO · 01</small><h4>Una solución con propósito</h4><p>Diseño, desarrollo y colaboración en una tarjeta de muestra.</p></article>
  </div>;
}
