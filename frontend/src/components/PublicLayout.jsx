import { useEffect, useState } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import LoginModal from './LoginModal.jsx';
import Logo from '../Images/Logo.png';
import QuocHuy from '../Images/QuocHuy.png';
import Conuoc from '../Images/Conuoc.mp4';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT } from '../utils/systemSettings.js';
import './PublicLayout.css';

const navItems = [
  { path: '/', label: 'TRANG CHỦ' },
  { path: '/tin-tuc-quan-su', label: 'TIN TỨC QUÂN SỰ' },
  { path: '/lich-su-truyen-thong', label: 'LỊCH SỬ & TRUYỀN THỐNG' },
  { path: '/trang-bi-khi-tai', label: 'TRANG BỊ & KHÍ TÀI' },
  { path: '/doi-song-chien-si', label: 'ĐỜI SỐNG CHIẾN SĨ' },
  { path: '/luc-luong', label: 'LỰC LƯỢNG' },
  { path: '/tuyen-sinh', label: 'TUYỂN SINH QUÂN SỰ' },
  { path: '/lien-he', label: 'LIÊN HỆ' },
];

const PUBLIC_TRANSLATIONS = {
  'TRANG CHỦ': 'HOME',
  'TIN TỨC QUÂN SỰ': 'MILITARY NEWS',
  'LỊCH SỬ & TRUYỀN THỐNG': 'HISTORY & TRADITION',
  'TRANG BỊ & KHÍ TÀI': 'EQUIPMENT',
  'ĐỜI SỐNG CHIẾN SĨ': 'SOLDIER LIFE',
  'LỰC LƯỢNG': 'FORCES',
  'TUYỂN SINH QUÂN SỰ': 'RECRUITMENT',
  'LIÊN HỆ': 'CONTACT',
  'QUÂN ĐỘI NHÂN DÂN': 'PEOPLE\'S ARMY',
  'VIỆT NAM': 'VIETNAM',
  'Vào hệ thống': 'Enter system',
  'Tìm kiếm...': 'Search...',
  'BỘ QUỐC PHÒNG': 'MINISTRY OF DEFENSE',
  'CỔNG THÔNG TIN ĐIỆN TỬ': 'OFFICIAL WEB PORTAL',
  'Đường link': 'Home link',
  'Tin tức quân sự': 'Military news',
  'Lực lượng': 'Forces',
  'Lịch sử': 'History',
  'Thông tin bảo mật thuộc quyền quản lý của Bộ Quốc phòng': 'Protected information managed by the Ministry of Defense',
  'Copyright © 2026 Cổng Thông tin Điện tử Bộ Quốc phòng Việt Nam': 'Copyright © 2026 Ministry of Defense Web Portal',
  'Cổng thông tin Điện tử Bộ Quốc phòng Việt Nam': 'Ministry of Defense Web Portal',
  'Đường dây nóng: 0924 353 383': 'Hotline: 0924 353 383',
  'Đăng nhập / Đăng ký': 'Sign in / Register',
  'Sitemap': 'Sitemap'
};

const SEARCH_ROUTE_HINTS = [
  { path: '/', keys: ['trang chu', 'home', 'chu'] },
  { path: '/tin-tuc-quan-su', keys: ['tin tuc', 'quan su', 'news'] },
  { path: '/lich-su-truyen-thong', keys: ['lich su', 'truyen thong', 'history'] },
  { path: '/trang-bi-khi-tai', keys: ['trang bi', 'khi tai', 'equipment'] },
  { path: '/doi-song-chien-si', keys: ['doi song', 'chien si', 'soldier life'] },
  { path: '/luc-luong', keys: ['luc luong', 'forces'] },
  { path: '/tuyen-sinh', keys: ['tuyen sinh', 'recruitment'] },
  { path: '/lien-he', keys: ['lien he', 'contact'] }
];

