const authService = require('../services/authService');

async function requestCaptcha(req, res, next) {
  try {
    const identifier = req.body.identifier || req.ip || 'public';
    const challenge = await authService.requestCaptcha(identifier);
    res.json(challenge);
  } catch (error) {
    next(error);
  }
}

async function register(req, res, next) {
  try {
    const payload = await authService.registerUser(req.body, req.user);
    res.status(201).json(payload);
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.loginUser(req.body, req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function verifyOtp(req, res, next) {
  try {
    const { challenge_id: challengeId, otp_code: otpCode } = req.body;
    const result = await authService.verifyOtp(challengeId, otpCode, req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function resendOtp(req, res, next) {
  try {
    const { challenge_id: challengeId } = req.body || {};
    const result = await authService.resendOtp(challengeId, req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function refreshToken(req, res, next) {
  try {
    const { refresh_token: refreshTokenValue } = req.body;
    const result = await authService.refreshSession(refreshTokenValue, req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function logout(req, res, next) {
  try {
    await authService.logoutUser(req.user.session_id, req.user);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

async function profile(req, res, next) {
  try {
    const user = await authService.getProfile(req.user.user_id);
    res.json(user);
  } catch (error) {
    next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const user = await authService.updateProfile(req.user.user_id, req.body || {});
    res.json(user);
  } catch (error) {
    next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    const result = await authService.changePassword(req.user.user_id, req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function myActivities(req, res, next) {
  try {
    const activities = await authService.listMyActivities(req.user.user_id, req.query.limit);
    res.json(activities);
  } catch (error) {
    next(error);
  }
}

async function getMySecuritySettings(req, res, next) {
  try {
    const settings = await authService.getMySecuritySettings(req.user.user_id);
    res.json(settings);
  } catch (error) {
    next(error);
  }
}

async function updateMySecuritySettings(req, res, next) {
  try {
    const settings = await authService.updateMySecuritySettings(req.user.user_id, req.body || {});
    res.json(settings);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  requestCaptcha,
  register,
  login,
  verifyOtp,
  resendOtp,
  refreshToken,
  logout,
  profile,
  updateProfile,
  changePassword,
  myActivities,
  getMySecuritySettings,
  updateMySecuritySettings
};
