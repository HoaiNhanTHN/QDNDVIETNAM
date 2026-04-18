import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { defaultSystemSettings, readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT } from '../utils/systemSettings.js';
import realtime from '../services/realtime.js';

const noopAsync = async () => ({});
const noop = () => {};

const fallbackAuthContext = {
  user: null,
  token: null,
  loading: false,
  error: null,
  pendingSession: null,
  refreshToken: null,
  login: noopAsync,
  verifyOtp: noopAsync,
  resendOtp: noopAsync,
  cancelPendingLogin: noop,
  logout: noop,
  register: noopAsync,
  updateUser: noop
};

const AuthContext = createContext(fallbackAuthContext);
const ACCESS_TOKEN_KEY = 'sessionToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

function readStoredValue(key) {
  const tabValue = sessionStorage.getItem(key);
  if (tabValue) return tabValue;
  // Fallback for old versions that stored auth in localStorage.
  const legacyValue = localStorage.getItem(key);
  if (legacyValue) {
    sessionStorage.setItem(key, legacyValue);
    localStorage.removeItem(key);
    return legacyValue;
  }
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => readStoredValue(ACCESS_TOKEN_KEY));
  const [refreshTokenValue, setRefreshTokenValue] = useState(() => readStoredValue(REFRESH_TOKEN_KEY));
  const [pendingSession, setPendingSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.setAuthToken(token);
  }, [token]);

  const persistSession = (session) => {
    const accessToken = session?.access_token || session?.token;
    if (!accessToken) {
      throw new Error('Không nhận được access token.');
    }
    setToken(accessToken);
    sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    api.setAuthToken(accessToken);
    try { realtime.connect(); } catch (e) { /* ignore */ }

    if (session.refresh_token) {
      setRefreshTokenValue(session.refresh_token);
      sessionStorage.setItem(REFRESH_TOKEN_KEY, session.refresh_token);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
    if (session.user) {
      setUser(session.user);
    }
    setPendingSession(null);
  };

  const clearStoredTokens = () => {
    setToken(null);
    setRefreshTokenValue(null);
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    api.setAuthToken(null);
    try { realtime.disconnect(); } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    let ignore = false;
    async function fetchProfile() {
      if (!token) {
        if (!refreshTokenValue) {
          setLoading(false);
        }
        return;
      }
      try {
        setLoading(true);
        const profile = await api.auth.me(token);
        if (!ignore) {
          setUser(profile);
        }
      } catch (err) {
        console.error('Auth profile error:', err);
        // Clear tokens on any auth-related error to prevent stale sessions
        if (!ignore) {
          clearStoredTokens();
          setUser(null);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    fetchProfile();
    return () => {
      ignore = true;
    };
  }, [token, refreshTokenValue]);

  useEffect(() => {
    if (!token) return undefined;

    const readSessionTimeoutMinutes = () => {
      const settings = readSystemSettings();
      const raw = settings?.security?.sessionTimeout;
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
      return Number(defaultSystemSettings.security.sessionTimeout || 30);
    };

    let timeoutMinutes = readSessionTimeoutMinutes();
    let timeoutRef = null;

    const forceLogout = () => {
      api.auth.logout().catch(() => {});
      setUser(null);
      setPendingSession(null);
      clearStoredTokens();
      setError('Phiên đăng nhập đã hết hạn do không hoạt động. Vui lòng đăng nhập lại.');
    };

    const restartIdleTimer = () => {
      if (timeoutRef) {
        window.clearTimeout(timeoutRef);
      }
      timeoutRef = window.setTimeout(forceLogout, timeoutMinutes * 60 * 1000);
    };

    const syncTimeoutFromSettings = () => {
      timeoutMinutes = readSessionTimeoutMinutes();
      restartIdleTimer();
    };

    const activityEvents = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    activityEvents.forEach((eventName) => window.addEventListener(eventName, restartIdleTimer, { passive: true }));
    const handleStorage = (event) => {
      if (!event.key || event.key === SETTINGS_STORAGE_KEY) {
        syncTimeoutFromSettings();
      }
    };

    window.addEventListener(SYSTEM_SETTINGS_EVENT, syncTimeoutFromSettings);
    window.addEventListener('storage', handleStorage);

    restartIdleTimer();

    return () => {
      if (timeoutRef) {
        window.clearTimeout(timeoutRef);
      }
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, restartIdleTimer));
      window.removeEventListener(SYSTEM_SETTINGS_EVENT, syncTimeoutFromSettings);
      window.removeEventListener('storage', handleStorage);
    };
  }, [token]);

  useEffect(() => {
    let ignore = false;
    async function attemptRefresh() {
      if (token || !refreshTokenValue) {
        if (!token && !refreshTokenValue) {
          setLoading(false);
        }
        return;
      }
      try {
        setLoading(true);
        const session = await api.auth.refresh(refreshTokenValue);
        if (!ignore) {
          persistSession(session);
        }
      } catch (err) {
        console.error('Token refresh error:', err);
        // Clear tokens on any refresh error to prevent stale sessions
        if (!ignore) {
          clearStoredTokens();
          setUser(null);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    attemptRefresh();
    return () => {
      ignore = true;
    };
  }, [token, refreshTokenValue]);

  const login = async (credentials) => {
    setError(null);
    const response = await api.auth.login(credentials);
    if (!response?.mfa_required) {
      persistSession(response);
      setPendingSession(null);
      return { otpRequired: false, userRole: response?.user?.role || null };
    }
    const loginIdentifier = credentials.identifier || credentials.email || '';
    setPendingSession({
      issuedAt: Date.now(),
      challengeId: response.challenge_id,
      expiresAt: response.expires_at,
      userHint: response.user_hint,
      email: response?.user_hint?.email || loginIdentifier
    });
    return { otpRequired: true };
  };

  const verifyOtp = async (code) => {
    if (!pendingSession) {
      throw new Error('Không có phiên chờ xác thực.');
    }
    const sanitized = String(code).trim();
    if (sanitized.length !== 6 || Number.isNaN(Number(sanitized))) {
      const errorOtp = new Error('Mã OTP phải gồm 6 chữ số.');
      setError(errorOtp.message);
      throw errorOtp;
    }
    const session = await api.auth.verifyOtp({
      challenge_id: pendingSession.challengeId,
      otp_code: sanitized
    });
    persistSession(session);
    setError(null);
    return true;
  };

  const resendOtp = async () => {
    if (!pendingSession?.challengeId) {
      throw new Error('Không có phiên chờ xác thực để gửi lại OTP.');
    }

    const response = await api.auth.resendOtp({
      challenge_id: pendingSession.challengeId
    });

    setPendingSession((prev) => ({
      ...(prev || {}),
      issuedAt: Date.now(),
      challengeId: response?.challenge_id || prev?.challengeId,
      expiresAt: response?.expires_at || prev?.expiresAt,
      userHint: response?.user_hint || prev?.userHint
    }));

    return true;
  };

  const cancelPendingLogin = () => {
    setPendingSession(null);
  };

  const register = async (payload) => {
    setError(null);
    return api.auth.register(payload);
  };

  const logout = () => {
    api.auth.logout().catch(() => {});
    setUser(null);
    setPendingSession(null);
    clearStoredTokens();
    try { realtime.disconnect(); } catch (e) {}
  };

  const updateUser = (patch = {}) => {
    setUser((prev) => ({ ...(prev || {}), ...(patch || {}) }));
  };

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      error,
      pendingSession,
      refreshToken: refreshTokenValue,
      login,
      verifyOtp,
      resendOtp,
      cancelPendingLogin,
      logout,
      register,
      updateUser
    }),
    [user, token, loading, error, pendingSession, refreshTokenValue]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext) || fallbackAuthContext;
}
