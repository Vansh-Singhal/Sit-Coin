import express from 'express';
import {
    addMoney, findPerson, getMe, getNotifications, getPeople, getQR, getSession, logoutUser, readNotifications,
    updatePhoto, updateProfile, userLogin, userRegister,
} from '../controllers/userController.js';
import { isLoggedIn } from '../middlewares/isLoggedIn.js';
import { lookupLimit, signInLimit } from '../middlewares/limits.js';
import { singleUpload } from '../middlewares/multer.js';
import { schemas, validate } from '../middlewares/validate.js';

const userRouter = express.Router();

userRouter.get('/session', getSession);
userRouter.post('/register', signInLimit, validate(schemas.register), userRegister);
userRouter.post('/login', signInLimit, validate(schemas.login), userLogin);
userRouter.post('/logout', logoutUser);

userRouter.use(isLoggedIn);
userRouter.get('/me', getMe);
userRouter.patch('/me', validate(schemas.profile), updateProfile);
userRouter.post('/photo', singleUpload, updatePhoto);
userRouter.post('/topup', addMoney);
userRouter.get('/qr', validate(schemas.qr, 'query'), getQR);
userRouter.get('/find', lookupLimit, validate(schemas.find, 'query'), findPerson);
userRouter.get('/people', getPeople);
userRouter.get('/notifications', getNotifications);
userRouter.post('/notifications/read', readNotifications);

export default userRouter;
