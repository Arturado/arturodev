import { IMAGE_TYPES, MAX_UPLOAD_BYTES } from './upload-policy.mjs';

export async function uploadAdminImage(file: File): Promise<string> {
  const token = localStorage.getItem('admin_token');
  if (!token) throw new Error('Sesión administrativa requerida');
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('Tipo de imagen no permitido');
  if (!file.size || file.size > MAX_UPLOAD_BYTES) throw new Error('La imagen debe pesar entre 1 byte y 4 MiB');

  const formData = new FormData();
  formData.append('file', file);
  const response = await fetch('/api/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const data: { url?: string; error?: string } = await response.json().catch(() => ({}));
  if (!response.ok || typeof data.url !== 'string') {
    throw new Error(typeof data.error === 'string' ? data.error : 'Error al subir la imagen');
  }
  return data.url;
}
