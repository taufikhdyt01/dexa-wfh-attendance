import { env } from '@app/common';
import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { diskStorage } from 'multer';
import type { AuthedRequest } from './security';

export const UPLOAD_DIR = resolve(env('UPLOAD_DIR', 'uploads'));
mkdirSync(UPLOAD_DIR, { recursive: true });

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/** `<employeeId>-<uuid>.<ext>`: the owner prefix lets the photo endpoint check access without a lookup. */
export const PHOTO_NAME = /^(\d+)-[0-9a-f-]{36}\.(jpg|png|webp)$/;

export const photoUpload: MulterOptions = {
  storage: diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) =>
      cb(
        null,
        `${(req as AuthedRequest).user!.sub}-${randomUUID()}${EXTENSIONS[file.mimetype]}`,
      ),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    file.mimetype in EXTENSIONS
      ? cb(null, true)
      : cb(
          new BadRequestException('photo must be a JPG, PNG or WEBP image'),
          false,
        ),
};
