import { useState, useEffect, useCallback } from 'react';
import Banner1 from '../../Images/Banner 1.png';
import Banner2 from '../../Images/Banner 2.png';
import Banner3 from '../../Images/Banner 3.jpg';
import Banner4 from '../../Images/Banner 4.jpg';
import Banner5 from '../../Images/Banner 5.jpg';
import { api } from '../../services/api.js';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT } from '../../utils/systemSettings.js';
import './MilitaryNewsPage.css';

const fallbackImages = [Banner1, Banner2, Banner3, Banner4, Banner5];

const MILITARY_NEWS_TRANSLATIONS = {
  'Không thể tải tin tức': 'Unable to load news',
  'TIN TỨC QUÂN SỰ': 'MILITARY NEWS',
  'Cập nhật tin tức quốc phòng - an ninh từ Báo Quân đội nhân dân': 'Defense and security updates from the People\'s Army Newspaper',
  'Thử lại': 'Retry',
  'Đang tải tin tức từ Báo Quân đội nhân dân...': 'Loading news from the People\'s Army Newspaper...',
  'Chưa có tin tức nào. Nhấn "Cập nhật tin mới" để tải.': 'No news available. Press "Refresh news" to load.',
  'Tin nổi bật': 'Featured',
  'Nguồn tin:': 'Source:',
  'Báo Quân đội nhân dân điện tử (qdnd.vn)': 'People\'s Army Newspaper (qdnd.vn)',
  'Tin tức được cập nhật tự động mỗi 5 phút': 'News is automatically refreshed every 5 minutes'
};

export default function MilitaryNewsPage() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());

  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const t = (value) => (isEnglish ? (MILITARY_NEWS_TRANSLATIONS[value] || value) : value);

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

  const fetchNews = useCallback(async (refresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const data = refresh ? await api.news.refresh() : await api.news.list();
      setArticles(data.articles || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNews();
    // Auto-refresh every 5 minutes
    const interval = setInterval(() => fetchNews(), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchNews]);

  const featuredArticle = articles[0];
  const restArticles = articles.slice(1);

  return (
    <div className="mn-page">
      {/* Hero Header */}
      <div className="mn-hero" style={{ backgroundImage: `url(${Banner5})` }}>
        <div className="mn-hero__overlay">
          <div className="mn-hero__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2" />
            </svg>
          </div>
          <h1 className="mn-hero__title">{t('TIN TỨC QUÂN SỰ')}</h1>
          <p className="mn-hero__subtitle">{t('Cập nhật tin tức quốc phòng - an ninh từ Báo Quân đội nhân dân')}</p>
        </div>
      </div>

      {error && (
        <div className="mn-error">
          <p>⚠️ {error}</p>
          <button onClick={() => fetchNews()}>{t('Thử lại')}</button>
        </div>
      )}

      {loading && articles.length === 0 && (
        <div className="mn-loading">
          <div className="mn-spinner" />
          <p>{t('Đang tải tin tức từ Báo Quân đội nhân dân...')}</p>
        </div>
      )}

      {!loading && articles.length === 0 && !error && (
        <div className="mn-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M19 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1m2 13a2 2 0 0 1-2-2V7m2 13a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" />
          </svg>
          <p>{t('Chưa có tin tức nào. Nhấn "Cập nhật tin mới" để tải.')}</p>
        </div>
      )}

      {articles.length > 0 && (
        <div className="mn-content">
          {/* Featured Article */}
          {featuredArticle && (
            <a
              href={featuredArticle.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mn-featured"
            >
              <div className="mn-featured__body">
                <span className="mn-featured__badge">{t('Tin nổi bật')}</span>
                <h2 className="mn-featured__title">{featuredArticle.title}</h2>
                {featuredArticle.description && (
                  <p className="mn-featured__desc">{featuredArticle.description}</p>
                )}
                <div className="mn-featured__meta">
                  <span>{featuredArticle.source}</span>
                  {featuredArticle.date && <span>· {featuredArticle.date}</span>}
                </div>
              </div>
            </a>
          )}

          {/* Articles Grid */}
          <div className="mn-grid">
            {restArticles.map((article, idx) => (
              <a
                key={article.id}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mn-article"
              >
                <img src={article.image || fallbackImages[(idx + 1) % fallbackImages.length]} alt={article.title} className="mn-article__img" />
                <div className="mn-article__body">
                  <h3 className="mn-article__title">{article.title}</h3>
                  {article.description && (
                    <p className="mn-article__desc">{article.description}</p>
                  )}
                  <div className="mn-article__meta">
                    <span className="mn-article__source">{article.source}</span>
                    {article.date && <span className="mn-article__date">{article.date}</span>}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="mn-source-info">
        <p>{t('Nguồn tin:')} <a href="https://www.qdnd.vn/quoc-phong-an-ninh/tin-tuc" target="_blank" rel="noopener noreferrer">{t('Báo Quân đội nhân dân điện tử (qdnd.vn)')}</a></p>
        <p>{t('Tin tức được cập nhật tự động mỗi 5 phút')}</p>
      </div>
    </div>
  );
}
