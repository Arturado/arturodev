import { Buffer } from 'node:buffer';
import { IMAGE_TYPES, MAX_UPLOAD_BYTES, MAX_MULTIPART_BYTES, matchesImageType } from './upload-policy.mjs';

class UploadInputError extends Error {
  /** @param {string} message @param {number} status */
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** @param {Request} request @param {typeof fetch} fetchImpl */
export async function requireAdmin(request, fetchImpl) {
  const authorization = request.headers.get('authorization');
  if (!authorization || !/^Bearer [^\s]+$/i.test(authorization) || authorization.length > 4096) {
    throw new UploadInputError('Sesión administrativa requerida', 401);
  }
  const api = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api';
  let response;
  try {
    const endpoint = new URL(`${api.replace(/\/+$/, '')}/auth/verify`);
    if (!['https:', 'http:'].includes(endpoint.protocol) || endpoint.username || endpoint.password) {
      throw new Error('Invalid API origin');
    }
    response = await fetchImpl(endpoint, {
      method: 'GET',
      headers: { Authorization: authorization },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    throw new UploadInputError('Servicio de autenticación no disponible', 503);
  }
  if (response.status === 401 || response.status === 403) {
    throw new UploadInputError('Sesión administrativa inválida', 401);
  }
  if (response.status !== 204) {
    throw new UploadInputError('Servicio de autenticación no disponible', 503);
  }
}

/** Validate the actual streamed length, independently of Content-Length. @param {Request} request */
export async function readMultipart(request) {
  const contentType = request.headers.get('content-type') ?? '';
  if (!/^multipart\/form-data\s*;/i.test(contentType) || !request.body) {
    throw new UploadInputError('Se requiere un archivo multipart', 400);
  }
  const contentLength = request.headers.get('content-length');
  if (contentLength !== null && (!/^\d+$/.test(contentLength) || Number(contentLength) > MAX_MULTIPART_BYTES)) {
    throw new UploadInputError('El tamaño de la solicitud excede el límite', 413);
  }
  const reader = request.body.getReader();
  /** @type {Uint8Array[]} */
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_MULTIPART_BYTES) {
        await reader.cancel().catch(() => {});
        throw new UploadInputError('El tamaño de la solicitud excede el límite', 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return await new Response(bytes, { headers: { 'Content-Type': contentType } }).formData();
  } catch {
    throw new UploadInputError('Formulario multipart inválido', 400);
  }
}

/**
 * The upload callback is invoked only after JWT verification and file checks.
 * @param {Request} request
 * @param {(dataUri: string) => Promise<string>} upload
 * @param {typeof fetch} [fetchImpl]
 */
export async function handleImageUpload(request, upload, fetchImpl = fetch) {
  try {
    await requireAdmin(request, fetchImpl);
    const form = await readMultipart(request);
    const files = form.getAll('file');
    if (files.length !== 1 || !(files[0] instanceof File) || [...form.keys()].some((key) => key !== 'file')) {
      throw new UploadInputError('Se requiere exactamente un archivo', 400);
    }
    const file = files[0];
    if (file.size > MAX_UPLOAD_BYTES) throw new UploadInputError('La imagen excede 4 MiB', 413);
    if (file.size === 0) throw new UploadInputError('La imagen está vacía', 400);
    if (!IMAGE_TYPES.includes(file.type)) throw new UploadInputError('Tipo de imagen no permitido', 415);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!matchesImageType(bytes, file.type)) {
      throw new UploadInputError('El contenido no coincide con el tipo de imagen', 415);
    }
    const url = await upload(`data:${file.type};base64,${Buffer.from(bytes).toString('base64')}`);
    if (typeof url !== 'string' || !url) throw new Error('Missing upload URL');
    return Response.json({ url });
  } catch (error) {
    if (error instanceof UploadInputError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: 'Upload failed' }, { status: 500 });
  }
}
