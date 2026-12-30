import { v2 as cloudinary } from 'cloudinary';
import { handleImageUpload } from '@/lib/upload-handler.mjs';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export function POST(req: Request) {
  return handleImageUpload(req, async (dataUri) => {
    const localDir = process.env.R01_LOCAL_IMAGE_DIR;
    if (process.env.NODE_ENV === 'development' && localDir && process.env.API_URL === 'http://127.0.0.1:4000/api') {
      const match = /^data:image\/(png|jpeg|webp|gif);base64,(.+)$/.exec(dataUri);
      if (!match) throw new Error('Invalid local image');
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const id = `${randomUUID()}.${ext}`;
      await mkdir(localDir, { recursive: true });
      await writeFile(join(localDir, id), Buffer.from(match[2], 'base64'), { flag: 'wx', mode: 0o600 });
      return `/api/local-image/${id}`;
    }
    cloudinary.config({
      cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: `${process.env.CLOUDINARY_FOLDER || 'portfolio'}/projects`,
      transformation: [{ width: 1200, height: 630, crop: 'fill' }],
    });
    return result.secure_url;
  });
}
