const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const authGuard = require('../middleware/authGuard');

const router = express.Router();

const authLimiter = rateLimit({
	windowMs: 5 * 60 * 1000,
	max: 60,
	standardHeaders: true,
	legacyHeaders: false,
	message: { message: 'Quá nhiều yêu cầu xác thực. Vui lòng thử lại sau.' }
});

const otpLimiter = rateLimit({
	windowMs: 5 * 60 * 1000,
	max: 20,
	standardHeaders: true,
	legacyHeaders: false,
	message: { message: 'Đã vượt quá số lần thử OTP cho phép.' }
});

router.post('/captcha', authLimiter, authController.requestCaptcha);
router.post('/register', authController.register);
router.post('/login', authLimiter, authController.login);
router.post('/verify-otp', otpLimiter, authController.verifyOtp);
router.post('/resend-otp', otpLimiter, authController.resendOtp);
router.post('/refresh', authLimiter, authController.refreshToken);

router.use(authGuard);
router.get('/me', authController.profile);
router.patch('/me', authController.updateProfile);
router.get('/me/activity', authController.myActivities);
router.get('/me/security-settings', authController.getMySecuritySettings);
router.patch('/me/security-settings', authController.updateMySecuritySettings);
router.post('/change-password', authController.changePassword);
router.post('/logout', authController.logout);

module.exports = router;
