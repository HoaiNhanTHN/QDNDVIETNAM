import { useEffect, useState } from 'react';
import Banner2 from '../../Images/Banner 2.png';
import Quankhuvn from '../../Images/Quankhuvn.png';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT } from '../../utils/systemSettings.js';
import './RecruitmentPage.css';

const RECRUITMENT_TRANSLATIONS = {
  'Tuyển sinh quân sự': 'Military Recruitment',
  'Thông tin tuyển sinh, chương trình đào tạo và quy trình nhập ngũ năm 2024-2025': 'Admissions info, training programs, and enlistment process for 2024-2025',
  'Thông tin nhanh': 'Quick facts',
  'Các mốc quan trọng giúp thí sinh nắm rõ kế hoạch tuyển sinh và nhập học.': 'Important milestones to help candidates understand the admission timeline.',
  'Chỉ tiêu tuyển sinh': 'Admissions quota',
  'Thông tin chỉ tiêu tuyển sinh các ngành học trong các trường quân đội (tham khảo).': 'Reference admissions quotas across military schools and programs.',
  'Loại hình': 'Type',
  'Chỉ tiêu': 'Quota',
  'Giới tính': 'Gender',
  'Độ tuổi': 'Age',
  'Học vấn': 'Education',
  'Hồ sơ đăng ký': 'Application documents',
  'Danh mục hồ sơ, thủ tục cần thiết để đăng ký tuyển sinh vào các trường quân đội.': 'Required documents and procedures for military school admission.',
  'Chương trình đào tạo': 'Training programs',
  'Trường đào tạo:': 'Training schools:',
  'Hệ thống trường quân đội': 'Military school system',
  'STT': 'No.',
  'Tên trường': 'School name',
  'Địa điểm': 'Location',
  'Loại hình đào tạo': 'Program type',
  'Quân khu Việt Nam': 'Vietnam military regions',
  'Bản đồ phân bố các quân khu trên lãnh thổ Việt Nam và hệ thống tổ chức quân sự theo vùng.': 'Map of military region distribution and organization by area.',
  'Hệ thống Quân khu': 'Military region system',
  'Quân đội Nhân dân Việt Nam được tổ chức thành 7 quân khu và Bộ Tư lệnh Thủ đô Hà Nội:': 'The Vietnam People\'s Army is organized into 7 military regions and the Hanoi Capital Command:',
  'Quy trình tuyển sinh': 'Admissions process',
  'Câu hỏi thường gặp': 'Frequently asked questions',
  'Tìm hiểu thông tin': 'Review information',
  'Chuẩn bị hồ sơ': 'Prepare documents',
  'Sơ tuyển tại địa phương': 'Local pre-screening',
  'Thi tuyển': 'Entrance exam',
  'Xét tuyển & Thông báo': 'Selection and notification',
  'Nhập học': 'Enrollment',
  'Tra cứu chỉ tiêu, điều kiện tại website Bộ Quốc phòng hoặc các trường quân đội.': 'Check quotas and requirements on the Ministry or military school websites.',
  'Hoàn tất hồ sơ theo danh mục quy định, xác nhận tại địa phương.': 'Complete required documents and local verification.',
  'Kiểm tra sức khỏe, thể lực, lý lịch tại cơ quan quân sự địa phương.': 'Health, fitness, and background checks at local military offices.',
  'Tham gia kỳ thi tốt nghiệp THPT quốc gia, đăng ký nguyện vọng vào trường quân đội.': 'Take the national exam and register military school preferences.',
  'Các trường xét tuyển và gửi giấy trúng tuyển về địa phương.': 'Schools evaluate applications and send admission notices locally.',
  'Trúng tuyển và nhập học tại trường quân sự được phân công.': 'Enroll at your assigned military school after admission.'
};

