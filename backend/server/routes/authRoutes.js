import express from 'express';
import {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  changePassword,
  verifyOTP,
  resendOTP,
  reuploadDocument,
  uploadLogo,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = express.Router();

import upload from '../middleware/uploadMiddleware.js';

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

router.post('/register', authLimiter, upload.single('verificationDocument'), registerUser);
router.post('/login', authLimiter, loginUser);
router.post('/verify-otp', authLimiter, verifyOTP);
router.post('/resend-otp', authLimiter, resendOTP);
router.post('/reupload-document', protect, upload.single('verificationDocument'), reuploadDocument);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, changePassword);
router.post('/upload-logo', protect, upload.single('logo'), uploadLogo);

export default router;
