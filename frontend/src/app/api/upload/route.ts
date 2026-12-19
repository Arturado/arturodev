import { v2 as cloudinary } from 'cloudinary';
import { handleImageUpload } from '@/lib/upload-handler.mjs';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export function POST(req: Request) {
  return handleImageUpload(req, async (dataUri) => {
    cloudinary.config({
      cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: 'arturodev/projects',
      transformation: [{ width: 1200, height: 630, crop: 'fill' }],
    });
    return result.secure_url;
  });
}
