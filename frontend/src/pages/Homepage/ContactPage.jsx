import { useState } from 'react';
import Banner3 from '../../Images/Banner 3.jpg';
import ZaloLogo from '../../Images/zalo.png';
import { api } from '../../services/api.js';
import './ContactPage.css';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      await api.contact.submit(form);
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 4000);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (error) {
      setSubmitError(error?.message || 'Gửi liên hệ thất bại. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cp-page">
      {/* Hero */}
      <section className="cp-hero" style={{ backgroundImage: `url(${Banner3})` }}>
        <div className="cp-hero__overlay">
          <div className="cp-hero__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/></svg>
          </div>
          <h1>LIÊN HỆ</h1>
          <p>Kênh liên lạc chính thức với cơ quan quân đội</p>
        </div>
      </section>

      <div className="cp-body">
        {/* Info Cards */}
        <section className="cp-info-row">
          {[
            { svg: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>, title: 'Địa chỉ', lines: ['Số 7 Nguyễn Tri Phương', 'Quận Ba Đình, Hà Nội'] },
            { svg: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/></svg>, title: 'Điện thoại', lines: ['Tổng đài: 069.123.456', 'Hotline: 1800.599.920'] },
            { svg: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>, title: 'Email', lines: ['lienhe@quandoivn.vn', 'hotro@quandoivn.vn'] },
            { svg: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>, title: 'Giờ làm việc', lines: ['Thứ 2 – Thứ 6: 7:30 – 17:00', 'Thứ 7: 8:00 – 12:00'] },
          ].map((c, i) => (
            <div key={i} className="cp-info-card">
              <span className="cp-info-card__icon">{c.svg}</span>
              <h3>{c.title}</h3>
              {c.lines.map((l, j) => <p key={j}>{l}</p>)}
            </div>
          ))}
        </section>

        {/* Main */}
        <div className="cp-main">
          {/* Form */}
          <div className="cp-form-wrap">
            <h2>Gửi thông tin liên hệ</h2>
            <p className="cp-form-desc">Vui lòng điền đầy đủ thông tin, chúng tôi sẽ phản hồi trong thời gian sớm nhất.</p>

            {submitted && <div className="cp-success">Thông tin đã được gửi thành công! Chúng tôi sẽ liên hệ lại sớm.</div>}
            {submitError && <div className="cp-success" style={{ background: '#fff1f2', borderColor: '#fecdd3', color: '#be123c' }}>{submitError}</div>}

            <form onSubmit={handleSubmit} className="cp-form">
              <div className="cp-form__row">
                <div className="cp-form__group">
                  <label>Họ và tên <span>*</span></label>
                  <input name="name" value={form.name} onChange={handleChange} required placeholder="Nhập họ và tên" />
                </div>
                <div className="cp-form__group">
                  <label>Email <span>*</span></label>
                  <input name="email" type="email" value={form.email} onChange={handleChange} required placeholder="Nhập email" />
                </div>
              </div>
              <div className="cp-form__row">
                <div className="cp-form__group">
                  <label>Số điện thoại</label>
                  <input name="phone" value={form.phone} onChange={handleChange} placeholder="Nhập số điện thoại" />
                </div>
                <div className="cp-form__group">
                  <label>Chủ đề <span>*</span></label>
                  <select name="subject" value={form.subject} onChange={handleChange} required>
                    <option value="">-- Chọn chủ đề --</option>
                    <option value="tuyen-sinh">Tuyển sinh quân sự</option>
                    <option value="ho-tro">Hỗ trợ kỹ thuật</option>
                    <option value="gop-y">Góp ý / Phản ánh</option>
                    <option value="khac">Khác</option>
                  </select>
                </div>
              </div>
              <div className="cp-form__group cp-form__group--full">
                <label>Nội dung <span>*</span></label>
                <textarea name="message" value={form.message} onChange={handleChange} required rows={5} placeholder="Nhập nội dung liên hệ..." />
              </div>
              <button type="submit" className="cp-form__submit" disabled={submitting}>{submitting ? 'Đang gửi...' : 'Gửi liên hệ'}</button>
            </form>
          </div>

          {/* Sidebar */}
          <aside className="cp-sidebar">
            <div className="cp-sidebar__box">
              <h3>Đường dây nóng</h3>
              <p className="cp-hotline">1800 599 920</p>
              <p>Miễn phí cuộc gọi, hoạt động 24/7</p>
            </div>
            <div className="cp-sidebar__box">
              <h3>Mạng xã hội</h3>
              <div className="cp-social-links">
                <a href="https://www.facebook.com/QuanDoiNhanDanVietNam" target="_blank" rel="noopener noreferrer" className="cp-social cp-social--fb">
                  <svg className="cp-social__icon" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                  Facebook
                </a>
                <a href="https://www.youtube.com/@QuanDoiNhanDan" target="_blank" rel="noopener noreferrer" className="cp-social cp-social--yt">
                  <svg className="cp-social__icon" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                  Youtube
                </a>
                <a href="https://zalo.me/quandoinhandan" target="_blank" rel="noopener noreferrer" className="cp-social cp-social--zl">
                  <img className="cp-social__icon cp-social__icon--image" src={ZaloLogo} alt="Zalo" loading="lazy" />
                  Zalo OA
                </a>
              </div>
            </div>
            <div className="cp-sidebar__box">
              <h3>FAQ nhanh</h3>
              <ul className="cp-faq-list">
                <li>Thời gian phản hồi: 1-3 ngày làm việc</li>
                <li>Hỗ trợ qua hotline 24/7</li>
                <li>Gửi đơn trực tiếp tại phòng tiếp dân</li>
              </ul>
            </div>
          </aside>
        </div>

        {/* Map - Google Maps embed */}
        <section className="cp-map">
          <h2>Bản đồ</h2>
          <div className="cp-map__frame">
            <iframe
              title="Bộ Quốc Phòng - Số 7 Nguyễn Tri Phương, Ba Đình, Hà Nội"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3723.863!2d105.8184!3d21.0340!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135ab5c22222221%3A0x4b4b4b4b4b4b4b4b!2zU-G7kSA3IE5ndXnhu4VuIFRyaSBQaMaw4bqhbmcsIEJhIMSQw6xuaCwgSMOgIE7hu5lp!5e0!3m2!1svi!2svn!4v1700000000000!5m2!1svi!2svn"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
