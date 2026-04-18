import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Lucquan from '../../Images/Lucquan.jpg';
import Haiquan from '../../Images/Haiquan.jpg';
import Khongquan from '../../Images/Khongquan.jpg';
import Bienphong from '../../Images/Bienphong.jpg';
import Daccong from '../../Images/Daccong.jpg';
import Congbinh from '../../Images/Congbinh.jpg';
import Haucan from '../../Images/Haucan.jpg';
import Chinhtri from '../../Images/Chinhtri.jpg';
import Khoahocquansu from '../../Images/Khoahocquansu.jpg';
import Kythuatquansu from '../../Images/Kythuatquansu.jpg';
import Tangthietgiap from '../../Images/Tăngthietgiap.jpg';
import Anhdep1 from '../../Images/Anhdep1.webp';
import Anhdep2 from '../../Images/Anhdep2.jpg';
import Anhdep3 from '../../Images/Anhdep3.jpg';
import Anhdep4 from '../../Images/Anhdep4.webp';
import Anhdep5 from '../../Images/Anhdep5.jpg';
import Anhdep6 from '../../Images/Anhdep6.png';
import Anhdep7 from '../../Images/Anhdep7.jpg';
import Anhdep8 from '../../Images/Anhdep8.jpeg';
import Anhdep9 from '../../Images/Anhdep9.webp';
import Anhdep10 from '../../Images/Anhdep10.jpg';
import BannerDoc1 from '../../Images/Banner doc1.png';
import BannerDoc2 from '../../Images/Banner doc2.png';
import { api } from '../../services/api.js';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT } from '../../utils/systemSettings.js';
import './PublicHome.css';

const bannerImageModulesWithSpace = import.meta.glob('../../Images/Banner *.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  import: 'default',
});

const bannerImageModulesNoSpace = import.meta.glob('../../Images/Banner*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  import: 'default',
});

const bannerLabelTemplates = [
  'Rèn luyện sẵn sàng chiến đấu, bảo vệ Tổ quốc',
  'Quân đội nhân dân Việt Nam - Trung với Đảng, hiếu với dân',
  'Xây dựng quân đội chính quy, tinh nhuệ, hiện đại',
  'Huấn luyện giỏi, kỷ luật nghiêm, sẵn sàng chiến đấu cao',
  'Đoàn kết, kỷ luật, sáng tạo, quyết thắng',
  'Vì nhân dân quên mình, vì Tổ quốc hy sinh',
  'Phát huy sức mạnh tổng hợp, bảo vệ vững chắc chủ quyền',
  'Giữ vững trận địa tư tưởng, xây dựng thế trận lòng dân',
];

// Optional manual overrides: add entries here to fully control banner order/content.
// Keep empty to auto-load every image named Banner*.{jpg,png,webp,...} from ../Images.
const bannerManualOverrides = [];

const getBannerOrder = (path) => {
  const match = path.match(/Banner\s*(\d+)/i);
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
};

const bannerImageModules = {
  ...bannerImageModulesWithSpace,
  ...bannerImageModulesNoSpace,
};

const bannerImages = Object.entries(bannerImageModules)
  .map(([path, img]) => ({ path, img, order: getBannerOrder(path) }))
  .filter((item) => Number.isFinite(item.order) && item.order > 0)
  .sort((a, b) => a.order - b.order)
  .map((item) => item.img);

const normalizeManualBanners = (items) => items
  .filter((item) => item?.img)
  .map((item, idx) => ({
    img: item.img,
    text: item.text || bannerLabelTemplates[idx % bannerLabelTemplates.length],
  }));

const buildAutoBanners = (images) => images.map((img, idx) => ({
  img,
  text: bannerLabelTemplates[idx % bannerLabelTemplates.length],
}));

const PUBLIC_HOME_TRANSLATIONS = {
  'Đang tải tin tức từ Báo Quân đội Nhân dân...': 'Loading news from People\'s Army Newspaper...',
  'Đang tải tin tức...': 'Loading news...',
  'Video quân đội nổi bật': 'Featured military video',
  'Tin nổi bật': 'Featured news',
  'Xem thêm ›': 'See more ›',
  'Đang tải tin tức từ Báo QĐND...': 'Loading news from military press...',
  'Video Nổi bật': 'Featured videos',
  'Kênh YouTube': 'YouTube channel',
  'Danh sách video đã cập nhật theo yêu cầu': 'Video list updated by request',
  'Góc tuyển sinh': 'Recruitment corner',
  'Các đơn vị trực thuộc': 'Affiliated units',
  'Hình ảnh đẹp': 'Image gallery',
  'Đóng video': 'Close video',
  'Nền quốc phòng toàn dân': 'All-people national defense',
  'Đơn vị trực thuộc': 'Affiliated branches',
  'Bản tin nổi bật': 'Featured bulletins',
  'Sẵn sàng chiến đấu': 'Combat readiness',
  'Tin mới mỗi ngày': 'Daily latest news',
  'Xem toàn bộ': 'View all'
};

