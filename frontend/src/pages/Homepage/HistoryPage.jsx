import { useCallback, useEffect, useState, useRef } from 'react';
import Banner1 from '../../Images/Banner 1.png';
import Lichsu1 from '../../Images/Lichsu1.jpg';
import Lichsu2 from '../../Images/Lichsu2.webp';
import Lichsu3 from '../../Images/Lichsu3.jpg';
import Lichsu4 from '../../Images/Lichsu4.jpg';
import Lichsu5 from '../../Images/Lichsu5.jpg';
import Lichsu6 from '../../Images/Lichsu6.jpg';
import Lichsu7 from '../../Images/Lichsu7.jpg';
import Lichsu8 from '../../Images/Lichsu8.jpg';
import Lichsu9 from '../../Images/Lichsu9.jpg';
import Lichsu10 from '../../Images/Lichsu10.jpg';
import './HistoryPage.css';

const milestones = [
  {
    year: '1944',
    title: 'Thành lập Đội Việt Nam Tuyên truyền Giải phóng quân',
    desc: '22/12/1944: Thành lập Đội Việt Nam Tuyên truyền Giải phóng quân tại khu rừng Trần Hưng Đạo (Cao Bằng), gồm 34 chiến sĩ do đồng chí Võ Nguyên Giáp chỉ huy, tiền thân của Quân đội nhân dân Việt Nam.',
    image: Lichsu4,
    side: 'left',
  },
  {
    year: '1954',
    title: 'Chiến thắng Điện Biên Phủ',
    desc: '7/5/1954: Chiến thắng Điện Biên Phủ “lừng lẫy năm châu, chấn động địa cầu”, kết thúc 9 năm kháng chiến chống thực dân Pháp, đánh dấu sự sụp đổ của chủ nghĩa thực dân cũ.',
    image: Lichsu6,
    side: 'right',
  },
  {
    year: '1975',
    title: 'Chiến dịch Hồ Chí Minh toàn thắng',
    desc: '30/4/1975: Chiến dịch Hồ Chí Minh toàn thắng, giải phóng hoàn toàn miền Nam, thống nhất đất nước. Xe tăng quân giải phóng tiến vào Dinh Độc Lập, khép lại cuộc kháng chiến trường kỳ.',
    image: Lichsu7,
    side: 'left',
  },
  {
    year: '1975',
    title: 'Đại thắng mùa Xuân',
    desc: 'Tổng tiến công và nổi dậy mùa Xuân 1975 là đỉnh cao của cuộc kháng chiến chống Mỹ cứu nước. Toàn Đảng, toàn quân, toàn dân đồng lòng, non sông thu về một mối.',
    image: Lichsu8,
    side: 'right',
  },
  {
    year: '1979',
    title: 'Bảo vệ biên giới phía Bắc',
    desc: 'Tháng 2/1979: Quân và dân các tỉnh biên giới phía Bắc kiên cường chiến đấu bảo vệ toàn vẹn lãnh thổ, thể hiện ý chí quyết tâm sắt đá của dân tộc.',
    image: Lichsu9,
    side: 'left',
  },
  {
    year: '2024',
    title: 'Xây dựng quân đội hiện đại',
    desc: 'Kỷ niệm 80 năm thành lập, Quân đội nhân dân Việt Nam tiếp tục xây dựng theo hướng cách mạng, chính quy, tinh nhuệ, từng bước hiện đại, bảo vệ vững chắc Tổ quốc.',
    image: Lichsu10,
    side: 'right',
  },
];

