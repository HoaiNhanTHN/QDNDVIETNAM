import { useState } from 'react';
import Banner2 from '../../Images/Banner 2.png';
import Khitai2 from '../../Images/Khitai2.jpg';
import Khitai3 from '../../Images/Khitai3.webp';
import Khitai4 from '../../Images/Khitai4.jpg';
import Khitai5 from '../../Images/Khitai5.jpg';
import Khitai6 from '../../Images/Khitai6.webp';
import Khitai7 from '../../Images/Khitai7.jpg';
import Khitai8 from '../../Images/Khitai8.jpg';
import Khitai9 from '../../Images/Khitai9.webp';
import Khitai10 from '../../Images/Khitai10.webp';
import Khitai11 from '../../Images/Khitai11.webp';
import Khitai12 from '../../Images/Khitai12.png';
import Khitai13 from '../../Images/Khitai13.webp';
import Khitai14 from '../../Images/Khitai14.jpg';
import './EquipmentShowcasePage.css';

const catIcons = {
  'Xe tăng & Thiết giáp': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="12" width="22" height="6" rx="2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M5 12V8a2 2 0 012-2h6l4 4v2"/></svg>
  ),
  'Không quân': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>
  ),
  'Hải quân': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20c2-1 4-2 6-2s4 1 6 2 4 2 6 2"/><path d="M2 16c2-1 4-2 6-2s4 1 6 2 4 2 6 2"/><path d="M12 4v8"/><path d="M8 8l4-4 4 4"/></svg>
  ),
  'Phòng không': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="3"/></svg>
  ),
};

const categories = [
  {
    name: 'Xe tăng & Thiết giáp',
    items: [
      { name: 'Xe tăng T-90S/SK', origin: 'Nga', status: 'Đang phục vụ', desc: 'Xe tăng chiến đấu chủ lực thế hệ 3, được trang bị hệ thống phòng vệ chủ động và pháo nòng trơn 125mm.', image: Khitai3 },
      { name: 'Xe tăng T-54/55', origin: 'Liên Xô', status: 'Đang phục vụ', desc: 'Xe tăng chiến đấu chủ lực, đã qua nhiều lần nâng cấp hiện đại hóa.', image: Khitai4 },
      { name: 'Xe bọc thép BTR-152', origin: 'Liên Xô', status: 'Dự bị', desc: 'Xe bọc thép chở quân bánh lốp, phục vụ vận chuyển bộ binh.', image: Khitai5 },
    ],
  },
  {
    name: 'Không quân',
    items: [
      { name: 'Tiêm kích Su-30MK2', origin: 'Nga', status: 'Đang phục vụ', desc: 'Máy bay tiêm kích đa năng hai chỗ ngồi, khả năng tác chiến không đối không và không đối đất.', image: Khitai6 },
      { name: 'Trực thăng Mi-17', origin: 'Nga', status: 'Đang phục vụ', desc: 'Trực thăng vận tải quân sự đa dụng, khả năng hoạt động trong mọi điều kiện thời tiết.', image: Khitai7 },
      { name: 'Su-22M4', origin: 'Liên Xô', status: 'Đang phục vụ', desc: 'Máy bay cường kích cánh cụp cánh xòe, chuyên tấn công mặt đất.', image: Khitai8 },
    ],
  },
  {
    name: 'Hải quân',
    items: [
      { name: 'Tàu ngầm Kilo 636', origin: 'Nga', status: 'Đang phục vụ', desc: 'Tàu ngầm diesel-điện lớp Kilo, được mệnh danh "Hố đen đại dương" nhờ khả năng hoạt động im lặng.', image: Khitai9 },
      { name: 'Tàu hộ vệ tên lửa Gepard 3.9', origin: 'Nga', status: 'Đang phục vụ', desc: 'Tàu hộ vệ tên lửa đa năng, trang bị hệ thống vũ khí hiện đại.', image: Khitai10 },
      { name: 'Tàu tên lửa Molniya', origin: 'Nga/VN', status: 'Đang phục vụ', desc: 'Tàu tên lửa tấn công nhanh, đóng tại Việt Nam theo chuyển giao công nghệ.', image: Khitai11 },
    ],
  },
  {
    name: 'Phòng không',
    items: [
      { name: 'Tên lửa S-300PMU1', origin: 'Nga', status: 'Đang phục vụ', desc: 'Hệ thống tên lửa phòng không tầm xa, khả năng đánh chặn mục tiêu ở độ cao lớn.', image: Khitai12 },
      { name: 'SPYDER', origin: 'Israel', status: 'Đang phục vụ', desc: 'Hệ thống tên lửa phòng không tầm ngắn-trung, phản ứng nhanh.', image: Khitai13 },
      { name: 'Pháo phòng không ZSU-23-4', origin: 'Liên Xô', status: 'Đang phục vụ', desc: 'Pháo phòng không tự hành bốn nòng 23mm, bảo vệ tầm thấp.', image: Khitai14 },
    ],
  },
];