const fallbackBannerSet = [Anhdep1, Anhdep2, Anhdep3, Anhdep4, Anhdep5, Anhdep6, Anhdep7, Anhdep8];
const autoBannerPool = bannerImages.length > 0 ? bannerImages : fallbackBannerSet;
const banners = bannerManualOverrides.length > 0
  ? normalizeManualBanners(bannerManualOverrides)
  : buildAutoBanners(autoBannerPool);

const unitItems = [
  { img: Lucquan, name: 'Lục quân', tagline: 'Cơ động chiến lược trên bộ' },
  { img: Haiquan, name: 'Hải quân', tagline: 'Bảo vệ chủ quyền biển đảo' },
  { img: Khongquan, name: 'Phòng không - Không quân', tagline: 'Lá chắn bầu trời Tổ quốc' },
  { img: Bienphong, name: 'Biên phòng', tagline: 'Giữ vững biên giới quốc gia' },
  { img: Daccong, name: 'Đặc công', tagline: 'Tinh nhuệ, bí mật, hiệu quả' },
  { img: Congbinh, name: 'Công binh', tagline: 'Bảo đảm công trình chiến đấu' },
  { img: Haucan, name: 'Hậu cần', tagline: 'Bảo đảm vật chất và trang bị' },
  { img: Chinhtri, name: 'Chính trị', tagline: 'Xây dựng bản lĩnh toàn quân' },
  { img: Khoahocquansu, name: 'Khoa học Quân sự', tagline: 'Nghiên cứu chiến lược quân sự' },
  { img: Kythuatquansu, name: 'Kỹ thuật Quân sự', tagline: 'Làm chủ công nghệ quốc phòng' },
  { img: Tangthietgiap, name: 'Tăng Thiết giáp', tagline: 'Đột kích mạnh hiệp đồng binh chủng' },
];

const beautifulImages = [
  { img: Anhdep1, alt: 'Hình ảnh đẹp 1' },
  { img: Anhdep2, alt: 'Hình ảnh đẹp 2' },
  { img: Anhdep3, alt: 'Hình ảnh đẹp 3' },
  { img: Anhdep4, alt: 'Hình ảnh đẹp 4' },
  { img: Anhdep5, alt: 'Hình ảnh đẹp 5' },
  { img: Anhdep6, alt: 'Hình ảnh đẹp 6' },
  { img: Anhdep7, alt: 'Hình ảnh đẹp 7' },
  { img: Anhdep8, alt: 'Hình ảnh đẹp 8' },
  { img: Anhdep9, alt: 'Hình ảnh đẹp 9' },
  { img: Anhdep10, alt: 'Hình ảnh đẹp 10' },
];

const recruitItems = [
  {
    title: 'Thông tin tuyển sinh các trường quân đội',
    iconType: 'school',
    desc: 'Danh sách và điều kiện tuyển sinh',
    focus: 'Tư vấn theo khối ngành và chỉ tiêu mới nhất',
  },
  {
    title: 'Nghĩa vụ quân sự và đăng ký',
    iconType: 'clipboard',
    desc: 'Hướng dẫn đăng ký nghĩa vụ quân sự',
    focus: 'Quy trình hồ sơ, lịch khám và các mốc cần lưu ý',
  },
  {
    title: 'Đào tạo sĩ quan dự bị',
    iconType: 'officer',
    desc: 'Chương trình đào tạo sĩ quan',
    focus: 'Lộ trình huấn luyện và chuẩn đầu ra từng khóa',
  },
  {
    title: 'Chế độ chính sách quân nhân',
    iconType: 'medal',
    desc: 'Quyền lợi và chế độ quân nhân',
    focus: 'Cập nhật phụ cấp, bảo hiểm và chính sách hậu phương',
  },
];

const quickStats = [
];