const quickFacts = [
  { label: 'Thời gian đăng ký', value: 'Tháng 3 - Tháng 5' },
  { label: 'Kỳ thi xét tuyển', value: 'Kỳ thi THPT Quốc gia' },
  { label: 'Thời gian nhập học', value: 'Tháng 9 hằng năm' },
  { label: 'Đơn vị tư vấn', value: 'Ban CHQS địa phương' },
];

const chiTieu = [
  { category: 'Sĩ quan chỉ huy', quantity: '~3.000', gender: 'Nam', age: '17-21 tuổi', education: 'Tốt nghiệp THPT' },
  { category: 'Sĩ quan kỹ thuật', quantity: '~2.500', gender: 'Nam/Nữ', age: '17-21 tuổi', education: 'Tốt nghiệp THPT' },
  { category: 'Quân y', quantity: '~800', gender: 'Nam/Nữ', age: '17-21 tuổi', education: 'Tốt nghiệp THPT (khối B)' },
  { category: 'Nghĩa vụ quân sự', quantity: 'Theo chỉ tiêu', gender: 'Nam', age: '18-25/27 tuổi', education: 'Theo luật định' },
  { category: 'Quân nhân chuyên nghiệp', quantity: '~1.500', gender: 'Nam/Nữ', age: '18-30 tuổi', education: 'Trung cấp trở lên' },
];

const hoSo = [
  { title: 'Đơn tình nguyện nhập ngũ', desc: 'Mẫu đơn theo quy định của Bộ Quốc phòng, có xác nhận của chính quyền địa phương.' },
  { title: 'Sơ yếu lý lịch', desc: 'Lý lịch tự khai có xác nhận của UBND xã/phường nơi cư trú.' },
  { title: 'Học bạ và bằng tốt nghiệp', desc: 'Bản sao công chứng học bạ THPT và bằng tốt nghiệp THPT.' },
  { title: 'Giấy khám sức khỏe', desc: 'Giấy chứng nhận đủ sức khỏe theo Thông tư liên tịch số 16/2016/TTLT-BYT-BQP.' },
  { title: 'Ảnh thẻ', desc: '06 ảnh chân dung 4x6cm và 02 ảnh 3x4cm (chụp trong vòng 6 tháng).' },
  { title: 'Giấy tờ ưu tiên (nếu có)', desc: 'Con thương binh, liệt sĩ, người dân tộc thiểu số hoặc các diện ưu tiên khác.' },
];

const programs = [
  {
    title: 'Sĩ quan chỉ huy',
    duration: '4 năm',
    requirement: 'Tốt nghiệp THPT, nam từ 17-21 tuổi',
    schools: ['Trường Sĩ quan Lục quân 1 (Hà Nội)', 'Trường Sĩ quan Lục quân 2 (TP.HCM)', 'Học viện Quân sự (Hà Nội)'],
    desc: 'Đào tạo sĩ quan chỉ huy cấp phân đội cho các quân chủng, binh chủng trong toàn quân.',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>,
  },
  {
    title: 'Sĩ quan kỹ thuật',
    duration: '4-5 năm',
    requirement: 'Tốt nghiệp THPT, điểm thi đại học đạt yêu cầu',
    schools: ['Học viện Kỹ thuật Quân sự (Hà Nội)', 'Học viện Hải quân (Khánh Hòa)', 'Học viện Phòng không - Không quân (Hà Nội)'],
    desc: 'Đào tạo sĩ quan kỹ thuật phục vụ nghiên cứu, vận hành và bảo dưỡng vũ khí trang bị hiện đại.',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>,
  },
  {
    title: 'Quân y',
    duration: '6 năm',
    requirement: 'Tốt nghiệp THPT, điểm thi khối B đạt yêu cầu',
    schools: ['Học viện Quân y (Hà Nội)', 'Bệnh viện Quân y 103', 'Bệnh viện Trung ương Quân đội 108'],
    desc: 'Đào tạo bác sĩ quân y phục vụ công tác chăm sóc sức khỏe bộ đội và nhân dân.',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>,
  },
  {
    title: 'Nghĩa vụ quân sự',
    duration: '24 tháng',
    requirement: 'Công dân nam 18-25 tuổi hoặc đến 27 tuổi theo quy định',
    schools: ['Các đơn vị huấn luyện trên toàn quốc'],
    desc: 'Thực hiện nghĩa vụ quân sự theo Luật Nghĩa vụ quân sự, được huấn luyện quân sự cơ bản và nâng cao.',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  },
];

