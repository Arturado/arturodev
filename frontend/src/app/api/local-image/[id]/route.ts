import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const localDir = process.env.R01_LOCAL_IMAGE_DIR;
  if (process.env.NODE_ENV !== 'development' || !localDir || process.env.API_URL !== 'http://127.0.0.1:4000/api' || !/^[0-9a-f-]{36}\.(png|jpg|webp|gif)$/.test(id)) {
    return new Response(null, { status: 404 });
  }
  try {
    const bytes = await readFile(join(localDir, id));
    const type = id.endsWith('.jpg') ? 'jpeg' : id.slice(id.lastIndexOf('.') + 1);
    return new Response(bytes, { headers: { 'Content-Type': `image/${type}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch { return new Response(null, { status: 404 }); }
}
