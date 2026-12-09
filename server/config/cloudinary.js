import { v2 as cloudinary } from 'cloudinary';
import env from './env.js';

export function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary.cloudName &&
    env.cloudinary.apiKey &&
    env.cloudinary.apiSecret
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

/**
 * Uploads an image buffer transiently to Cloudinary for processing or product management,
 * and returns { url, publicId } or null if Cloudinary is not configured.
 */
export async function uploadImageBuffer(buffer, options = {}) {
  if (!isCloudinaryConfigured()) {
    return null;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder || 'smf-furnitures/products',
        resource_type: 'image',
        ...options,
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    stream.end(buffer);
  });
}

export async function deleteCloudinaryAsset(publicId) {
  if (!isCloudinaryConfigured() || !publicId) return false;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    return true;
  } catch {
    return false;
  }
}

export default cloudinary;