const truongDaoTao = [
  { name: 'Học viện Quân sự', location: 'Hà Nội', type: 'Đào tạo sĩ quan chỉ huy chiến lược' },
  { name: 'Học viện Kỹ thuật Quân sự', location: 'Hà Nội', type: 'Kỹ thuật quân sự, CNTT' },
  { name: 'Trường Sĩ quan Lục quân 1', location: 'Hà Nội', type: 'Sĩ quan chỉ huy' },
  { name: 'Trường Sĩ quan Lục quân 2', location: 'TP.HCM', type: 'Sĩ quan chỉ huy' },
  { name: 'Học viện Hải quân', location: 'Khánh Hòa', type: 'Sĩ quan hải quân' },
  { name: 'Học viện Phòng không - Không quân', location: 'Hà Nội', type: 'Phòng không - Không quân' },
  { name: 'Học viện Quân y', location: 'Hà Nội', type: 'Bác sĩ quân y' },
  { name: 'Học viện Biên phòng', location: 'Hà Nội', type: 'Sĩ quan biên phòng' },
  { name: 'Trường Sĩ quan Thông tin', location: 'Nha Trang', type: 'Thông tin liên lạc' },
  { name: 'Trường Sĩ quan Công binh', location: 'Hà Nội', type: 'Công binh quân sự' },
];

const faqs = [
  { q: 'Điều kiện sức khỏe để tham gia quân đội?', a: 'Công dân phải đạt tiêu chuẩn sức khỏe theo quy định tại Thông tư liên tịch số 16/2016/TTLT-BYT-BQP, bao gồm thể lực, thị lực và tình trạng sức khỏe tổng quát.' },
  { q: 'Thời gian đăng ký tuyển sinh hằng năm?', a: 'Thông thường, thời gian đăng ký tuyển sinh vào các trường quân đội diễn ra từ tháng 3 đến tháng 5 hằng năm, đồng bộ với kỳ thi THPT quốc gia.' },
  { q: 'Chế độ đãi ngộ khi phục vụ trong quân đội?', a: 'Quân nhân được hưởng lương, phụ cấp, chế độ ăn ở, quân trang theo quy định; đồng thời có chính sách hỗ trợ sau xuất ngũ.' },
  { q: 'Có thể học liên thông sau khi hoàn thành nghĩa vụ?', a: 'Quân nhân hoàn thành nghĩa vụ quân sự xuất sắc được ưu tiên trong xét tuyển đại học, cao đẳng và được cộng điểm ưu tiên theo quy định.' },
  { q: 'Nữ giới có được tham gia quân đội không?', a: 'Có. Nữ giới có thể dự tuyển vào một số trường và ngành có chỉ tiêu nữ như Quân y, Kỹ thuật Quân sự, Thông tin liên lạc.' },
];

