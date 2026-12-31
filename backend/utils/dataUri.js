// Cloudinary accepts an upload written out as text.
const getUri = (file) => `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;

export default getUri;
