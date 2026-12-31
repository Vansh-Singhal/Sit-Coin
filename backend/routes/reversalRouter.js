import express from 'express';
import { previewReversal, replyToReversal, requestReversal, withdrawReversal } from '../controllers/reversalController.js';
import { isLoggedIn } from '../middlewares/isLoggedIn.js';
import { schemas, validate, validId } from '../middlewares/validate.js';

const reversalRouter = express.Router();

reversalRouter.param('id', validId);
reversalRouter.use(isLoggedIn);
reversalRouter.post('/create', validate(schemas.undo), requestReversal);
reversalRouter.get('/preview/:id', previewReversal);
reversalRouter.post('/:id/reply', validate(schemas.reply), replyToReversal);
reversalRouter.post('/:id/withdraw', withdrawReversal);

export default reversalRouter;
