const prisma = require('../config/db');
const { verifyAccessToken, fingerprintToken } = require('../utils/token');

async function authStreamGuard(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const headerToken = authHeader.replace('Bearer ', '').trim();
    const queryToken = String(req.query?.token || '').trim();
    const token = headerToken || queryToken;

    if (!token) {
      return res.status(401).json({ message: 'Thiếu thông tin xác thực' });
    }

    const payload = verifyAccessToken(token);
    const fingerprint = fingerprintToken(token);

    const session = await prisma.sessionLog.findFirst({
      where: {
        session_id: payload.jti,
        token_fingerprint: fingerprint
      }
    });

    if (!session || session.status !== 'active') {
      return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ' });
    }

    if (session.expires_at < new Date()) {
      await prisma.sessionLog.update({
        where: { session_id: session.session_id },
        data: { status: 'expired' }
      });
      return res.status(401).json({ message: 'Phiên đã hết hạn' });
    }

    const user = await prisma.user.findUnique({ where: { user_id: payload.sub } });
    if (!user || user.status !== 'active') {
      return res.status(401).json({ message: 'Tài khoản không hoạt động' });
    }

    req.user = {
      user_id: user.user_id,
      full_name: user.full_name,
      role: user.role,
      unit: user.unit,
      permissions: user.permissions || [],
      session_id: session.session_id
    };

    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token không hợp lệ' });
    }
    return next(error);
  }
}

module.exports = authStreamGuard;
