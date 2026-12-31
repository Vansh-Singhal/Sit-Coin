import express from 'express';
import { blockUser, decideReversal, getAdmin, getAllReversals, getAllUsers, getSummary, loginAdmin } from '../controllers/adminController.js';
import { isAdmin } from '../middlewares/isLoggedIn.js';
import { signInLimit } from '../middlewares/limits.js';
import { schemas, validate, validId } from '../middlewares/validate.js';

const adminRouter = express.Router();

adminRouter.param('id', validId);
adminRouter.post('/login', signInLimit, validate(schemas.login), loginAdmin);

adminRouter.use(isAdmin);
adminRouter.get('/me', getAdmin);
adminRouter.get('/summary', getSummary);
adminRouter.get('/reversals', getAllReversals);
adminRouter.post('/reversals/:id/decide', validate(schemas.decide), decideReversal);
adminRouter.get('/users', getAllUsers);
adminRouter.post('/users/:id/block', validate(schemas.block), blockUser);

export default adminRouter;
