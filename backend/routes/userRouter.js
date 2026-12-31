import express from 'express';
import {
    addPlayMoney, findPerson, getDemoPeople, getMe, getNotifications, getPeople, getQR, getSession, logoutUser, readNotifications,
    startDemo, switchDemoUser, updatePhoto, updateProfile, userLogin, userRegister,
} from '../controllers/userController.js';
import { inSandbox, isLoggedIn } from '../middlewares/isLoggedIn.js';
import { demoLimit, lookupLimit, signInLimit } from '../middlewares/limits.js';
import { singleUpload } from '../middlewares/multer.js';
import { schemas, validate } from '../middlewares/validate.js';

const userRouter = express.Router();

userRouter.get('/session', getSession);
userRouter.post('/register', signInLimit, validate(schemas.register), userRegister);
userRouter.post('/login', signInLimit, validate(schemas.login), userLogin);
userRouter.post('/logout', logoutUser);
userRouter.post('/demo', demoLimit, startDemo);
userRouter.get('/demo/people', inSandbox, getDemoPeople);
userRouter.post('/demo/switch', inSandbox, validate(schemas.switchUser), switchDemoUser);

userRouter.use(isLoggedIn);
userRouter.get('/me', getMe);
userRouter.patch('/me', validate(schemas.profile), updateProfile);
userRouter.post('/photo', singleUpload, updatePhoto);
userRouter.post('/topup', addPlayMoney);
userRouter.get('/qr', validate(schemas.qr, 'query'), getQR);
userRouter.get('/find', lookupLimit, validate(schemas.find, 'query'), findPerson);
userRouter.get('/people', getPeople);
userRouter.get('/notifications', getNotifications);
userRouter.post('/notifications/read', readNotifications);

export default userRouter;
