import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import CaptchaField from './CaptchaField.jsx';
import OtpPad from './OtpPad.jsx';
import { api } from '../services/api.js';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT } from '../utils/systemSettings.js';
import DangnhapBg from '../Images/Dangnhap.jpg';
import YeutoImg from '../Images/2yeuto.jpg';
import Logo from '../Images/Logo.png';
import { Eye, EyeOff } from 'lucide-react';
import './LoginModal.css';

const LOGIN_TRANSLATIONS = {
  'Không thể tải captcha.': 'Unable to load captcha.',
  'Đăng ký thành công, vui lòng đăng nhập.': 'Registration successful, please sign in.',
  'Captcha chưa sẵn sàng, vui lòng tải lại.': 'Captcha is not ready, please reload.',
  'Vui lòng nhập mã captcha.': 'Please enter captcha code.',
  'Nhập mã OTP 6 chữ số được gửi qua kênh bảo mật.': 'Enter the 6-digit OTP sent via secure channel.',
  'Không thể thực hiện yêu cầu': 'Unable to process request',
  'ĐĂNG NHẬP HỆ THỐNG': 'SYSTEM SIGN IN',
  'ĐĂNG KÝ TÀI KHOẢN': 'REGISTER ACCOUNT',
  'Truy cập hệ thống quản lý quân đội': 'Access military management system',
  'Tạo tài khoản để truy cập hệ thống nội bộ': 'Create an account to access internal system',
  'Đăng nhập': 'Sign in',
  'Đăng ký': 'Sign up',
  'Họ tên': 'Full name',
  'VD: Trần Khải Minh': 'Ex: Tran Khai Minh',
  'Tài khoản (Số hiệu hoặc email)': 'Account (Service ID or email)',
  'Email quân đội': 'Military email',
  'VD: QN-100001 hoặc ten@donvi.mil': 'Ex: QN-100001 or user@unit.mil',
  'Mật khẩu': 'Password',
  'Nhập lại mật khẩu': 'Confirm password',
  'Mật khẩu nhập lại không khớp.': 'Passwords do not match.',
  'Hiện mật khẩu': 'Show password',
  'Ẩn mật khẩu': 'Hide password',
  'Xác thực 2 lớp': 'Two-factor authentication',
  'Nhập mã OTP 6 chữ số đã gửi tới email đã đăng ký.': 'Enter the 6-digit OTP sent to your registered email.',
  'Phiên:': 'Session:',
  'Gửi lại mã OTP': 'Resend OTP code',
  'Đã gửi lại mã OTP mới qua email.': 'A new OTP has been sent to your email.',
  'Thiết lập lại': 'Reset',
  'Đang xử lý...': 'Processing...',
  'Xác nhận OTP': 'Verify OTP',
  'Tạo tài khoản': 'Create account',
  'Chưa có tài khoản? Đăng ký ngay': 'No account yet? Sign up now',
  'Đã có tài khoản? Đăng nhập': 'Already have an account? Sign in'
};

