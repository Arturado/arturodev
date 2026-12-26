import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const localDir = process.env.R01_LOCAL_PDF_DIR;
  if (process.env.NODE_ENV !== 'development' || !localDir || process.env.API_URL !== 'http://127.0.0.1:4000/api' || !/^(es|en)-[0-9a-f-]{36}\.pdf$/.test(id)) {
    return new Response(null, { status: 404 });
  }
  try {
    const bytes = await readFile(join(localDir, id));
    return new Response(bytes, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${id}"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch { return new Response(null, { status: 404 }); }
}
