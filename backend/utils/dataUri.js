import path from 'path';
import DataUriParser from 'datauri/parser.js';

const getUri = (file) => new DataUriParser().format(path.extname(file.originalname) || '.png', file.buffer).content;

export default getUri;