export default function LoginModal({ onClose }) {
  const navigate = useNavigate();
  const { login, register, verifyOtp, resendOtp, pendingSession, cancelPendingLogin, user } = useAuth();
  const [authMode, setAuthMode] = useState('login');
  const [flow, setFlow] = useState('credentials');
  const [formState, setFormState] = useState({ full_name: '', email: '', password: '', confirm_password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState(null);
  const [captchaValue, setCaptchaValue] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());

  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const t = (value) => (isEnglish ? (LOGIN_TRANSLATIONS[value] || value) : value);

  useEffect(() => {
    const syncSettings = (event) => {
      setSystemSettings(event?.detail || readSystemSettings());
    };
    const handleStorage = (event) => {
      if (!event.key || event.key === SETTINGS_STORAGE_KEY) {
        syncSettings();
      }
    };
    window.addEventListener(SYSTEM_SETTINGS_EVENT, syncSettings);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(SYSTEM_SETTINGS_EVENT, syncSettings);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const loadCaptcha = useCallback(async (identifier = 'public-login') => {
    setCaptchaLoading(true);
    try {
      const challenge = await api.auth.captcha(identifier);
      setCaptcha(challenge);
      setCaptchaValue('');
      setCaptchaError('');
    } catch (error) {
      setCaptchaError(error.message || 'Không thể tải captcha.');
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authMode === 'login' && flow === 'credentials') {
      loadCaptcha();
    }
  }, [authMode, flow, loadCaptcha]);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      if (flow === 'otp') {
        await verifyOtp(otpValue);
        onClose();
        // Chuyển hướng theo vai trò sau khi xác thực OTP
        // user sẽ được cập nhật lại sau verifyOtp và persistSession
        setTimeout(() => {
          if (user?.role === 'system_admin' || user?.role === 'commander') {
            navigate('/admin');
          } else {
            navigate('/app');
          }
        }, 0);
        return;
      }

      if (authMode === 'register') {
        if (formState.password !== formState.confirm_password) {
          setMessage(t('Mật khẩu nhập lại không khớp.'));
          setBusy(false);
          return;
        }
        await register(formState);
        setMessage(t('Đăng ký thành công, vui lòng đăng nhập.'));
        setAuthMode('login');
        setFormState((prev) => ({ ...prev, full_name: '', password: '', confirm_password: '' }));
      } else {
        if (!captcha?.challenge_id) {
          setCaptchaError(t('Captcha chưa sẵn sàng, vui lòng tải lại.'));
          await loadCaptcha();
          setBusy(false);
          return;
        }
        if (!captchaValue.trim()) {
          setCaptchaError(t('Vui lòng nhập mã captcha.'));
          setBusy(false);
          return;
        }
        setCaptchaError('');
        const loginResult = await login({
          identifier: formState.email,
          password: formState.password,
          captcha_id: captcha.challenge_id,
          captcha_answer: captchaValue.trim()
        });
        if (loginResult?.otpRequired) {
          setFlow('otp');
          setOtpValue('');
          setMessage(t('Nhập mã OTP 6 chữ số được gửi qua kênh bảo mật.'));
        } else {
          onClose();
          const roleAfterLogin = loginResult?.userRole || user?.role;
          setTimeout(() => {
            if (roleAfterLogin === 'system_admin' || roleAfterLogin === 'commander') {
              navigate('/admin');
            } else {
              navigate('/app');
            }
          }, 0);
        }
      }
    } catch (error) {
      setMessage(error.message || t('Không thể thực hiện yêu cầu'));
      if (authMode === 'login') await loadCaptcha();
    } finally {
      setBusy(false);
    }
  };

  const resetFlow = () => {
    setFlow('credentials');
    setOtpValue('');
    cancelPendingLogin();
    loadCaptcha();
    setMessage('');
  };

  const handleResendOtp = async () => {
    setBusy(true);
    setMessage('');
    try {
      await resendOtp();
      setOtpValue('');
      setMessage(t('Đã gửi lại mã OTP mới qua email.'));
    } catch (error) {
      setMessage(error.message || t('Không thể thực hiện yêu cầu'));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (mode) => {
    if (mode === authMode) return;
    setTransitioning(true);
    setTimeout(() => {
      setAuthMode(mode);
      setMessage('');
      setTransitioning(false);
    }, 300);
  };

  const bgImage = authMode === 'login' ? DangnhapBg : YeutoImg;

  return (
    <div className="lm-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`lm-modal ${transitioning ? 'lm-transitioning' : ''}`}>
        <div className="lm-modal__visual" aria-hidden>
          <img src={bgImage} alt="" className="lm-modal__visual-image" />
          <div className="lm-modal__visual-overlay" />
        </div>
        <div className="lm-modal__panel">
          <div className="lm-modal__glass">
          <button className="lm-close" onClick={onClose} type="button">&times;</button>

          <div className="lm-modal__header">
            <img src={Logo} alt="Quân đội Nhân dân Việt Nam" className="lm-modal__logo" />
            <h2>{authMode === 'login' ? t('ĐĂNG NHẬP HỆ THỐNG') : t('ĐĂNG KÝ TÀI KHOẢN')}</h2>
            <p>{authMode === 'login' ? t('Truy cập hệ thống quản lý quân đội') : t('Tạo tài khoản để truy cập hệ thống nội bộ')}</p>
          </div>

          <div className="lm-toggle">
            <button type="button" className={authMode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>
              {t('Đăng nhập')}
            </button>
            <button type="button" className={authMode === 'register' ? 'active' : ''} onClick={() => switchMode('register')}>
              {t('Đăng ký')}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="lm-form">
            {flow === 'credentials' && (
              <>
                {authMode === 'register' && (
                  <label>
                    <span>{t('Họ tên')}</span>
                    <input
                      type="text"
                      value={formState.full_name}
                      onChange={(e) => setFormState((prev) => ({ ...prev, full_name: e.target.value }))}
                      placeholder={t('VD: Trần Khải Minh')}
                      required
                    />
                  </label>
                )}
                <label>
                  <span>{authMode === 'login' ? t('Tài khoản (Số hiệu hoặc email)') : t('Email quân đội')}</span>
                  <input
                    type={authMode === 'login' ? 'text' : 'email'}
                    value={formState.email}
                    onChange={(e) => setFormState((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder={authMode === 'login' ? t('VD: QN-100001 hoặc ten@donvi.mil') : 'ten@donvi.mil'}
                    required
                  />
                </label>
                <label>
                  <span>{t('Mật khẩu')}</span>
                  <div className="lm-password-field">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formState.password}
                      onChange={(e) => setFormState((prev) => ({ ...prev, password: e.target.value }))}
                      placeholder="••••••"
                      required
                    />
                    <button
                      type="button"
                      className="lm-password-toggle"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? t('Ẩn mật khẩu') : t('Hiện mật khẩu')}
                      title={showPassword ? t('Ẩn mật khẩu') : t('Hiện mật khẩu')}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </label>
                {authMode === 'register' && (
                  <label>
                    <span>{t('Nhập lại mật khẩu')}</span>
                    <div className="lm-password-field">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={formState.confirm_password}
                        onChange={(e) => setFormState((prev) => ({ ...prev, confirm_password: e.target.value }))}
                        placeholder="••••••"
                        required
                      />
                      <button
                        type="button"
                        className="lm-password-toggle"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={showConfirmPassword ? t('Ẩn mật khẩu') : t('Hiện mật khẩu')}
                        title={showConfirmPassword ? t('Ẩn mật khẩu') : t('Hiện mật khẩu')}
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </label>
                )}
                {authMode === 'login' && (
                  <CaptchaField
                    value={captchaValue}
                    onChange={setCaptchaValue}
                    onRefresh={() => loadCaptcha(formState.email || 'public-login')}
                    challenge={captcha}
                    error={captchaError}
                    loading={captchaLoading}
                    disabled={busy}
                  />
                )}
              </>
            )}

            {flow === 'otp' && (
              <div className="lm-otp-step">
                <p className="lm-otp-label">{t('Xác thực 2 lớp')}</p>
                <p className="lm-otp-desc">{t('Nhập mã OTP 6 chữ số đã gửi tới email đã đăng ký.')}</p>
                <OtpPad value={otpValue} onChange={setOtpValue} />
                {pendingSession && (
                  <>
                    <p className="lm-otp-hint">{t('Phiên:')} {pendingSession.userHint?.email || pendingSession.email}</p>
                  </>
                )}
                <button type="button" className="lm-btn lm-btn--ghost" onClick={handleResendOtp} disabled={busy}>{t('Gửi lại mã OTP')}</button>
                <button type="button" className="lm-btn lm-btn--ghost" onClick={resetFlow}>{t('Thiết lập lại')}</button>
              </div>
            )}

            {message && <p className="lm-message">{message}</p>}

            <button type="submit" className="lm-btn lm-btn--primary" disabled={busy}>
              {busy
                ? t('Đang xử lý...')
                : flow === 'otp'
                  ? t('Xác nhận OTP')
                  : authMode === 'login'
                    ? t('Đăng nhập')
                    : t('Tạo tài khoản')}
            </button>
          </form>

          <button
            type="button"
            className="lm-switch-link"
            onClick={() => switchMode(authMode === 'login' ? 'register' : 'login')}
          >
            {authMode === 'login' ? t('Chưa có tài khoản? Đăng ký ngay') : t('Đã có tài khoản? Đăng nhập')}
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
