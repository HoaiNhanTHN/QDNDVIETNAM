import { useCallback, useRef, useState } from 'react';
import Hoatdong1 from '../../Images/Hoatdongquanngu1.jpg';
import Hoatdong2 from '../../Images/Hoatdongquanngu2.jpg';
import Hoatdong3 from '../../Images/Hoatdongquanngu3.jpg';
import Hoatdong4 from '../../Images/Hoatdongquanngu4.jpg';
import Hoatdong5 from '../../Images/Hoatdongquanngu5.jpg';
import Hoatdong6 from '../../Images/Hoatdongquanngu6.jpg';
import LoiThe from '../../Images/10Loithedanhdu.jpg';
import DieuKiluat from '../../Images/12Dieukiluat.jpg';
import './SoldierLifePage.css';

const scheduleSvgs = [
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>,
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/></svg>,
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>,
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z"/></svg>,
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>,
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/></svg>,
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="15" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/></svg>,
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>,
];

const dailySchedule = [
  { time: '05:30', activity: 'Báo thức, thể dục sáng' },
  { time: '06:30', activity: 'Vệ sinh cá nhân, ăn sáng' },
  { time: '07:30', activity: 'Học tập chính trị, chuyên môn' },
  { time: '10:00', activity: 'Huấn luyện quân sự' },
  { time: '11:30', activity: 'Ăn trưa, nghỉ ngơi' },
  { time: '14:00', activity: 'Huấn luyện chiều' },
  { time: '17:00', activity: 'Thể thao, rèn luyện thể lực' },
  { time: '18:00', activity: 'Ăn tối, sinh hoạt tự do' },
  { time: '19:30', activity: 'Xem tin tức, sinh hoạt văn hóa' },
  { time: '21:30', activity: 'Điểm danh, tắt đèn' },
];

const activities = [
  {
    title: 'Huấn luyện thể lực',
    desc: 'Rèn luyện thể lực hằng ngày với chạy bền, bơi lội, vượt vật cản và các bài kiểm tra thể chất định kỳ.',
    image: Hoatdong1,
  },
  {
    title: 'Sinh hoạt văn hóa',
    desc: 'Các hoạt động văn nghệ, thể thao, đọc sách và giao lưu giữa các đơn vị giúp chiến sĩ cân bằng sau giờ huấn luyện.',
    image: Hoatdong2,
  },
  {
    title: 'Rèn luyện kỹ năng',
    desc: 'Chiến sĩ được trang bị kỹ năng sinh tồn, kỹ năng sống tập thể, sơ cứu và kiến thức pháp luật quân đội.',
    image: Hoatdong3,
  },
  {
    title: 'Huấn luyện bắn súng',
    desc: 'Thực hành sử dụng các loại vũ khí, bắn đạn thật và nâng cao kỹ thuật chiến đấu trong nhiều tình huống.',
    image: Hoatdong4,
  },
  {
    title: 'Điều lệnh - đội ngũ',
    desc: 'Luyện tập đội hình, đội ngũ, điều lệnh nội vụ và tham gia các nghi lễ trang nghiêm của đơn vị.',
    image: Hoatdong5,
  },
  {
    title: 'Đoàn kết đồng đội',
    desc: 'Tinh thần đồng chí, đồng đội là sức mạnh cốt lõi giúp chiến sĩ vượt qua mọi thử thách trong huấn luyện và công tác.',
    image: Hoatdong6,
  },
];

const stories = [
  {
    name: 'Binh nhất Nguyễn Văn An',
    unit: 'Tiểu đoàn 3, Trung đoàn 141',
    quote: 'Quân đội đã giúp tôi trưởng thành hơn rất nhiều. Tôi học được tính kỷ luật, đoàn kết và tinh thần trách nhiệm.',
  },
  {
    name: 'Hạ sĩ Trần Minh Tuấn',
    unit: 'Đại đội 7, Tiểu đoàn Đặc công',
    quote: 'Những ngày huấn luyện gian khổ đã tôi luyện ý chí và bản lĩnh. Tôi tự hào được phục vụ trong quân đội.',
  },
  {
    name: 'Binh nhất Lê Thị Hạnh',
    unit: 'Trung đoàn Thông tin 205',
    quote: 'Là nữ quân nhân, tôi luôn nỗ lực không thua kém đồng đội nam. Quân đội không phân biệt, chỉ cần bạn cố gắng.',
  },
];

const loiThe = [
  '1. Trung thành với Tổ quốc, với nhân dân',
  '2. Nghiêm chỉnh chấp hành mệnh lệnh',
  '3. Sẵn sàng chiến đấu hy sinh',
  '4. Không đầu hàng, không bỏ chạy',
  '5. Kiên quyết bảo vệ tài sản của quân đội',
  '6. Giữ gìn bí mật quân sự',
  '7. Đoàn kết với đồng đội',
  '8. Kính trọng nhân dân',
  '9. Giữ vững kỷ luật quân đội',
  '10. Giữ gìn danh dự quân nhân',
];

