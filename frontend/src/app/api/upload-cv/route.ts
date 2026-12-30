import { v2 as cloudinary } from 'cloudinary';
import { handlePdfUpload } from '@/lib/pdf-upload-handler.mjs';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export function POST(req: Request) {
  return handlePdfUpload(req, async (dataUri: string, locale: 'es' | 'en') => {
    const localDir = process.env.R01_LOCAL_PDF_DIR;
    if (process.env.NODE_ENV === 'development' && localDir && process.env.API_URL === 'http://127.0.0.1:4000/api') {
      const id = `${locale}-${randomUUID()}`;
      await mkdir(localDir, { recursive: true });
      await writeFile(join(localDir, `${id}.pdf`), Buffer.from(dataUri.split(',')[1], 'base64'), { flag: 'wx', mode: 0o600 });
      return `/api/local-cv/${id}.pdf`;
    }
    cloudinary.config({
      cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const result = await cloudinary.uploader.upload(dataUri, {
      resource_type: 'raw', folder: `${process.env.CLOUDINARY_FOLDER || 'portfolio'}/cv`, public_id: `cv-${locale}-${Date.now()}.pdf`, overwrite: false,
    });
    return result.secure_url;
  });
}
