import express from 'express';
import { cancelTransfer, checkTransfer, getUserTransactions, transferMoney } from '../controllers/transactionController.js';
import { isLoggedIn } from '../middlewares/isLoggedIn.js';
import { payLimit } from '../middlewares/limits.js';
import { schemas, validate, validId } from '../middlewares/validate.js';

const transactionRouter = express.Router();

transactionRouter.param('id', validId);
transactionRouter.use(isLoggedIn);
transactionRouter.get('/get/all', getUserTransactions);
transactionRouter.post('/check', validate(schemas.check), checkTransfer);
transactionRouter.post('/create', payLimit, validate(schemas.pay), transferMoney);
transactionRouter.post('/:id/cancel', cancelTransfer);

export default transactionRouter;
