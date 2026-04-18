import { useEffect, useMemo, useState } from 'react';
import Banner2 from '../../Images/Banner 2.png';
import Lucquan from '../../Images/LucluongLucquan.jpg';
import Haiquan from '../../Images/LucluongHaiquan.png';
import Khongquan from '../../Images/LucluongKhongquan.jpg';
import Daccong from '../../Images/LucluongDaccong.jpg';
import Bienphong from '../../Images/LucluongBienphong.png';
import Congbinh from '../../Images/LucluongCongbinh.jpg';
import Haucan from '../../Images/LucluongHaucan.jpg';
import Kythuatquansu from '../../Images/LucluongKythuatquansu.png';
import Thongtin from '../../Images/LucluongThongtin.jpg';
import Tangthietgiap from '../../Images/LucluongTangthietgiap.jpg';
import QuocHuy from '../../Images/QuocHuy.png';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT } from '../../utils/systemSettings.js';
import './ForcesPage.css';

const FORCE_TRANSLATIONS = {
  'LỰC LƯỢNG': 'FORCES',
  'Thuộc nhóm': 'Belongs to group',
  'Thông tin chi tiết': 'Detailed information',
  'Năng lực nổi bật': 'Core capabilities',
  'Định hướng hiện đại hóa': 'Modernization direction',
  'Tổ chức tiêu biểu': 'Typical organization',
  'Đóng': 'Close',
  'Bấm ra ngoài để đóng': 'Click outside to close',
  'Lực lượng chiến đấu': 'Combat force',
  'Lực lượng bảo đảm': 'Support force',
  'Lực lượng chuyên môn': 'Specialized force',
  'XEM THÊM': 'VIEW MORE',
  'Xem thêm thông tin lực lượng này': 'View more details about this force',
};