const SEARCH_SUGGESTIONS = [
  { path: '/', label: 'Trang chủ', keys: ['trang chu', 'home', 'chu'] },
  { path: '/tin-tuc-quan-su', label: 'Tin tức quân sự', keys: ['tin tuc', 'quan su', 'news'] },
  { path: '/lich-su-truyen-thong', label: 'Lịch sử & Truyền thống', keys: ['lich su', 'truyen thong', 'history'] },
  { path: '/trang-bi-khi-tai', label: 'Trang bị & Khí tài', keys: ['trang bi', 'khi tai', 'equipment'] },
  { path: '/doi-song-chien-si', label: 'Đời sống chiến sĩ', keys: ['doi song', 'chien si', 'soldier life'] },
  { path: '/luc-luong', label: 'Lực lượng', keys: ['luc luong', 'forces'] },
  { path: '/tuyen-sinh', label: 'Tuyển sinh quân sự', keys: ['tuyen sinh', 'recruitment'] },
  { path: '/lien-he', label: 'Liên hệ', keys: ['lien he', 'contact'] }
];

function normalizeSearchKeyword(value = '') {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export default function PublicLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());

  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const t = (value) => (isEnglish ? (PUBLIC_TRANSLATIONS[value] || value) : value);
  const normalizedSearch = normalizeSearchKeyword(navSearch);
  const searchSuggestions = normalizedSearch
    ? SEARCH_SUGGESTIONS.filter((item) => {
        const byLabel = normalizeSearchKeyword(item.label).includes(normalizedSearch);
        const byKeys = item.keys.some((k) => k.includes(normalizedSearch) || normalizedSearch.includes(k));
        return byLabel || byKeys;
      }).slice(0, 6)
    : [];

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

  useEffect(() => {
    if (location.pathname !== '/') return;
    const params = new URLSearchParams(location.search);
    const q = String(params.get('q') || '').trim();
    setNavSearch(q);
  }, [location.pathname, location.search]);

  const submitSearch = (event) => {
    event.preventDefault();
    const raw = String(navSearch || '').trim();
    if (!raw) return;

    const keyword = normalizeSearchKeyword(raw);
    const exactRoute = SEARCH_ROUTE_HINTS.find((item) => item.keys.some((k) => keyword === k || keyword.includes(k) || k.includes(keyword)));
    if (exactRoute && exactRoute.path !== location.pathname) {
      navigate(exactRoute.path);
      setMobileMenuOpen(false);
      return;
    }

    const params = new URLSearchParams();
    params.set('q', raw);
    navigate(`/?${params.toString()}`);
    setShowSearchSuggestions(false);
    setMobileMenuOpen(false);
  };

  const navigateBySuggestion = (path) => {
    if (!path) return;
    navigate(path);
    setShowSearchSuggestions(false);
    setMobileMenuOpen(false);
  };

  return (
    <div className="public-layout">
      {/* Top Header */}
      <header className="pl-header">
        <div className="pl-header__inner">
          <div className="pl-header__brand">
            <button
              className="pl-header__logo-btn"
              onClick={() => user ? navigate('/app') : setShowLogin(true)}
              title={user ? t('Vào hệ thống') : t('Đăng nhập / Đăng ký')}
              type="button"
            >
              <img src={Logo} alt="Quân đội Nhân dân Việt Nam" className="pl-header__logo" />
            </button>
            <div className="pl-header__title">
              <h1>{t('QUÂN ĐỘI NHÂN DÂN')}</h1>
              <h2>{t('VIỆT NAM')}</h2>
              <p>{t('CỔNG THÔNG TIN ĐIỆN TỬ')}</p>
            </div>
          </div>
          <div className="pl-header__actions">
            {user && (
              <button
                className="pl-header__system-btn"
                onClick={() => navigate('/app')}
                type="button"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>
                </svg>
                {t('Vào hệ thống')}
              </button>
            )}
            <video
              src={Conuoc}
              className="pl-header__conuoc"
              autoPlay
              loop
              muted
              playsInline
              aria-label="Video Con uốc"
            />
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="pl-nav">
        <div className="pl-nav__inner">
          <button className="pl-nav__hamburger" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <span /><span /><span />
          </button>
          <ul className={`pl-nav__menu ${mobileMenuOpen ? 'open' : ''}`}>
            {navItems.map(item => (
              <li key={item.path} className={location.pathname === item.path ? 'active' : ''}>
                <Link to={item.path} onClick={() => setMobileMenuOpen(false)}>{t(item.label)}</Link>
              </li>
            ))}
          </ul>
          <form className="pl-nav__search" onSubmit={submitSearch}>
            <div className="pl-nav__search-box">
              <input
                type="text"
                placeholder={t('Tìm kiếm...')}
                value={navSearch}
                onChange={(e) => {
                  setNavSearch(e.target.value);
                  setShowSearchSuggestions(true);
                }}
                onFocus={() => setShowSearchSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSearchSuggestions(false), 120)}
                className="pl-nav__search-input"
              />
              <button className="pl-nav__search-submit" type="submit" aria-label={t('Tìm kiếm...')}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </button>
              {showSearchSuggestions && normalizedSearch && (
                <div className="pl-nav__search-suggest" role="listbox" aria-label="Gợi ý tìm kiếm">
                  {searchSuggestions.length > 0 ? (
                    searchSuggestions.map((item) => (
                      <button
                        key={item.path}
                        type="button"
                        className="pl-nav__search-suggest-item"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => navigateBySuggestion(item.path)}
                      >
                        <span className="pl-nav__search-suggest-title">{item.label}</span>
                        <span className="pl-nav__search-suggest-path">{item.path}</span>
                      </button>
                    ))
                  ) : (
                    <div className="pl-nav__search-suggest-empty">Không có gợi ý trang. Nhấn Enter để tìm trong Trang chủ.</div>
                  )}
                </div>
              )}
            </div>
            <button
              className="pl-nav__auth-btn"
              onClick={() => user ? navigate('/app') : setShowLogin(true)}
              type="button"
              aria-label={user ? t('Vào hệ thống') : t('Đăng nhập / Đăng ký')}
              title={user ? t('Vào hệ thống') : t('Đăng nhập / Đăng ký')}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21a8 8 0 0 0-16 0"/>
                <circle cx="12" cy="8" r="4"/>
              </svg>
              <span>{user ? t('Vào hệ thống') : t('Đăng nhập / Đăng ký')}</span>
            </button>
          </form>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pl-main">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="pl-footer">
        <div className="pl-footer__inner">
          <div className="pl-footer__brand">
            <img src={QuocHuy} alt="Quốc Huy Việt Nam" className="pl-footer__emblem" />
            <div className="pl-footer__brand-text">
              <h3>{t('BỘ QUỐC PHÒNG')}</h3>
              <p>{t('CỔNG THÔNG TIN ĐIỆN TỬ')}</p>
            </div>
          </div>
          <div className="pl-footer__center">
            <div className="pl-footer__links">
              <Link to="/">{t('Đường link')}</Link>
              <Link to="/tin-tuc-quan-su">{t('Tin tức quân sự')}</Link>
              <Link to="/luc-luong">{t('Lực lượng')}</Link>
              <Link to="/lich-su-truyen-thong">{t('Lịch sử')}</Link>
              <a href="#sitemap" onClick={e => e.preventDefault()}>{t('Sitemap')}</a>
            </div>
            <p className="pl-footer__privacy">{t('Thông tin bảo mật thuộc quyền quản lý của Bộ Quốc phòng')}</p>
            <p className="pl-footer__copyright">{t('Copyright © 2026 Cổng Thông tin Điện tử Bộ Quốc phòng Việt Nam')}</p>
          </div>
          <div className="pl-footer__contact">
            <p>
              <span className="pl-footer__icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              </span>
              {t('Cổng thông tin Điện tử Bộ Quốc phòng Việt Nam')}
            </p>
            <p>
              <span className="pl-footer__icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              </span>
              {t('Đường dây nóng: 0924 353 383')}
            </p>
            <p>
              <span className="pl-footer__icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
              </span>
              Email: contact@quandoivietnam.vn
            </p>
          </div>
        </div>
        <div className="pl-footer__star">
          <svg viewBox="0 0 100 100" fill="#c8a84e" xmlns="http://www.w3.org/2000/svg">
            <polygon points="50,5 61,35 95,35 68,57 79,90 50,70 21,90 32,57 5,35 39,35" />
          </svg>
        </div>
      </footer>

      {/* Login Modal */}
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
    </div>
  );
}