const traditions = [
  {
    title: 'Trung với Đảng, hiếu với dân',
    desc: 'Truyền thống cao quý nhất, thể hiện lòng trung thành tuyệt đối với Đảng Cộng sản Việt Nam và tận tâm phục vụ nhân dân. Đây là nền tảng chính trị vững chắc, là kim chỉ nam hành động của mỗi cán bộ, chiến sĩ trong mọi hoàn cảnh.',
    image: Lichsu1,
  },
  {
    title: 'Chiến đấu anh dũng, chiến thắng vẻ vang',
    desc: 'Qua các cuộc kháng chiến trường kỳ chống thực dân Pháp, đế quốc Mỹ và bảo vệ biên giới, quân đội ta đã lập nên những chiến công hiển hách. Từ Điện Biên Phủ đến Đại thắng mùa Xuân 1975, mỗi trận đánh đều thể hiện tinh thần quyết chiến, quyết thắng.',
    image: Lichsu2,
  },
  {
    title: 'Kỷ luật tự giác, nghiêm minh',
    desc: 'Kỷ luật là sức mạnh của quân đội. Mỗi quân nhân tự giác chấp hành kỷ luật nghiêm minh, từ điều lệnh đội ngũ đến các nội quy, quy định. Kỷ luật là văn hóa ứng xử của người lính Cụ Hồ.',
    image: Lichsu3,
  },
  {
    title: 'Đoàn kết quân dân',
    desc: 'Quân đội từ nhân dân mà ra, vì nhân dân mà chiến đấu. Đoàn kết quân dân là nguồn sức mạnh vô địch, là bài học quý báu được đúc kết từ lịch sử ngàn năm dựng nước và giữ nước.',
    image: Lichsu5,
  },
  {
    title: 'Tự lực tự cường, sáng tạo phát triển',
    desc: 'Trong giai đoạn mới, Quân đội nhân dân Việt Nam phát huy truyền thống tự lực tự cường, đẩy mạnh nghiên cứu khoa học quân sự, làm chủ vũ khí trang bị hiện đại và không ngừng đổi mới phương thức huấn luyện.',
    image: Lichsu10,
  },
];

const historyImages = [Lichsu1, Lichsu2, Lichsu3, Lichsu4, Lichsu5, Lichsu6, Lichsu7, Lichsu8, Lichsu9, Lichsu10];

