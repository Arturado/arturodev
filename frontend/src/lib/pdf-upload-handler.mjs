import { Buffer } from 'node:buffer';
import { requireAdmin, readMultipart } from './upload-handler.mjs';

const MAX_PDF_BYTES = 4 * 1024 * 1024;

export async function handlePdfUpload(req, upload, fetchImpl = fetch) {
  try {
    await requireAdmin(req, fetchImpl);
    const form = await readMultipart(req);
    const locale = form.get('locale');
    const files = form.getAll('file');
    const file = files[0];
    if ((locale !== 'es' && locale !== 'en') || files.length !== 1 || !(file instanceof File) ||
      [...form.keys()].some(key => key !== 'locale' && key !== 'file') ||
      file.type !== 'application/pdf' || file.size < 8 || file.size > MAX_PDF_BYTES) {
      return Response.json({ error: 'PDF inválido o demasiado grande (máximo 4 MiB)' }, { status: 400 });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const startsPdf = [37, 80, 68, 70, 45].every((part, i) => bytes[i] === part);
    const tail = new TextDecoder().decode(bytes.slice(-2048));
    if (!startsPdf || !tail.includes('%%EOF')) return Response.json({ error: 'Contenido PDF inválido' }, { status: 415 });
    const url = await upload(`data:application/pdf;base64,${Buffer.from(bytes).toString('base64')}`, locale);
    if (typeof url !== 'string' || !(/^https:\/\/res\.cloudinary\.com\/.+\/raw\/upload\/.+\.pdf$/.test(url) || /^\/api\/local-cv\/[a-z0-9-]+\.pdf$/.test(url))) throw new Error('Invalid PDF URL');
    return Response.json({ url });
  } catch (error) {
    const status = error && typeof error.status === 'number' ? error.status : 500;
    return Response.json({ error: status === 401 ? 'Sesión administrativa requerida' : 'No se pudo cargar el PDF' }, { status });
  }
}
