import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { AppError } from '../utils/errors.js';

const uploadDir = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/m4a',
  'audio/aac',
]);

const ALLOWED_MEDIA_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.bin';
    const randomName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, randomName);
  },
});

export const uploadAudioMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max for voice bids
  },
  fileFilter: (_req, file, cb) => {
    const baseMime = file.mimetype.split(';')[0].trim().toLowerCase();
    if (!ALLOWED_AUDIO_MIMES.has(baseMime)) {
      cb(new AppError(`Unsupported audio format: ${file.mimetype}. Allowed: webm, ogg, wav, mp3, mp4.`, 400, 'INVALID_AUDIO_FILE'));
      return;
    }
    cb(null, true);
  },
});

export const uploadMediaMiddleware = multer({
  storage: diskStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max for portfolio/proof images & PDFs
  },
  fileFilter: (_req, file, cb) => {
    const baseMime = file.mimetype.split(';')[0].trim().toLowerCase();
    if (!ALLOWED_MEDIA_MIMES.has(baseMime)) {
      cb(new AppError(`Unsupported file type: ${file.mimetype}. Allowed: JPEG, PNG, WEBP, PDF.`, 400, 'INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

export function saveAudioBufferToDisk(buffer: Buffer, mimeType: string): { fileName: string; relativeUrl: string } {
  const cleanMime = mimeType.split(';')[0].trim().toLowerCase();
  const extMap: Record<string, string> = {
    'audio/webm': '.webm',
    'audio/ogg': '.ogg',
    'audio/wav': '.wav',
    'audio/x-wav': '.wav',
    'audio/mpeg': '.mp3',
    'audio/mp3': '.mp3',
    'audio/mp4': '.m4a',
    'audio/m4a': '.m4a',
    'audio/aac': '.aac',
  };
  const ext = extMap[cleanMime] || '.webm';
  const fileName = `voice-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(uploadDir, fileName);
  fs.writeFileSync(fullPath, buffer);
  return { fileName, relativeUrl: `/uploads/${fileName}` };
}
