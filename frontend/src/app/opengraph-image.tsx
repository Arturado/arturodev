import { ImageResponse } from 'next/og';
import { getConfig, publicIdentity, siteOrigin } from '@/data/config';

export const runtime = 'edge';
export const alt = 'Imagen del sitio';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const config = await getConfig();
  const identity = publicIdentity(config);
  const domain = siteOrigin(config);
  return new ImageResponse(
    (
      <div
        style={{
          background: '#0F0F0F',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'center',
          padding: '80px',
        }}
      >
        <div style={{ color: '#C17B5C', fontSize: 18, letterSpacing: '0.2em', marginBottom: 24, fontFamily: 'monospace' }}>
          {domain ? new URL(domain).hostname : ''}
        </div>
        <div style={{ color: '#EDEDED', fontSize: 72, fontWeight: 800, lineHeight: 1, marginBottom: 24 }}>
          {identity.name}
        </div>
        <div style={{ color: 'rgba(237,237,237,0.6)', fontSize: 32, fontWeight: 400 }}>
          {identity.title}
        </div>
      </div>
    ),
    { ...size }
  );
}
