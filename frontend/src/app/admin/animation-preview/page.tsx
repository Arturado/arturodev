"use client";

import { useEffect, useRef } from 'react';
import { animate, createScope } from 'animejs';
import ProtectedRoute from '@/components/admin/ProtectedRoute';

function Probe() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scope = createScope({ root, mediaQueries: { reduceMotion: '(prefers-reduced-motion: reduce)' } }).add(self => {
      if (self?.matches.reduceMotion) return;
      animate('.probe-title', { opacity: [0, 1], translateY: [14, 0], duration: 550, ease: 'out(3)' });
    });
    return () => scope.revert();
  }, []);
  return <div ref={root} className="admin-card admin-motion-probe"><p className="admin-eyebrow">Prueba aislada · Anime.js 4</p><h1 className="probe-title">Ideas claras. Experiencias cuidadas.</h1><p>Esta animación solo aparece en esta ruta protegida y respeta la preferencia de movimiento reducido.</p></div>;
}

export default function AnimationPreview() { return <ProtectedRoute><div className="admin-page"><Probe /></div></ProtectedRoute>; }
