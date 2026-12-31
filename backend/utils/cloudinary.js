import { v2 as cloudinary } from 'cloudinary';
import { AppError } from './appError.js';

export const uploadPhoto = async (fileUri, userId) => {
    const { CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
        throw new AppError(503, 'Photos are not set up on this server');
    }
    cloudinary.config({ cloud_name: CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET });
    const result = await cloudinary.uploader.upload(fileUri, {
        // The first places it in the payfikar folder of the media library, the second in its web address.
        asset_folder: 'payfikar',
        public_id: `payfikar/${userId}`,
        overwrite: true,
        invalidate: true,
        transformation: { width: 256, height: 256, crop: 'fill', gravity: 'face' },
    });
    return result.secure_url;
};
