import multer from 'multer';
import ApiError from '../utils/ApiError.js';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype?.toLowerCase())) {
    return cb(
      new ApiError(400, 'Invalid image format. Only JPEG, PNG, and WebP images are supported.'),
      false
    );
  }
  return cb(null, true);
}

export const uploadSingleImage = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
  fileFilter,
}).single('image');

/**
 * Verifies actual magic bytes of an uploaded image buffer so spoofed extensions/MIME types are rejected.
 */
export function validateImageMagicBytes(buffer, declaredMime = '') {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return { valid: false, reason: 'Uploaded file is empty or corrupted.' };
  }

  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isJpeg && !isPng && !isWebp) {
    return {
      valid: false,
      reason: 'File contents do not match a valid JPEG, PNG, or WebP image.',
    };
  }

  const normalizedMime = isJpeg ? 'image/jpeg' : isPng ? 'image/png' : 'image/webp';
  return { valid: true, mimeType: normalizedMime || declaredMime };
}