export default function SoldierLifePage() {
  const [lightbox, setLightbox] = useState(null);
  const activitiesRailRef = useRef(null);

  const scrollActivities = useCallback((direction) => {
    const rail = activitiesRailRef.current;
    if (!rail) return;
    const amount = Math.max(280, rail.clientWidth * 0.85);
    rail.scrollBy({ left: direction * amount, behavior: 'smooth' });
  }, []);

  return (
    <div className="sl-page">
      {/* Hero */}
      <div className="sl-hero" style={{ backgroundImage: `url(${Hoatdong1})` }}>
        <div className="sl-hero__overlay">
          <div className="sl-hero__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>
          </div>
          <h1>Đời sống chiến sĩ</h1>
          <p>Khám phá cuộc sống huấn luyện, sinh hoạt và tình đồng đội trong quân ngũ</p>
        </div>
      </div>

      {/* Daily Schedule */}
      <section className="sl-section">
        <h2 className="sl-section__title">
          <svg className="sl-section__svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          Một ngày của chiến sĩ
        </h2>
        <div className="sl-schedule-timeline">
          <div className="sl-schedule-timeline__line" />
          {dailySchedule.map((item, i) => (
            <div key={i} className="sl-schedule-timeline__item">
              <span className="sl-schedule-timeline__time">{item.time}</span>
              <div className="sl-schedule-timeline__node">
                {scheduleSvgs[i]}
              </div>
              <span className="sl-schedule-timeline__activity">{item.activity}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Activities - Featured news style */}
      <section className="sl-section sl-section--gray">
        <div className="sl-featured-headline">
          <span className="sl-featured-headline__line" />
          <h2 className="sl-featured-headline__title">Hoạt động trong quân ngũ</h2>
          <span className="sl-featured-headline__line" />
        </div>
        <div className="sl-activities-head">
          <h3 className="sl-activities-head__label">Bản tin huấn luyện</h3>
          <div className="sl-activities-controls">
            <button type="button" onClick={() => scrollActivities(-1)} aria-label="Trượt trái">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
            </button>
            <button type="button" onClick={() => scrollActivities(1)} aria-label="Trượt phải">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
            </button>
          </div>
        </div>
        <div className="sl-activities" ref={activitiesRailRef}>
          {activities.map((act, i) => (
            <div key={i} className="sl-activity-card">
              <div className="sl-activity-card__img-wrap">
                <img src={act.image} alt={act.title} className="sl-activity-card__img" />
                <div className="sl-activity-card__overlay">
                  <span className="sl-activity-card__badge">0{i + 1}</span>
                </div>
              </div>
              <div className="sl-activity-card__body">
                <h3>{act.title}</h3>
                <p>{act.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 10 lời thề danh dự & 12 điều kỷ luật */}
      <section className="sl-section">
        <h2 className="sl-section__title">
          <svg className="sl-section__svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
          Lời thề danh dự & Kỷ luật Quân đội
        </h2>
        <p className="sl-oath-subtitle">
          Mỗi chiến sĩ khi nhập ngũ đều thực hiện nghi lễ tuyên thệ, cam kết giữ vững 10 lời thề danh dự của quân nhân và tuân thủ 12 điều kỷ luật.
        </p>
        <div className="sl-oath-grid">
          {/* 10 Loi th? */}
          <div className="sl-oath-card">
            <div className="sl-oath-card__img-wrap" onClick={() => setLightbox(LoiThe)}>
              <img src={LoiThe} alt="10 Lời thề danh dự" className="sl-oath-card__img" />
              <div className="sl-oath-card__zoom">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
              </div>
            </div>
            <div className="sl-oath-card__content">
              <h3>10 lời thề danh dự của Quân nhân</h3>
              <ul className="sl-oath-list">
                {loiThe.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
          {/* 12 điều kỷ luật */}
          <div className="sl-oath-card">
            <div className="sl-oath-card__img-wrap" onClick={() => setLightbox(DieuKiluat)}>
              <img src={DieuKiluat} alt="12 điều kỷ luật" className="sl-oath-card__img" />
              <div className="sl-oath-card__zoom">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
              </div>
            </div>
            <div className="sl-oath-card__content">
              <h3>12 điều kỷ luật khi chấp hành mệnh lệnh</h3>
              <p className="sl-oath-desc">
                12 điều kỷ luật là quy định cơ bản bắt buộc mỗi quân nhân phải chấp hành: tuyệt đối phục tùng mệnh lệnh cấp trên, giữ kỷ luật trong huấn luyện, chiến đấu, sinh hoạt và ứng xử đúng mực với nhân dân.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stories */}
      <section className="sl-section sl-section--gray">
        <h2 className="sl-section__title">
          <svg className="sl-section__svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
          Chia sẻ từ chiến sĩ
        </h2>
        <div className="sl-stories">
          {stories.map((s, i) => (
            <div key={i} className="sl-story-card">
              <div className="sl-story-card__avatar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <blockquote className="sl-story-card__quote">&ldquo;{s.quote}&rdquo;</blockquote>
              <p className="sl-story-card__name">{s.name}</p>
              <p className="sl-story-card__unit">{s.unit}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Lightbox */}
      {lightbox && (
        <div className="sl-lightbox" onClick={() => setLightbox(null)}>
          <div className="sl-lightbox__inner" onClick={e => e.stopPropagation()}>
            <button className="sl-lightbox__close" onClick={() => setLightbox(null)} aria-label="Close">&times;</button>
            <img src={lightbox} alt="" className="sl-lightbox__img" />
          </div>
        </div>
      )}
    </div>
  );
}