const FORCE_ITEMS = [
  {
    name: 'Lục quân',
    group: 'combat',
    role: 'Lực lượng nòng cốt tạo thế trận phòng thủ chiều sâu, hiệp đồng với các binh chủng để bảo vệ chủ quyền lãnh thổ.',
    overview: 'Lục quân bao gồm các quân khu, quân đoàn và nhiều binh chủng hợp thành, đảm nhiệm nhiệm vụ phòng thủ lãnh thổ, tổ chức lực lượng trên bộ và xây dựng thế trận quốc phòng toàn dân vững chắc.',
    image: Lucquan,
  },
  {
    name: 'Hải quân',
    group: 'combat',
    role: 'Duy trì thế trận quốc phòng biển vững chắc, phối hợp tìm kiếm cứu nạn và bảo đảm an ninh trên biển.',
    overview: 'Hải quân bảo vệ chủ quyền vùng biển, đảo và thềm lục địa, duy trì sự hiện diện trên các khu vực chiến lược, đồng thời phối hợp thực thi pháp luật và cứu hộ cứu nạn trên biển.',
    image: Haiquan,
  },
  {
    name: 'Phòng không - Không quân',
    group: 'combat',
    role: 'Lá chắn trên không, lực lượng phản ứng nhanh trước các tình huống đe dọa từ trên không.',
    overview: 'Phòng không - Không quân là lực lượng nòng cốt bảo vệ bầu trời Tổ quốc, tổ chức cảnh giới, kiểm soát vùng trời và triển khai tác chiến đường không trong các tình huống khẩn cấp.',
    image: Khongquan,
  },
  {
    name: 'Đặc công',
    group: 'combat',
    role: 'Lực lượng tinh nhuệ, bí mật, cơ động cao, tạo đột biến chiến thuật trong các nhiệm vụ then chốt.',
    overview: 'Đặc công là lực lượng tinh nhuệ chuyên tác chiến đặc biệt, đột kích mục tiêu trọng yếu với yêu cầu bí mật, bất ngờ, chính xác, tạo lợi thế quyết định trong nhiều phương án tác chiến.',
    image: Daccong,
  },
  {
    name: 'Biên phòng',
    group: 'combat',
    role: 'Kết hợp quốc phòng, an ninh và đối ngoại biên giới, góp phần xây dựng thế trận biên phòng toàn dân.',
    overview: 'Biên phòng trực tiếp quản lý, bảo vệ chủ quyền biên giới quốc gia, duy trì an ninh khu vực cửa khẩu và phối hợp chặt chẽ với lực lượng địa phương trong các nhiệm vụ quốc phòng - an ninh.',
    image: Bienphong,
  },
  {
    name: 'Công binh',
    group: 'support',
    role: 'Nền tảng kỹ thuật công trình cho cả phòng thủ và tiến công, tăng khả năng cơ động cho toàn đơn vị.',
    overview: 'Công binh tổ chức bảo đảm công trình quân sự, mở đường cơ động, xử lý vật cản và hỗ trợ vượt chướng ngại, góp phần nâng cao hiệu quả tác chiến hiệp đồng binh chủng.',
    image: Congbinh,
  },
  {
    name: 'Thông tin liên lạc',
    group: 'support',
    role: 'Bảo đảm mệnh lệnh chỉ huy được truyền đạt chính xác, kịp thời và an toàn trong mọi điều kiện.',
    overview: 'Thông tin liên lạc là huyết mạch chỉ huy, duy trì kết nối thông suốt giữa các cấp, bảo đảm điều hành tác chiến chính xác, bảo mật và liên tục trong mọi môi trường hoạt động.',
    image: Thongtin,
    mediaClassName: 'is-graphic',
  },
  {
    name: 'Hậu cần',
    group: 'support',
    role: 'Duy trì sức bền chiến đấu, giúp lực lượng cơ động xa và tác chiến bền vững trong điều kiện khó khăn.',
    overview: 'Hậu cần bảo đảm đầy đủ nhu cầu vật chất và y tế, tổ chức vận tải, quân nhu, kỹ thuật hậu phương để duy trì sức chiến đấu bền bỉ cho đơn vị trong các nhiệm vụ dài hạn.',
    image: Haucan,
  },
  {
    name: 'Kỹ thuật',
    group: 'support',
    role: 'Bảo đảm khí tài luôn trong trạng thái sẵn sàng chiến đấu, nâng cao độ tin cậy và hiệu quả tác chiến.',
    overview: 'Kỹ thuật chịu trách nhiệm bảo quản, sửa chữa, đồng bộ và nâng cấp trang bị, bảo đảm hệ số kỹ thuật cao để các lực lượng luôn sẵn sàng thực hiện nhiệm vụ chiến đấu.',
    image: Kythuatquansu,
  },
  {
    name: 'Cảnh sát biển Việt Nam',
    group: 'specialized',
    role: 'Góp phần giữ vững trật tự, an toàn và pháp chế trên các vùng biển của Việt Nam.',
    overview: 'Cảnh sát biển Việt Nam thực thi pháp luật trên biển, kiểm soát an ninh trật tự hàng hải và phối hợp với các lực lượng khác để bảo vệ chủ quyền, quyền chủ quyền quốc gia trên biển.',
    image: Haiquan,
  },
];

const FORCE_GROUP_LABEL = {
  combat: 'Lực lượng chiến đấu',
  support: 'Lực lượng bảo đảm',
  specialized: 'Lực lượng chuyên môn',
};

