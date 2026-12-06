const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs').promises;
const sharp = require('sharp');
const { ApiError, asyncHandler } = require('../utils/http');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 20_000_000;
const MAX_IMAGE_DIMENSION = 8192;
const MAX_ANIMATION_FRAMES = 50;
const STORAGE_ERROR_CODES = new Set(['EACCES', 'EBUSY', 'EIO', 'EMFILE', 'ENFILE', 'ENOENT', 'ENOSPC', 'EPERM', 'EROFS']);
const ALLOWED = {
  'image/jpeg': { extension: '.jpg', format: 'jpeg', encode: (image) => image.jpeg({ quality: 85 }) },
  'image/png': { extension: '.png', format: 'png', encode: (image) => image.png({ compressionLevel: 9 }) },
  'image/webp': { extension: '.webp', format: 'webp', encode: (image) => image.webp({ quality: 85 }) },
  'image/gif': { extension: '.gif', format: 'gif', encode: (image) => image.gif({ effort: 7 }) },
};

async function removeTemporaryFile(filePath) {
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function isStorageError(error) {
  return STORAGE_ERROR_CODES.has(error.code);
}

async function removeUploadPair(sourcePath, sanitizedPath) {
  await removeTemporaryFile(sourcePath);
  if (sanitizedPath) await removeTemporaryFile(sanitizedPath);
}

async function sanitizeImage(req, res, next) {
  if (!req.file) return next();

  const uploadedPath = req.file.path;
  const spec = ALLOWED[req.file.mimetype];
  const sanitizedPath = path.join(UPLOADS_DIR, crypto.randomBytes(16).toString('hex') + spec.extension);
  const sharpOptions = { animated: true, failOn: 'warning', limitInputPixels: MAX_IMAGE_PIXELS };

  let imageBuffer;
  let metadata;
  try {
    imageBuffer = await fs.readFile(uploadedPath);
    metadata = await sharp(imageBuffer, sharpOptions).metadata();
  } catch (error) {
    await removeUploadPair(uploadedPath, sanitizedPath);
    if (isStorageError(error)) throw error;
    throw new ApiError(400, 'The uploaded file is not a decodable image');
  }

  if (
    metadata.format !== spec.format ||
    !metadata.width ||
    !metadata.height ||
    metadata.width > MAX_IMAGE_DIMENSION ||
    metadata.height > MAX_IMAGE_DIMENSION ||
    (metadata.pages || 1) > MAX_ANIMATION_FRAMES
  ) {
    await removeUploadPair(uploadedPath, sanitizedPath);
    throw new ApiError(400, 'The image format or dimensions are not supported');
  }

  let output;
  try {
    const image = sharp(imageBuffer, sharpOptions).resize({
      width: 4096,
      height: 4096,
      fit: 'inside',
      withoutEnlargement: true,
    });
    output = await spec.encode(image).toFile(sanitizedPath);
  } catch (error) {
    await removeUploadPair(uploadedPath, sanitizedPath);
    if (isStorageError(error)) throw error;
    throw new ApiError(400, 'The image could not be decoded or re-encoded');
  }

  if (output.size > MAX_FILE_SIZE) {
    await removeUploadPair(uploadedPath, sanitizedPath);
    throw new ApiError(400, 'The processed image must be under 2 MB');
  }

  try {
    await removeTemporaryFile(uploadedPath);
  } catch (error) {
    await removeTemporaryFile(sanitizedPath);
    throw error;
  }

  req.file.filename = path.basename(sanitizedPath);
  req.file.path = sanitizedPath;
  req.file.destination = UPLOADS_DIR;
  req.file.size = output.size;
  next();
}

const uploader = multer({
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + ALLOWED[file.mimetype].extension),
  }),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) =>
    ALLOWED[file.mimetype] ? cb(null, true) : cb(new ApiError(400, 'Only JPG, PNG, WEBP or GIF images are allowed')),
});

module.exports = {
  single: (field) => [uploader.single(field), asyncHandler(sanitizeImage)],
};
