import express from 'express';
import { cancelRequest, createRequests, declineRequest, getRequests } from '../controllers/requestController.js';
import { isLoggedIn } from '../middlewares/isLoggedIn.js';
import { payLimit } from '../middlewares/limits.js';
import { schemas, validate, validId } from '../middlewares/validate.js';

const requestRouter = express.Router();

requestRouter.param('id', validId);
requestRouter.use(isLoggedIn);
requestRouter.get('/get/all', getRequests);
requestRouter.post('/create', payLimit, validate(schemas.ask), createRequests);
requestRouter.post('/:id/decline', declineRequest);
requestRouter.post('/:id/cancel', cancelRequest);

export default requestRouter;