export default function ForcesPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState('next');
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());

  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const t = (value) => (isEnglish ? (FORCE_TRANSLATIONS[value] || value) : value);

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

  const activeForce = useMemo(() => FORCE_ITEMS[activeIndex], [activeIndex]);

  const goToPrevious = () => {
    setSlideDirection('prev');
    setActiveIndex((prev) => (prev - 1 + FORCE_ITEMS.length) % FORCE_ITEMS.length);
  };

  const goToNext = () => {
    setSlideDirection('next');
    setActiveIndex((prev) => (prev + 1) % FORCE_ITEMS.length);
  };

  const progressPercent = useMemo(() => ((activeIndex + 1) / FORCE_ITEMS.length) * 100, [activeIndex]);

  useEffect(() => {
    if (isAutoPaused || isDetailOpen) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setSlideDirection('next');
      setActiveIndex((prev) => (prev + 1) % FORCE_ITEMS.length);
    }, 7000);

    return () => {
      window.clearInterval(timer);
    };
  }, [isAutoPaused, isDetailOpen]);

  const activeDetail = useMemo(() => {
    const unitType = FORCE_GROUP_LABEL[activeForce.group].toLowerCase();
    return {
      organization: `${activeForce.name} được tổ chức theo các đơn vị chuyên trách và cụm nhiệm vụ, sẵn sàng hiệp đồng với các ${unitType} khác trong mọi tình huống.`,
      highlights: [
        `Huấn luyện chuyên sâu theo đặc thù nhiệm vụ của ${activeForce.name.toLowerCase()}.`,
        'Sẵn sàng cơ động nhanh, phản ứng linh hoạt trên nhiều địa bàn tác chiến.',
        'Ứng dụng công nghệ chỉ huy, điều hành để tăng hiệu quả phối hợp lực lượng.',
      ],
      modernization: `Tập trung chuẩn hóa tổ chức, hiện đại hóa trang bị và nâng cao chất lượng nhân lực nhằm tăng sức mạnh tổng hợp của ${activeForce.name.toLowerCase()}.`,
    };
  }, [activeForce]);

  const activeForceLayoutClass = activeForce.name === 'Thông tin liên lạc' ? 'fp-showcase--contact-force' : '';

  return (
    <div className="fp-page">
      <section
        className={`fp-showcase fp-showcase--${slideDirection} ${activeForceLayoutClass}`}
        onMouseEnter={() => setIsAutoPaused(true)}
        onMouseLeave={() => setIsAutoPaused(false)}
      >
        <div className="fp-showcase__background" style={{ backgroundImage: `url(${Banner2})` }} />
        <div className="fp-showcase__mask" />

        <div className={`fp-slide fp-slide--${slideDirection}`} key={`${activeForce.name}-${slideDirection}-${activeIndex}`}>
          <div className="fp-slide__content">
            <span className="fp-slide__eyebrow">{t('LỰC LƯỢNG')}</span>
            <h1>{activeForce.name.toUpperCase()}</h1>
            <p className="fp-slide__description">{activeForce.overview}</p>
            <div className="fp-slide__meta">
              <span>{t('Thuộc nhóm')}: {t(FORCE_GROUP_LABEL[activeForce.group])}</span>
            </div>
            <div className="fp-slide__cta">
              <i className="fp-slide__dot" aria-hidden="true" />
              <i className="fp-slide__line" aria-hidden="true" />
              <button
                key={`cta-${activeForce.name}-${activeIndex}`}
                type="button"
                aria-label={t('Xem thêm thông tin lực lượng này')}
                onClick={() => setIsDetailOpen(true)}
              >
                {t('XEM THÊM')}
              </button>
            </div>
          </div>

          <div className="fp-slide__media">
            <img className={activeForce.mediaClassName || ''} src={activeForce.image || Banner2} alt={activeForce.name} />
          </div>
        </div>

        <div className="fp-bottom-rail">
          <div className="fp-bottom-rail__vehicle">
            <img src={activeForce.railImage || activeForce.image || Tangthietgiap} alt={activeForce.name} />
          </div>

          <button type="button" className="fp-bottom-rail__arrow" onClick={goToPrevious} aria-label="previous force">‹</button>

          <article className="fp-bottom-rail__info">
            <img src={QuocHuy} alt="quoc huy" />
            <div>
              <h3>{activeForce.name.toUpperCase()}</h3>
              <p>{activeForce.role}</p>
            </div>
          </article>

          <button type="button" className="fp-bottom-rail__arrow" onClick={goToNext} aria-label="next force">›</button>

          <div className="fp-bottom-rail__progress" aria-hidden="true">
            <span style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      </section>

      {isDetailOpen ? (
        <div className="fp-detail" role="dialog" aria-modal="true" aria-label={t('Thông tin chi tiết')} onClick={() => setIsDetailOpen(false)}>
          <article className="fp-detail__panel" onClick={(event) => event.stopPropagation()}>
            <header className="fp-detail__header">
              <div>
                <span>{t('Thông tin chi tiết')}</span>
                <h2>{activeForce.name}</h2>
              </div>
              <button type="button" onClick={() => setIsDetailOpen(false)}>{t('Đóng')}</button>
            </header>

            <div className="fp-detail__body">
              <section>
                <h3>{t('Tổ chức tiêu biểu')}</h3>
                <p>{activeDetail.organization}</p>
              </section>

              <section>
                <h3>{t('Năng lực nổi bật')}</h3>
                <ul>
                  {activeDetail.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>

              <section>
                <h3>{t('Định hướng hiện đại hóa')}</h3>
                <p>{activeDetail.modernization}</p>
              </section>
            </div>

            <p className="fp-detail__hint">{t('Bấm ra ngoài để đóng')}</p>
          </article>
        </div>
      ) : null}
    </div>
  );
}
