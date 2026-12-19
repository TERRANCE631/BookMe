
import express from 'express';
import {
    getMe,
    loginUser,
    registerUser,
    requestRegistrationOTP,
    updateProfile,
    verifyRegistrationOTP
} from '../controllers/authController.js';

import auth from '../middleware/auth.js';

const router = express.Router();

// Registration routes
router.post('/register', registerUser);
router.post('/register/request-otp', requestRegistrationOTP);
router.post('/register/verify-otp', verifyRegistrationOTP);

// Authentication routes
router.post('/login', loginUser);
router.post('/me', auth, getMe);

// Profile routes
router.post('/profile', auth, updateProfile);

export default router;
