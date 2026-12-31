import multer from 'multer';
import { AppError } from '../utils/appError.js';

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, done) =>
        /^image\/(png|jpeg|webp)$/.test(file.mimetype)
            ? done(null, true)
            : done(new AppError(400, 'Choose a PNG, JPG or WebP picture')),
});

export const singleUpload = upload.single('photo');