const FALLBACK_FEATURED_VIDEOS = [
  {
    videoId: 'DoBT7Za9_GM',
    title: 'Video nổi bật Quân đội Nhân dân Việt Nam #1',
    channelTitle: 'Kênh YouTube Quân đội',
    thumbnail: 'https://img.youtube.com/vi/DoBT7Za9_GM/hqdefault.jpg',
  },
  {
    videoId: '5rD40AUlvq8',
    title: 'Video nổi bật Quân đội Nhân dân Việt Nam #2',
    channelTitle: 'Kênh YouTube Quân đội',
    thumbnail: 'https://img.youtube.com/vi/5rD40AUlvq8/hqdefault.jpg',
  },
  {
    videoId: 'XEiwfjz0lXM',
    title: 'Video nổi bật Quân đội Nhân dân Việt Nam #3',
    channelTitle: 'Kênh YouTube Quân đội',
    thumbnail: 'https://img.youtube.com/vi/XEiwfjz0lXM/hqdefault.jpg',
  },
  {
    videoId: 'Q36fcNstDZk',
    title: 'Video nổi bật Quân đội Nhân dân Việt Nam #4',
    channelTitle: 'YouTube Shorts Quân đội',
    thumbnail: 'https://img.youtube.com/vi/Q36fcNstDZk/hqdefault.jpg',
  },
  {
    videoId: 'pZwrYZ2fPts',
    title: 'Video nổi bật Quân đội Nhân dân Việt Nam #5',
    channelTitle: 'Kênh YouTube Quân đội',
    thumbnail: 'https://img.youtube.com/vi/pZwrYZ2fPts/hqdefault.jpg',
  },
  {
    videoId: 'I0PaHFVRKuA',
    title: 'Video nổi bật Quân đội Nhân dân Việt Nam #6',
    channelTitle: 'Kênh YouTube Quân đội',
    thumbnail: 'https://img.youtube.com/vi/I0PaHFVRKuA/hqdefault.jpg',
  },
  {
    videoId: 'xeo3lIa25yk',
    title: 'Video nổi bật Quân đội Nhân dân Việt Nam #7',
    channelTitle: 'Kênh YouTube Quân đội',
    thumbnail: 'https://img.youtube.com/vi/xeo3lIa25yk/hqdefault.jpg',
  },
];

const HOME_SECTION_TABS = [
  { id: 'featured-news', label: 'Tin nổi bật' },
  { id: 'featured-videos', label: 'Video Nổi bật' },
  { id: 'recruitment', label: 'Góc tuyển sinh' },
];