const statusColors = {
  'Đang phục vụ': '#2d5a1e',
  'Dự bị': '#c8a84e',
};

export default function EquipmentShowcasePage() {
  const [activeTab, setActiveTab] = useState(0);
  const [selectedItem, setSelectedItem] = useState(null);

  return (
    <div className="ep-page">
      {/* Hero */}
      <div className="ep-hero" style={{ backgroundImage: `url(${Khitai2})` }}>
        <div className="ep-hero__overlay">
          <div className="ep-hero__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </div>
          <h1>Trang bị & Khí tài</h1>
          <p>Giới thiệu các loại vũ khí, khí tài quân sự hiện đại của Quân đội nhân dân Việt Nam</p>
        </div>
      </div>

      {/* Category Tabs */}
      <section className="ep-section">
        <div className="ep-section__inner">
          <div className="ep-tabs">
            {categories.map((cat, i) => (
              <button
                key={i}
                className={`ep-tab ${activeTab === i ? 'ep-tab--active' : ''}`}
                onClick={() => { setActiveTab(i); setSelectedItem(null); }}
                type="button"
              >
                <span className="ep-tab__icon">{catIcons[cat.name]}</span>
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          <div className="ep-items-grid">
            {categories[activeTab].items.map((item, ii) => (
              <div
                key={ii}
                className={`ep-item-card ${selectedItem === ii ? 'ep-item-card--selected' : ''}`}
                onClick={() => setSelectedItem(selectedItem === ii ? null : ii)}
              >
                {item.image && (
                  <div className="ep-item-card__img-wrap">
                    <img src={item.image} alt={item.name} className="ep-item-card__img" />
                    <div className="ep-item-card__img-overlay">
                      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
                    </div>
                  </div>
                )}
                <div className="ep-item-card__body">
                  <div className="ep-item-card__header">
                    <h3>{item.name}</h3>
                    <span className="ep-item-card__badge" style={{ background: statusColors[item.status] || '#666' }}>
                      {item.status}
                    </span>
                  </div>
                  <p className="ep-item-card__origin">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14,verticalAlign:'middle',marginRight:4}}><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>
                    Xuất xứ: <strong>{item.origin}</strong>
                  </p>
                  <p className="ep-item-card__desc">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Detail panel when item selected */}
          {selectedItem !== null && categories[activeTab].items[selectedItem] && (
            <div className="ep-detail-panel">
              <div className="ep-detail-panel__img">
                <img src={categories[activeTab].items[selectedItem].image} alt={categories[activeTab].items[selectedItem].name} />
              </div>
              <div className="ep-detail-panel__info">
                <h3>{categories[activeTab].items[selectedItem].name}</h3>
                <div className="ep-detail-panel__meta">
                  <span className="ep-detail-panel__badge" style={{ background: statusColors[categories[activeTab].items[selectedItem].status] }}>
                    {categories[activeTab].items[selectedItem].status}
                  </span>
                  <span>Xuất xứ: {categories[activeTab].items[selectedItem].origin}</span>
                </div>
                <p>{categories[activeTab].items[selectedItem].desc}</p>
                <div className="ep-detail-panel__specs">
                  <h4>Thông tin tham khảo</h4>
                  <ul>
                    <li>Loại: {categories[activeTab].name}</li>
                    <li>Xuất xứ: {categories[activeTab].items[selectedItem].origin}</li>
                    <li>Trạng thái: {categories[activeTab].items[selectedItem].status}</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
      {/* Introduction */}
      <section className="ep-intro">
        <div className="ep-intro__inner">
          <h2>Sức mạnh Quốc phòng Việt Nam</h2>
          <p>Quân đội nhân dân Việt Nam đang từng bước hiện đại hóa lực lượng với các hệ thống vũ khí, khí tài tiên tiến, đáp ứng yêu cầu bảo vệ Tổ quốc trong tình hình mới. Dưới đây là một số trang bị quân sự tiêu biểu đang được sử dụng.</p>
        </div>
      </section>
    </div>
  );
}