export default function HistoryPage() {
  const traditionsRailRef = useRef(null);
  const [galleryOffset, setGalleryOffset] = useState(0);

  const scrollTraditions = useCallback((direction) => {
    const rail = traditionsRailRef.current;
    if (!rail) return;
    const amount = Math.max(260, rail.clientWidth * 0.82);
    rail.scrollBy({ left: direction * amount, behavior: 'smooth' });
  }, []);

  const prevGallery = useCallback(() => {
    setGalleryOffset((prev) => (prev - 1 + historyImages.length) % historyImages.length);
  }, []);

  const nextGallery = useCallback(() => {
    setGalleryOffset((prev) => (prev + 1) % historyImages.length);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setGalleryOffset((prev) => (prev + 1) % historyImages.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="hp-page">
      {/* Hero Banner */}
      <div className="hp-hero" style={{ backgroundImage: `url(${Banner1})` }}>
        <div className="hp-hero__overlay">
          <h1 className="hp-hero__title">
            <span className="hp-hero__title-gold">LỊCH SỬ & TRUYỀN THỐNG</span>
          </h1>
          <p className="hp-hero__subtitle">QUÂN ĐỘI NHÂN DÂN VIỆT NAM - TRUNG VỚI ĐẢNG, HIẾU VỚI DÂN</p>
        </div>
      </div>

      {/* Timeline Section - Centered */}
      <section className="hp-timeline-section" id="timeline">
        <h2 className="hp-timeline-heading">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          Dòng thời gian lịch sử
        </h2>
        <div className="hp-timeline">
          <div className="hp-timeline__line" />
          {milestones.map((m, i) => (
            <div key={i} className={`hp-timeline__item hp-timeline__item--${m.side}`}>
              <div className="hp-timeline__year-badge">
                <span className="hp-timeline__year">{m.year}</span>
              </div>
              <div className="hp-timeline__node">
                <svg viewBox="0 0 24 24" fill="#f5d77a" xmlns="http://www.w3.org/2000/svg">
                  <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
                </svg>
              </div>
              <div className={`hp-timeline__card hp-timeline__card--${m.side}`}>
                <div className={`hp-timeline__arrow hp-timeline__arrow--${m.side}`} />
                <div className="hp-timeline__card-inner">
                  <div className="hp-timeline__card-img">
                    <img src={m.image} alt={m.title} />
                  </div>
                  <div className="hp-timeline__card-text">
                    <h3>{m.title}</h3>
                    <p>{m.desc}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Traditions - Featured cards style */}
      <section className="hp-section hp-section--alt" id="traditions">
        <div className="hp-featured-headline">
          <span className="hp-featured-headline__line" />
          <h2 className="hp-featured-headline__title">Truyền thống vẻ vang</h2>
          <span className="hp-featured-headline__line" />
        </div>
        <p className="hp-section__subtitle">80 năm xây dựng, chiến đấu và trưởng thành - Quân đội nhân dân Việt Nam luôn xứng đáng với niềm tin yêu của Đảng, Nhà nước và Nhân dân.</p>
        <div className="hp-traditions-head">
          <h3 className="hp-traditions-head__label">Bản tin truyền thống</h3>
          <div className="hp-traditions-controls">
            <button type="button" onClick={() => scrollTraditions(-1)} aria-label="Trượt trái">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
            </button>
            <button type="button" onClick={() => scrollTraditions(1)} aria-label="Trượt phải">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
            </button>
          </div>
        </div>
        <div className="hp-traditions-rail" ref={traditionsRailRef}>
          {traditions.map((t, i) => (
            <article key={i} className="hp-tradition-card hp-tradition-card--news">
              <div className="hp-tradition-card__img-wrap">
                <img src={t.image} alt={t.title} className="hp-tradition-card__img" />
              </div>
              <div className="hp-tradition-card__content">
                <h3>{t.title}</h3>
                <p>{t.desc}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="hp-tradition-quote">
          <blockquote>
            <p>&ldquo;Quân đội ta trung với Đảng, hiếu với dân, sẵn sàng chiến đấu hy sinh vì độc lập tự do của Tổ quốc, vì chủ nghĩa xã hội. Nhiệm vụ nào cũng hoàn thành, khó khăn nào cũng vượt qua, kẻ thù nào cũng đánh thắng.&rdquo;</p>
            <cite>- Chủ tịch Hồ Chí Minh -</cite>
          </blockquote>
        </div>
      </section>

      {/* Gallery */}
      <section className="hp-section" id="gallery">
        <div className="hp-gallery-headline">
          <span className="hp-gallery-headline__line" />
          <h2 className="hp-gallery-headline__title">Hình ảnh lịch sử</h2>
          <span className="hp-gallery-headline__line" />
        </div>
        <div className="hp-gallery-controls">
          <div className="hp-gallery-dots">
            {historyImages.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`hp-gallery-dot ${i === galleryOffset ? 'active' : ''}`}
                onClick={() => setGalleryOffset(i)}
                aria-label={`Hình lịch sử ${i + 1}`}
              />
            ))}
          </div>
          <div className="hp-gallery-nav-wrap">
            <button className="hp-gallery-nav" onClick={prevGallery} type="button" aria-label="Ảnh lịch sử trước">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
            </button>
            <button className="hp-gallery-nav" onClick={nextGallery} type="button" aria-label="Ảnh lịch sử tiếp theo">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
            </button>
          </div>
        </div>
        <div className="hp-gallery-track-wrap">
          <div className="hp-gallery-track" style={{ transform: `translateX(-${galleryOffset * 280}px)` }}>
            {[...historyImages, ...historyImages.slice(0, 4)].map((img, i) => (
              <img key={i} src={img} alt={`Hình ảnh lịch sử ${i + 1}`} loading="lazy" decoding="async" />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