function normalizeSearchKeyword(value = '') {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export default function PublicHome() {
  const location = useLocation();
  const bannerCount = banners.length;
  const bannerSlides = bannerCount > 1
    ? [banners[bannerCount - 1], ...banners, banners[0]]
    : banners;
  const [bannerIndex, setBannerIndex] = useState(bannerCount > 1 ? 1 : 0);
  const [bannerTransitionEnabled, setBannerTransitionEnabled] = useState(true);

  const imageCount = beautifulImages.length;
  const imageSlides = imageCount > 1
    ? [beautifulImages[imageCount - 1], ...beautifulImages, beautifulImages[0]]
    : beautifulImages;
  const [imageIndex, setImageIndex] = useState(imageCount > 1 ? 1 : 0);
  const [imageTransitionEnabled, setImageTransitionEnabled] = useState(true);
  const [imageStep, setImageStep] = useState(280);

  const [parallaxOffset, setParallaxOffset] = useState({ x: 0, y: 0 });
  const newsRailRef = useRef(null);
  const videosRailRef = useRef(null);
  const unitsRailRef = useRef(null);
  const imagesTrackRef = useRef(null);

  // Real news data from API
  const [newsArticles, setNewsArticles] = useState([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [featuredVideos, setFeaturedVideos] = useState(FALLBACK_FEATURED_VIDEOS);
  const [playingVideo, setPlayingVideo] = useState(null);
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());
  const [activeSection, setActiveSection] = useState('featured-news');

  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const t = (value) => (isEnglish ? (PUBLIC_HOME_TRANSLATIONS[value] || value) : value);
  const searchKeyword = useMemo(() => {
    const params = new URLSearchParams(location.search || '');
    return normalizeSearchKeyword(params.get('q') || '');
  }, [location.search]);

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
    const targets = HOME_SECTION_TABS
      .map((tab) => document.getElementById(tab.id))
      .filter(Boolean);

    if (!targets.length) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        root: null,
        rootMargin: '-20% 0px -55% 0px',
        threshold: [0.2, 0.4, 0.6],
      }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleTabClick = useCallback((event, id) => {
    event.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      setActiveSection(id);
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Fetch real news from backend API
  useEffect(() => {
    const fetchNews = async () => {
      try {
        const data = await api.news.list();
        setNewsArticles(data?.articles || []);
      } catch {
        // Fallback: keep empty
      } finally {
        setNewsLoading(false);
      }
    };
    fetchNews();
  }, []);

  useEffect(() => {
    const fetchLatestVideo = async () => {
      try {
        const response = await api.videos.latest();
        const latestVideo = response?.video;
        if (latestVideo?.videoId) {
          const withoutDuplicate = FALLBACK_FEATURED_VIDEOS.filter((item) => item.videoId !== latestVideo.videoId);
          setFeaturedVideos([
            {
              videoId: latestVideo.videoId,
              title: latestVideo.title || 'Video quân đội nổi bật',
              channelTitle: latestVideo.channelTitle || 'Kênh YouTube',
              thumbnail: latestVideo.thumbnail || `https://img.youtube.com/vi/${latestVideo.videoId}/hqdefault.jpg`,
            },
            ...withoutDuplicate
          ]);
        }
      } catch {
        setFeaturedVideos(FALLBACK_FEATURED_VIDEOS);
      }
    };
    fetchLatestVideo();
  }, []);

  // Auto-slide banner (seamless loop)
  useEffect(() => {
    if (bannerCount <= 1) return undefined;
    const timer = setInterval(() => {
      setBannerTransitionEnabled(true);
      setBannerIndex((prev) => prev + 1);
    }, 5000);
    return () => clearInterval(timer);
  }, [bannerCount]);

  const handleBannerMouseMove = useCallback((event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 10;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 6;
    setParallaxOffset({ x, y });
  }, []);

  const handleBannerMouseLeave = useCallback(() => {
    setParallaxOffset({ x: 0, y: 0 });
  }, []);

  const goToSlide = useCallback((i) => {
    if (bannerCount <= 1) return;
    setBannerTransitionEnabled(true);
    setBannerIndex(i + 1);
  }, [bannerCount]);

  const prevSlide = useCallback(() => {
    if (bannerCount <= 1) return;
    setBannerTransitionEnabled(true);
    setBannerIndex((p) => p - 1);
  }, [bannerCount]);

  const nextSlide = useCallback(() => {
    if (bannerCount <= 1) return;
    setBannerTransitionEnabled(true);
    setBannerIndex((p) => p + 1);
  }, [bannerCount]);

  const prevImages = useCallback(() => {
    if (imageCount <= 1) return;
    setImageTransitionEnabled(true);
    setImageIndex((p) => p - 1);
  }, [imageCount]);

  const nextImages = useCallback(() => {
    if (imageCount <= 1) return;
    setImageTransitionEnabled(true);
    setImageIndex((p) => p + 1);
  }, [imageCount]);

  const scrollRail = useCallback((ref, direction) => {
    const rail = ref?.current;
    if (!rail) return;
    let amount = Math.max(260, rail.clientWidth * 0.8);
    if (rail.classList.contains('ph-news-rail') || rail.classList.contains('ph-video-rail') || rail.classList.contains('ph-unit-rail')) {
      const firstCard = rail.querySelector('.ph-news-card, .ph-video-card');
      if (firstCard) {
        const cardWidth = firstCard.getBoundingClientRect().width;
        const styles = window.getComputedStyle(rail);
        const gap = parseFloat(styles.columnGap || styles.gap || '0') || 0;
        amount = cardWidth + gap;
      }
    }
    rail.scrollBy({ left: direction * amount, behavior: 'smooth' });
  }, []);

  // Keep rails aligned at the start to avoid visual right-shift on zoom/responsive reflow.
  useEffect(() => {
    const resetRails = () => {
      [newsRailRef, videosRailRef, unitsRailRef].forEach((ref) => {
        if (ref.current) ref.current.scrollLeft = 0;
      });
    };
    resetRails();
    window.addEventListener('resize', resetRails);
    return () => window.removeEventListener('resize', resetRails);
  }, [newsLoading]);

  // Auto-rotate beautiful images carousel (seamless loop)
  useEffect(() => {
    if (imageCount <= 1) return undefined;
    const imgTimer = setInterval(() => {
      setImageTransitionEnabled(true);
      setImageIndex((p) => p + 1);
    }, 4000);
    return () => clearInterval(imgTimer);
  }, [imageCount]);

  // Sync image slide width to current responsive card width.
  useEffect(() => {
    const updateImageStep = () => {
      const track = imagesTrackRef.current;
      if (!track) return;
      const firstImg = track.querySelector('img');
      if (!firstImg) return;
      const imgRect = firstImg.getBoundingClientRect();
      const styles = window.getComputedStyle(track);
      const gap = parseFloat(styles.columnGap || styles.gap || '0') || 0;
      setImageStep(imgRect.width + gap);
    };

    updateImageStep();
    window.addEventListener('resize', updateImageStep);
    return () => window.removeEventListener('resize', updateImageStep);
  }, []);

  useEffect(() => {
    if (!bannerTransitionEnabled) {
      const id = requestAnimationFrame(() => setBannerTransitionEnabled(true));
      return () => cancelAnimationFrame(id);
    }
    return undefined;
  }, [bannerTransitionEnabled]);

  useEffect(() => {
    if (!imageTransitionEnabled) {
      const id = requestAnimationFrame(() => setImageTransitionEnabled(true));
      return () => cancelAnimationFrame(id);
    }
    return undefined;
  }, [imageTransitionEnabled]);

  const handleBannerTransitionEnd = useCallback(() => {
    if (bannerCount <= 1) return;
    if (bannerIndex === 0) {
      setBannerTransitionEnabled(false);
      setBannerIndex(bannerCount);
    } else if (bannerIndex === bannerSlides.length - 1) {
      setBannerTransitionEnabled(false);
      setBannerIndex(1);
    }
  }, [bannerCount, bannerIndex, bannerSlides.length]);

  const handleImagesTransitionEnd = useCallback(() => {
    if (imageCount <= 1) return;
    if (imageIndex === 0) {
      setImageTransitionEnabled(false);
      setImageIndex(imageCount);
    } else if (imageIndex === imageSlides.length - 1) {
      setImageTransitionEnabled(false);
      setImageIndex(1);
    }
  }, [imageCount, imageIndex, imageSlides.length]);

  // Featured news (show 4 per row, but keep a longer list for arrow navigation)
  const baseNews = newsArticles.length > 0
    ? newsArticles.slice(0, 12)
    : [
      { id: 1, title: t('Đang tải tin tức từ Báo Quân đội Nhân dân...'), image: banners[0]?.img, date: '', url: '#' },
      { id: 2, title: t('Đang tải tin tức...'), image: banners[1]?.img, date: '', url: '#' },
      { id: 3, title: t('Đang tải tin tức...'), image: banners[2]?.img, date: '', url: '#' },
      { id: 4, title: t('Đang tải tin tức...'), image: banners[3]?.img, date: '', url: '#' },
      { id: 5, title: t('Đang tải tin tức...'), image: banners[4 % banners.length]?.img, date: '', url: '#' },
      { id: 6, title: t('Đang tải tin tức...'), image: banners[5 % banners.length]?.img, date: '', url: '#' },
      { id: 7, title: t('Đang tải tin tức...'), image: banners[6 % banners.length]?.img, date: '', url: '#' },
      { id: 8, title: t('Đang tải tin tức...'), image: banners[7 % banners.length]?.img, date: '', url: '#' },
    ];

  const displayedNews = searchKeyword
    ? baseNews.filter((news) => {
      const haystack = normalizeSearchKeyword(`${news?.title || ''} ${news?.description || ''} ${news?.source || ''}`);
      return haystack.includes(searchKeyword);
    })
    : baseNews;

  const displayedVideos = searchKeyword
    ? featuredVideos.filter((item) => {
      const haystack = normalizeSearchKeyword(`${item?.title || ''} ${item?.channelTitle || ''}`);
      return haystack.includes(searchKeyword);
    })
    : featuredVideos;

  const displayedRecruitItems = searchKeyword
    ? recruitItems.filter((item) => {
      const haystack = normalizeSearchKeyword(`${item?.title || ''} ${item?.desc || ''} ${item?.focus || ''}`);
      return haystack.includes(searchKeyword);
    })
    : recruitItems;

  const displayedUnits = searchKeyword
    ? unitItems.filter((item) => {
      const haystack = normalizeSearchKeyword(`${item?.name || ''} ${item?.tagline || ''}`);
      return haystack.includes(searchKeyword);
    })
    : unitItems;

  const currentSlide = bannerCount > 1
    ? ((bannerIndex - 1 + bannerCount) % bannerCount)
    : 0;
  const prevSlideIndex = (currentSlide - 1 + bannerCount) % bannerCount;
  const nextSlideIndex = (currentSlide + 1) % bannerCount;
  const currentImageSlide = imageCount > 1
    ? ((imageIndex - 1 + imageCount) % imageCount)
    : 0;

  return (
    <>
      {/* Banner Section */}
      <section className="ph-banner">
        <div className="ph-banner__bg-shape ph-banner__bg-shape--left" />
        <div className="ph-banner__bg-shape ph-banner__bg-shape--right" />
        <div className="ph-banner__wrapper">
          <button
            type="button"
            className="ph-banner__sidepeek ph-banner__sidepeek--left"
            onClick={prevSlide}
            aria-label="Xem banner truoc"
          >
            <img src={banners[prevSlideIndex]?.img} alt={banners[prevSlideIndex]?.text || 'Banner truoc'} loading="lazy" decoding="async" />
          </button>
          <div
            className="ph-banner__main"
            style={{
              '--ph-parallax-x': `${parallaxOffset.x}px`,
              '--ph-parallax-y': `${parallaxOffset.y}px`,
            }}
            onMouseMove={handleBannerMouseMove}
            onMouseLeave={handleBannerMouseLeave}
          >
            <div
              className="ph-banner__slides"
              style={{
                transform: `translateX(-${bannerIndex * 100}%)`,
                transition: bannerTransitionEnabled ? undefined : 'none',
              }}
              onTransitionEnd={handleBannerTransitionEnd}
            >
              {bannerSlides.map((b, i) => (
                <div
                  key={i}
                  className={`ph-banner__slide ${i === bannerIndex ? 'ph-banner__slide--active' : ''}`}
                  style={{ '--ph-banner-image': `url(${b.img})` }}
                >
                  <img
                    src={b.img}
                    alt={b.text}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    fetchpriority={i === 0 ? 'high' : 'auto'}
                    decoding="async"
                  />
                </div>
              ))}
            </div>
            <button className="ph-banner__arrow ph-banner__arrow--left" onClick={prevSlide} type="button">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
            </button>
            <button className="ph-banner__arrow ph-banner__arrow--right" onClick={nextSlide} type="button">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
            </button>
            <div className="ph-banner__dots">
              {banners.map((_, i) => (
                <button
                  key={i}
                  className={`ph-banner__dot ${i === currentSlide ? 'active' : ''}`}
                  onClick={() => goToSlide(i)}
                  type="button"
                />
              ))}
            </div>
          </div>
          <button
            type="button"
            className="ph-banner__sidepeek ph-banner__sidepeek--right"
            onClick={nextSlide}
            aria-label="Xem banner tiep theo"
          >
            <img src={banners[nextSlideIndex]?.img} alt={banners[nextSlideIndex]?.text || 'Banner tiep theo'} loading="lazy" decoding="async" />
          </button>
        </div>
      </section>

      <section className="ph-stats">
        <div className="ph-stats__inner">
          {quickStats.map((item, idx) => (
            <article key={idx} className="ph-stat-card">
              <div className="ph-stat-card__icon">{item.icon}</div>
              <p className="ph-stat-card__value">{item.value}</p>
              <p className="ph-stat-card__label">{t(item.label)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="ph-content-intro">
        <div className="ph-content-intro__title-row">
          <span className="ph-content-intro__line" />
          <h2 className="ph-content-intro__title">Tin nổi bật</h2>
          <span className="ph-content-intro__line" />
        </div>
        <div className="ph-content-intro__tabs" role="navigation" aria-label="Homepage sections">
          {HOME_SECTION_TABS.map((tab, index) => (
            <span key={tab.id} className="ph-content-intro__tab-wrap">
              <a
                href={`#${tab.id}`}
                onClick={(event) => handleTabClick(event, tab.id)}
                className={`ph-content-intro__tab ${activeSection === tab.id ? 'ph-content-intro__tab--active' : ''}`}
              >
                {t(tab.label)}
              </a>
              {index < HOME_SECTION_TABS.length - 1 && <span className="ph-content-intro__separator" aria-hidden>|</span>}
            </span>
          ))}
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="ph-content">
        <div className="ph-content-with-ads">
          <aside
            className="ph-side-banner ph-side-banner--left"
            style={{ '--ph-side-banner-image': `url(${BannerDoc1})` }}
            aria-label="Banner doc trai xuyen suot"
          />
          <div className="ph-content-with-ads__main">
            <div className="ph-content__main">
              {/* Featured News - Real Data */}
              <div className="ph-section" id="featured-news">
                <div className="ph-section__body">
                  <div className="ph-rail-frame ph-rail-frame--news">
                    <button className="ph-rail-arrow ph-rail-arrow--left" onClick={() => scrollRail(newsRailRef, -1)} type="button" aria-label="Tin noi bat truot trai">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
                    </button>
                    {newsLoading ? (
                      <div className="ph-loading">{t('Đang tải tin tức từ Báo QĐND...')}</div>
                    ) : displayedNews.length === 0 ? (
                      <div className="ph-loading">Không tìm thấy kết quả phù hợp với từ khóa tìm kiếm.</div>
                    ) : (
                      <div className="ph-news-rail" ref={newsRailRef}>
                        {displayedNews.map((news, idx) => (
                          <button
                            key={news.id || idx}
                            className="ph-news-card"
                            type="button"
                            onClick={() => news.url && news.url !== '#' ? window.open(news.url, '_blank', 'noopener,noreferrer') : null}
                          >
                            <div className="ph-news-card__img-wrap">
                              <img src={news.image || banners[idx % banners.length].img} alt={news.title} className="ph-news-card__img" loading="lazy" decoding="async" />
                            </div>
                            <h3 className="ph-news-card__title">{news.title}</h3>
                            {news.date && <span className="ph-news-card__date">{news.source || 'QĐND'} • {news.date}</span>}
                            {news.description && <p className="ph-news-card__desc">{news.description}</p>}
                          </button>
                        ))}
                      </div>
                    )}
                    <button className="ph-rail-arrow ph-rail-arrow--right" onClick={() => scrollRail(newsRailRef, 1)} type="button" aria-label="Tin noi bat truot phai">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
                    </button>
                  </div>
                </div>
              </div>

              {/* Video Section - Video cards linking to YouTube */}
              <div className="ph-content-intro__title-row">
                <span className="ph-content-intro__line" />
                <h2 className="ph-content-intro__title">Video Nổi bật</h2>
                <span className="ph-content-intro__line" />
              </div>
              <div className="ph-section" id="featured-videos">
                <div className="ph-section__header">
                  <h2 className="ph-section__title">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="2.18" /><path d="M10 8l6 4-6 4V8z" /></svg>
                    {t('Video Nổi bật')}
                  </h2>
                </div>
                <div className="ph-section__body">
                  <div className="ph-rail-frame ph-rail-frame--video">
                    <button className="ph-rail-arrow ph-rail-arrow--left" onClick={() => scrollRail(videosRailRef, -1)} type="button" aria-label="Video noi bat truot trai">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
                    </button>
                    <div className="ph-video-rail" ref={videosRailRef}>
                      {displayedVideos.map((v, i) => (
                        <button
                          key={`${v.videoId}-${i}`}
                          className="ph-video-card"
                          type="button"
                          onClick={() => setPlayingVideo(v)}
                        >
                          <div className="ph-video-card__thumb">
                            <img src={v.thumbnail || banners[0]?.img} alt={v.title} loading="lazy" decoding="async" />
                            <div className="ph-video-card__overlay">
                              <h4>{v.title}</h4>
                              <span>{v.channelTitle || t('Kênh YouTube')}</span>
                            </div>
                          </div>
                          {i === 0 && <p className="ph-video-card__note">{t('Danh sách video đã cập nhật theo yêu cầu')}</p>}
                        </button>
                      ))}
                    </div>
                    <button className="ph-rail-arrow ph-rail-arrow--right" onClick={() => scrollRail(videosRailRef, 1)} type="button" aria-label="Video noi bat truot phai">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="ph-content-intro__title-row ph-content-intro__title-row--recruitment">
              <span className="ph-content-intro__line" />
              <h2 className="ph-content-intro__title">Góc tuyển sinh</h2>
              <span className="ph-content-intro__line" />
            </div>
            <section className="ph-showcase">
          <div className="ph-showcase__block" id="recruitment">
            <div className="ph-showcase__header">
              <h2 className="ph-section__title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg>
                {t('Góc tuyển sinh')}
              </h2>
              <Link to="/tuyen-sinh" className="ph-section__more">{t('Xem toàn bộ')}</Link>
            </div>
            <div className="ph-recruitment-layout">
              <div className="ph-recruitment-layout__intro">
                <h3>Thông tin tuyển sinh quân đội</h3>
                <p>Cập nhật đầy đủ các nhóm thông tin cốt lõi để thí sinh chuẩn bị hồ sơ đúng tiến độ và đúng yêu cầu.</p>
                <ul>
                  <li>Chỉ tiêu, điều kiện và tổ hợp xét tuyển</li>
                  <li>Quy trình đăng ký nghĩa vụ và lịch khám</li>
                  <li>Chế độ, quyền lợi và chính sách quân nhân</li>
                </ul>
                <Link to="/tuyen-sinh" className="ph-recruitment-layout__cta">{t('Xem toàn bộ')}</Link>
              </div>
              <div className="ph-recruitment-grid">
                {displayedRecruitItems.map((item, i) => (
                  <Link key={i} to="/tuyen-sinh" className="ph-recruitment-card">
                    <span className="ph-recruitment-card__icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        {item.iconType === 'school' && <><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></>}
                        {item.iconType === 'clipboard' && <><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" /><rect x="8" y="2" width="8" height="4" rx="1" ry="1" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><line x1="10" y1="9" x2="8" y2="9" /></>}
                        {item.iconType === 'officer' && <><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></>}
                        {item.iconType === 'medal' && <><circle cx="12" cy="8" r="7" /><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" /></>}
                      </svg>
                    </span>
                    <div className="ph-recruitment-card__body">
                      <h4>{item.title}</h4>
                      <p>{item.desc}</p>
                      <small>{item.focus}</small>
                    </div>
                    <span className="ph-recruitment-card__cta">Chi tiết</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <div className="ph-content-intro__title-row">
            <span className="ph-content-intro__line" />
            <h2 className="ph-content-intro__title">Các đơn vị trực thuộc</h2>
            <span className="ph-content-intro__line" />
          </div>
          <div className="ph-showcase__block">
            <div className="ph-showcase__header">
              <h2 className="ph-section__title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21h18M3 10h18M3 7l9-4 9 4M4 10v11M20 10v11" /><line x1="8" y1="14" x2="8" y2="17" /><line x1="12" y1="14" x2="12" y2="17" /><line x1="16" y1="14" x2="16" y2="17" /></svg>
                {t('Các đơn vị trực thuộc')}
              </h2>
              <span className="ph-units-showcase__label">11 đơn vị</span>
            </div>
            <div className="ph-section__body">
              <div className="ph-rail-frame ph-rail-frame--units">
                <button className="ph-rail-arrow ph-rail-arrow--left" onClick={() => scrollRail(unitsRailRef, -1)} type="button" aria-label="Don vi truc thuoc truot trai">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
                </button>
                <div className="ph-unit-rail" ref={unitsRailRef}>
                  {displayedUnits.map((unit, i) => (
                    <div key={i} className="ph-video-card ph-unit-featured-card">
                      <div className="ph-video-card__thumb ph-unit-featured-card__thumb">
                        <img src={unit.img} alt={unit.name} loading="lazy" decoding="async" />
                        <div className="ph-video-card__overlay ph-unit-featured-card__overlay">
                          <h4>{unit.name}</h4>
                          <span>{unit.tagline}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <button className="ph-rail-arrow ph-rail-arrow--right" onClick={() => scrollRail(unitsRailRef, 1)} type="button" aria-label="Don vi truc thuoc truot phai">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
                </button>
              </div>
            </div>
          </div>
            </section>
          </div>
          <aside
            className="ph-side-banner ph-side-banner--right"
            style={{ '--ph-side-banner-image': `url(${BannerDoc2})` }}
            aria-label="Banner doc phai xuyen suot"
          />
        </div>
      </section>

      {/* Beautiful Images - Circular Carousel */}
      <section className="ph-images-section">
        <div className="ph-showcase__block">
          <div className="ph-showcase__header">
            <h2 className="ph-section__title">{t('Hình ảnh đẹp')}</h2>
            <div className="ph-images-controls">
              <div className="ph-images-dots">
                {beautifulImages.map((_, i) => (
                  <button
                    key={i}
                    className={`ph-images-dot ${i === currentImageSlide ? 'active' : ''}`}
                    onClick={() => {
                      if (imageCount <= 1) return;
                      setImageTransitionEnabled(true);
                      setImageIndex(i + 1);
                    }}
                    type="button"
                  />
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="ph-images-nav ph-images-nav--prev" onClick={prevImages} type="button">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
                </button>
                <button className="ph-images-nav ph-images-nav--next" onClick={nextImages} type="button">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
                </button>
              </div>
            </div>
          </div>
          <div className="ph-images-track-wrapper ph-images-track-wrapper--flat">
            <div
              className="ph-images-track"
              ref={imagesTrackRef}
              style={{
                transform: `translateX(-${imageIndex * imageStep}px)`,
                transition: imageTransitionEnabled ? undefined : 'none',
              }}
              onTransitionEnd={handleImagesTransitionEnd}
            >
              {imageSlides.map((b, i) => (
                <img key={i} src={b.img} alt={b.alt} loading="lazy" decoding="async" />
              ))}
            </div>
          </div>
        </div>
      </section>

      {playingVideo && (
        <div className="ph-video-modal" onClick={() => setPlayingVideo(null)}>
          <div className="ph-video-modal__content" onClick={(e) => e.stopPropagation()}>
            <div className="ph-video-modal__header">
              <div>
                <h3>{playingVideo.title}</h3>
                <p>{playingVideo.channelTitle || t('Kênh YouTube')}</p>
              </div>
              <button type="button" onClick={() => setPlayingVideo(null)} aria-label={t('Đóng video')}>×</button>
            </div>
            <div className="ph-video-modal__frame-wrap">
              <iframe
                className="ph-video-modal__frame"
                src={`https://www.youtube.com/embed/${playingVideo.videoId}?autoplay=1&rel=0`}
                title={playingVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