export default function RecruitmentPage() {
  const [openFaq, setOpenFaq] = useState(null);
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());

  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const t = (value) => (isEnglish ? (RECRUITMENT_TRANSLATIONS[value] || value) : value);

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

  return (
    <div className="rp-page">
      <div className="rp-hero" style={{ backgroundImage: `url(${Banner2})` }}>
        <div className="rp-hero__overlay">
          <div className="rp-hero__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 8 3 12 0v-5"/></svg>
          </div>
          <h1>{t('Tuyển sinh quân sự')}</h1>
          <p>{t('Thông tin tuyển sinh, chương trình đào tạo và quy trình nhập ngũ năm 2024-2025')}</p>
        </div>
      </div>

      <section className="rp-section">
        <h2 className="rp-section__title">
          <svg className="rp-section__svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 7v5l3 3"/></svg>
          {t('Thông tin nhanh')}
        </h2>
        <p className="rp-section__subtitle">{t('Các mốc quan trọng giúp thí sinh nắm rõ kế hoạch tuyển sinh và nhập học.')}</p>
        <div className="rp-highlights">
          {quickFacts.map((item, index) => (
            <article key={index} className="rp-highlight-card">
              <span className="rp-highlight-card__label">{item.label}</span>
              <strong className="rp-highlight-card__value">{item.value}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="rp-section">
        <h2 className="rp-section__title">
          <svg className="rp-section__svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
          {t('Chỉ tiêu tuyển sinh')}
        </h2>
        <p className="rp-section__subtitle">{t('Thông tin chỉ tiêu tuyển sinh các ngành học trong các trường quân đội (tham khảo).')}</p>
        <div className="rp-table-wrap">
          <table className="rp-table">
            <thead>
              <tr>
                <th>{t('Loại hình')}</th>
                <th>{t('Chỉ tiêu')}</th>
                <th>{t('Giới tính')}</th>
                <th>{t('Độ tuổi')}</th>
                <th>{t('Học vấn')}</th>
              </tr>
            </thead>
            <tbody>
              {chiTieu.map((ct, i) => (
                <tr key={i}>
                  <td><strong>{ct.category}</strong></td>
                  <td>{ct.quantity}</td>
                  <td>{ct.gender}</td>
                  <td>{ct.age}</td>
                  <td>{ct.education}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rp-section rp-section--gray">
        <h2 className="rp-section__title">
          <svg className="rp-section__svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          {t('Hồ sơ đăng ký')}
        </h2>
        <p className="rp-section__subtitle">{t('Danh mục hồ sơ, thủ tục cần thiết để đăng ký tuyển sinh vào các trường quân đội.')}</p>
        <div className="rp-docs-grid">
          {hoSo.map((doc, i) => (
            <div key={i} className="rp-doc-card">
              <div className="rp-doc-card__num">{String(i + 1).padStart(2, '0')}</div>
              <div className="rp-doc-card__body">
                <h3>{doc.title}</h3>
                <p>{doc.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rp-section">
        <h2 className="rp-section__title">
          <svg className="rp-section__svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 8 3 12 0v-5"/></svg>
          {t('Chương trình đào tạo')}
        </h2>
        <div className="rp-programs">
          {programs.map((prog, i) => (
            <div key={i} className="rp-program-card">
              <div className="rp-program-card__icon-wrap">{prog.icon}</div>
              <div className="rp-program-card__header">
                <h3>{prog.title}</h3>
                <span className="rp-program-card__duration">{prog.duration}</span>
              </div>
              <p className="rp-program-card__req">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14, verticalAlign: 'middle', marginRight: 4 }}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                {prog.requirement}
              </p>
              <p className="rp-program-card__desc">{prog.desc}</p>
              <div className="rp-program-card__schools">
                <strong>{t('Trường đào tạo:')}</strong>
                <ul>
                  {prog.schools.map((s, si) => <li key={si}>{s}</li>)}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rp-section rp-section--gray">
        <h2 className="rp-section__title">
          <svg className="rp-section__svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
          {t('Hệ thống trường quân đội')}
        </h2>
        <div className="rp-schools-table-wrap">
          <table className="rp-table rp-table--schools">
            <thead>
              <tr>
                <th>{t('STT')}</th>
                <th>{t('Tên trường')}</th>
                <th>{t('Địa điểm')}</th>
                <th>{t('Loại hình đào tạo')}</th>
              </tr>
            </thead>
            <tbody>
              {truongDaoTao.map((school, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td><strong>{school.name}</strong></td>
                  <td>{school.location}</td>
                  <td>{school.type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rp-section">
        <h2 className="rp-section__title">
          <svg className="rp-section__svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
          {t('Quân khu Việt Nam')}
        </h2>
        <p className="rp-section__subtitle">{t('Bản đồ phân bố các quân khu trên lãnh thổ Việt Nam và hệ thống tổ chức quân sự theo vùng.')}</p>
        <div className="rp-map-section">
          <div className="rp-map-img-wrap">
            <img src={Quankhuvn} alt="Bản đồ Quân khu Việt Nam" className="rp-map-img" />
          </div>
          <div className="rp-map-info">
            <h3>{t('Hệ thống Quân khu')}</h3>
            <p>{t('Quân đội Nhân dân Việt Nam được tổ chức thành 7 quân khu và Bộ Tư lệnh Thủ đô Hà Nội:')}</p>
            <ul className="rp-map-list">
              <li><strong>Quân khu 1:</strong> Các tỉnh phía Bắc (Thái Nguyên, Bắc Kạn, Cao Bằng...)</li>
              <li><strong>Quân khu 2:</strong> Tây Bắc (Sơn La, Lai Châu, Điện Biên, Lào Cai...)</li>
              <li><strong>Quân khu 3:</strong> Đồng bằng Bắc Bộ (Hải Phòng, Quảng Ninh, Nam Định...)</li>
              <li><strong>Quân khu 4:</strong> Bắc Trung Bộ (Nghệ An, Hà Tĩnh, Quảng Bình...)</li>
              <li><strong>Quân khu 5:</strong> Nam Trung Bộ (Đà Nẵng, Khánh Hòa, Bình Định...)</li>
              <li><strong>Quân khu 7:</strong> Đông Nam Bộ (TP.HCM, Bình Dương, Đồng Nai...)</li>
              <li><strong>Quân khu 9:</strong> Đồng bằng sông Cửu Long (Cần Thơ, An Giang, Kiên Giang...)</li>
              <li><strong>Bộ Tư lệnh Thủ đô:</strong> Hà Nội và các tỉnh lân cận</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="rp-section rp-section--gray">
        <h2 className="rp-section__title">
          <svg className="rp-section__svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          {t('Quy trình tuyển sinh')}
        </h2>
        <div className="rp-process">
          {[
            { step: 1, title: 'Tìm hiểu thông tin', desc: 'Tra cứu chỉ tiêu, điều kiện tại website Bộ Quốc phòng hoặc các trường quân đội.' },
            { step: 2, title: 'Chuẩn bị hồ sơ', desc: 'Hoàn tất hồ sơ theo danh mục quy định, xác nhận tại địa phương.' },
            { step: 3, title: 'Sơ tuyển tại địa phương', desc: 'Kiểm tra sức khỏe, thể lực, lý lịch tại cơ quan quân sự địa phương.' },
            { step: 4, title: 'Thi tuyển', desc: 'Tham gia kỳ thi tốt nghiệp THPT quốc gia, đăng ký nguyện vọng vào trường quân đội.' },
            { step: 5, title: 'Xét tuyển & Thông báo', desc: 'Các trường xét tuyển và gửi giấy trúng tuyển về địa phương.' },
            { step: 6, title: 'Nhập học', desc: 'Trúng tuyển và nhập học tại trường quân sự được phân công.' },
          ].map((item) => (
            <div key={item.step} className="rp-process__step">
              <div className="rp-process__number">{item.step}</div>
              <h3>{t(item.title)}</h3>
              <p>{t(item.desc)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rp-section">
        <h2 className="rp-section__title">
          <svg className="rp-section__svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          {t('Câu hỏi thường gặp')}
        </h2>
        <div className="rp-faqs">
          {faqs.map((faq, i) => (
            <div key={i} className={`rp-faq ${openFaq === i ? 'open' : ''}`}>
              <button className="rp-faq__question" onClick={() => setOpenFaq(openFaq === i ? null : i)} type="button">
                <span>{faq.q}</span>
                <svg className={`rp-faq__chevron ${openFaq === i ? 'rp-faq__chevron--open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              {openFaq === i && <div className="rp-faq__answer"><p>{faq.a}</p></div>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
