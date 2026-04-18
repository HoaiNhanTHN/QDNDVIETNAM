import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import ServiceRoleSummary from '../../components/profile/ServiceRoleSummary.jsx';
import './PortalPages.css';
import { Icon } from './portalIcons.jsx';

const FIELD_GROUPS = [
  {
    title: 'Lý lịch cơ bản',
    icon: 'profile',
    fields: ['full_name', 'service_number', 'date_of_birth', 'gender', 'id_number', 'marital_status', 'children_count', 'ethnicity', 'religion', 'nationality']
  },
  {
    title: 'Đơn vị & nhiệm vụ',
    icon: 'duty',
    fields: ['rank', 'unit', 'position', 'branch', 'status', 'readiness_level', 'enlistment_date', 'discharge_date', 'enlistment_status']
  },
  {
    title: 'Liên lạc & Địa chỉ',
    icon: 'notifications',
    fields: ['contact_phone', 'work_email', 'emergency_contact', 'street_number', 'ward', 'province', 'address']
  },
  {
    title: 'Hành chính & Hồ sơ',
    icon: 'requests',
    fields: ['social_security_number', 'tax_code', 'related_documents']
  },
  {
    title: 'Thể lực & Sức khỏe',
    icon: 'results',
    fields: ['height_cm', 'weight_kg', 'blood_type', 'health_classification', 'health_vision_left', 'health_vision_right', 'health_hearing', 'health_dental', 'health_chronic', 'health_allergy', 'health_surgical_history']
  },
  {
    title: 'Tài chính & Ngân hàng',
    icon: 'equipment',
    fields: ['starting_salary', 'current_salary', 'bank_account', 'bank_name']
  },
];

const FIELD_LABELS = {
  full_name: 'Họ và tên', service_number: 'Số hiệu quân nhân', date_of_birth: 'Ngày sinh',
  gender: 'Giới tính', id_number: 'Số CMND/CCCD', marital_status: 'Tình trạng hôn nhân',
  children_count: 'Số người con', ethnicity: 'Dân tộc', religion: 'Tôn giáo',
  nationality: 'Quốc tịch', rank: 'Cấp bậc', unit: 'Đơn vị', position: 'Chức vụ',
  branch: 'Binh chủng', readiness_level: 'Mức SSCĐ', status: 'Tình trạng công tác',
  enlistment_date: 'Ngày nhập ngũ', discharge_date: 'Ngày xuất ngũ', enlistment_status: 'Trạng thái nhập ngũ',
  height_cm: 'Chiều cao (cm)', weight_kg: 'Cân nặng (kg)', blood_type: 'Nhóm máu',
  health_classification: 'Phân loại sức khỏe', health_vision_left: 'Thị lực trái', health_vision_right: 'Thị lực phải',
  health_hearing: 'Thính lực', health_dental: 'Răng miệng',
  health_chronic: 'Bệnh mãn tính', health_allergy: 'Dị ứng', health_surgical_history: 'Tiền sử phẫu thuật',
  contact_phone: 'Số điện thoại', work_email: 'Email công việc', emergency_contact: 'Liên hệ khẩn cấp',
  street_number: 'Số nhà/Đường', ward: 'Phường/Xã', province: 'Tỉnh/Thành phố',
  address: 'Địa chỉ thường trú', social_security_number: 'Số BHXH', tax_code: 'Mã số thuế',
  related_documents: 'Hồ sơ liên quan', starting_salary: 'Lương khởi điểm',
  current_salary: 'Lương hiện tại', bank_account: 'Số tài khoản', bank_name: 'Ngân hàng',
};

const STATUS_LABELS = { active: 'Đang phục vụ', reserve: 'Dự bị', discharged: 'Đã xuất ngũ', suspended: 'Tạm ngừng', training: 'Đang huấn luyện' };
const DATE_FIELDS = new Set(['date_of_birth', 'enlistment_date', 'discharge_date']);
const FULL_WIDTH = new Set(['address', 'related_documents', 'health_chronic', 'health_allergy', 'health_surgical_history']);
function formatCurrency(v) {
  const n = Number(v);
  if (!n) return '—';
  return n.toLocaleString('vi-VN') + ' ₫';
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('vi-VN');
}

function calculateAge(dob) {
  if (!dob) return '—';
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age--;
  return age;
}

function calculateServiceYears(enlistDate) {
  if (!enlistDate) return '—';
  const start = new Date(enlistDate);
  const now = new Date();
  const years = ((now - start) / (365.25 * 24 * 60 * 60 * 1000)).toFixed(1);
  return years;
}

function personValue(value) {
  if (value === null || value === undefined || value === '') return 'Chưa cập nhật';
  return String(value);
}

function PortalPersonalInfoPage() {
  const { user } = useAuth();
  const [soldier, setSoldier] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await api.soldiers.myProfile();
        setSoldier(data);
      } catch {
        setSoldier(null);
      } finally {
        setLoading(false);
      }
    };
    if (user?.user_id) {
      loadProfile();
    } else {
      setLoading(false);
    }
  }, [user?.user_id]);

  const profile = soldier || user || {};
  const initials = (profile.full_name || 'U').charAt(0).toUpperCase();
  const familyInfo = profile.family_info && typeof profile.family_info === 'object' ? profile.family_info : null;
  const siblings = Array.isArray(familyInfo?.siblings) ? familyInfo.siblings.filter((item) => item?.name) : [];
  const children = Array.isArray(familyInfo?.children) ? familyInfo.children.filter((item) => item?.name) : [];
  const familyCards = [
    { key: 'father', title: 'Cha', person: familyInfo?.father },
    { key: 'mother', title: 'Mẹ', person: familyInfo?.mother },
    { key: 'spouse', title: profile.gender === 'Nữ' ? 'Chồng' : 'Vợ', person: familyInfo?.spouse },
  ].filter((item) => item.person?.name);

  const getFieldValue = (field) => {
    const val = profile[field];
    if (val === null || val === undefined || val === '') return '—';
    if (DATE_FIELDS.has(field)) return formatDate(val);
    if (field === 'starting_salary' || field === 'current_salary') return formatCurrency(val);
    if (field === 'status') return STATUS_LABELS[val] || val;
    if (Array.isArray(val)) return val.length ? val.join(', ') : '—';
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  };

  if (loading) return <div className="portal-page"><div className="portal-page__loading">Đang tải hồ sơ...</div></div>;

  return (
    <div className="portal-page">
      <div className="portal-page__header" style={{ marginBottom: 16 }}>
        <div>
          <h2 className="portal-page__title">Hồ sơ cá nhân</h2>
          <p className="portal-page__subtitle">Hồ sơ quân nhân đầy đủ và thông tin gia đình theo mẫu quản trị</p>
        </div>
      </div>

      {profile?.is_virtual_profile && (
        <div className="portal-page__section" style={{ marginBottom: 16 }}>
          <div className="portal-page__empty-state">
            <p>Tài khoản này chưa liên kết đầy đủ hồ sơ quân nhân trong dữ liệu quản lý. Một số trường sẽ tạm thời để trống.</p>
          </div>
        </div>
      )}

      <div className="pp-detail-header">
        <div className="pp-detail-avatar">
          {profile.soldier_photo ? <img src={profile.soldier_photo} alt={profile.full_name} /> : <span>{initials}</span>}
        </div>
        <div className="pp-detail-info">
          <h2 className="pp-detail-name">{profile.full_name || 'Chiến sĩ'}</h2>
          <p className="pp-detail-rank">{profile.rank || 'Quân nhân'} • {profile.unit || 'Chưa cập nhật'}</p>
          <p className="pp-detail-service-number">{profile.service_number || user?.user_id?.slice(0, 8)?.toUpperCase() || ''}</p>
          <div className="pp-detail-badges">
            <span className={`pp-detail-badge pp-detail-badge--${profile.status === 'active' ? 'success' : 'warning'}`}>
              {STATUS_LABELS[profile.status] || 'Đang phục vụ'}
            </span>
            {profile.readiness_level && <span className="pp-detail-badge pp-detail-badge--info">SSCĐ: {profile.readiness_level}</span>}
            {profile.health_classification && <span className="pp-detail-badge pp-detail-badge--info">SK: {profile.health_classification}</span>}
          </div>
        </div>
        <div className="pp-detail-quick-stats">
          {profile.date_of_birth && <div className="pp-detail-stat"><span className="pp-detail-stat-value">{calculateAge(profile.date_of_birth)}</span><span className="pp-detail-stat-label">Tuổi</span></div>}
          {profile.enlistment_date && <div className="pp-detail-stat"><span className="pp-detail-stat-value">{calculateServiceYears(profile.enlistment_date)}</span><span className="pp-detail-stat-label">Năm phục vụ</span></div>}
          {profile.current_salary && <div className="pp-detail-stat"><span className="pp-detail-stat-value">{formatCurrency(profile.current_salary)}</span><span className="pp-detail-stat-label">Lương hiện tại</span></div>}
        </div>
      </div>

      <div className="pp-form-groups">
        {FIELD_GROUPS.map((group) => (
          <div key={group.title} className="pp-form-group">
            <div className="pp-form-group-header">
              <span className="pp-form-group-icon"><Icon name={group.icon} size={18} /></span>
              <h4>{group.title}</h4>
            </div>
            <div className="pp-form-fields">
              {group.fields.map((field) => (
                <div key={field} className={`pp-form-field${FULL_WIDTH.has(field) ? ' pp-form-field--full' : ''}`}>
                  <label className="pp-form-label">{FIELD_LABELS[field] || field}</label>
                  <span className="pp-form-value">{getFieldValue(field)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
        <ServiceRoleSummary profile={profile} />
      </div>

      {(familyCards.length > 0 || siblings.length > 0 || children.length > 0) && (
        <div className="pp-extra-section">
          <div className="pp-extra-section-header">
            <Icon name="profile" size={18} />
            <h4>Thông tin gia đình</h4>
          </div>
          <div className="pp-family-section">
            {familyCards.map((member) => (
              <article key={member.key} className="pp-family-person">
                <div className="pp-family-person__head">
                  <h5 className="pp-family-person__label">{member.title}</h5>
                  <span className="pp-family-person__avatar" aria-hidden="true">
                    {(member.person.name || member.title).charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="pp-family-person__fields pp-family-person__fields--grid4">
                  <div className="pp-family-person__field pp-family-person__field--name">
                    <span className="pp-family-person__field-name">Họ và tên</span>
                    <strong>{personValue(member.person.name)}</strong>
                  </div>
                  <div className="pp-family-person__field">
                    <span className="pp-family-person__field-name">Năm sinh</span>
                    <span>{personValue(member.person.birth_year)}</span>
                  </div>
                  <div className="pp-family-person__field">
                    <span className="pp-family-person__field-name">Nguyên quán</span>
                    <span>{personValue(member.person.hometown)}</span>
                  </div>
                  <div className="pp-family-person__field">
                    <span className="pp-family-person__field-name">Nghề nghiệp</span>
                    <span>{personValue(member.person.occupation)}</span>
                  </div>
                </div>
              </article>
            ))}
            {siblings.length > 0 && (
              <article className="pp-family-person">
                <div className="pp-family-person__head">
                  <h5 className="pp-family-person__label">Anh chị em ruột</h5>
                  <span className="pp-family-person__count">{siblings.length}</span>
                </div>
                <div className="pp-family-list">
                  {siblings.map((person, index) => (
                    <div key={`${person.name}-${index}`} className="pp-family-list__item">
                      <div className="pp-family-person__fields pp-family-person__fields--grid5">
                        <div className="pp-family-person__field pp-family-person__field--name">
                          <span className="pp-family-person__field-name">Họ và tên</span>
                          <strong>{personValue(person.name)}</strong>
                        </div>
                        <div className="pp-family-person__field">
                          <span className="pp-family-person__field-name">Năm sinh</span>
                          <span>{personValue(person.birth_year)}</span>
                        </div>
                        <div className="pp-family-person__field">
                          <span className="pp-family-person__field-name">Nguyên quán</span>
                          <span>{personValue(person.hometown)}</span>
                        </div>
                        <div className="pp-family-person__field">
                          <span className="pp-family-person__field-name">Nghề nghiệp</span>
                          <span>{personValue(person.occupation)}</span>
                        </div>
                        <div className="pp-family-person__field">
                          <span className="pp-family-person__field-name">Mối quan hệ</span>
                          <span>{personValue(person.relationship)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            )}
            {children.length > 0 && (
              <article className="pp-family-person">
                <div className="pp-family-person__head">
                  <h5 className="pp-family-person__label">Con cái</h5>
                  <span className="pp-family-person__count">{children.length}</span>
                </div>
                <div className="pp-family-list">
                  {children.map((person, index) => (
                    <div key={`${person.name}-${index}`} className="pp-family-list__item">
                      <div className="pp-family-person__fields pp-family-person__fields--grid4">
                        <div className="pp-family-person__field pp-family-person__field--name">
                          <span className="pp-family-person__field-name">Họ và tên</span>
                          <strong>{personValue(person.name)}</strong>
                        </div>
                        <div className="pp-family-person__field">
                          <span className="pp-family-person__field-name">Năm sinh</span>
                          <span>{personValue(person.birth_year)}</span>
                        </div>
                        <div className="pp-family-person__field">
                          <span className="pp-family-person__field-name">Nguyên quán</span>
                          <span>{personValue(person.hometown)}</span>
                        </div>
                        <div className="pp-family-person__field">
                          <span className="pp-family-person__field-name">Nghề nghiệp</span>
                          <span>{personValue(person.occupation)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            )}
          </div>
        </div>
      )}

      {profile.training_schedule?.length > 0 && (
        <div className="pp-extra-section">
          <div className="pp-extra-section-header">
            <Icon name="calendar" size={18} />
            <h4>Lịch huấn luyện</h4>
          </div>
          <div className="pp-mini-list">
            {profile.training_schedule.map((item) => (
              <div key={item.schedule_id} className="pp-mini-list-item">
                <div className="pp-mini-list-main">
                  <strong>{item.training_type}</strong>
                  <span>{formatDate(item.training_date)} • {item.location || 'N/A'}</span>
                </div>
                {item.result_score && <span className={`portal-page__badge portal-page__badge--${item.result_score >= 80 ? 'success' : item.result_score >= 60 ? 'warning' : 'danger'}`}>{item.result_score} điểm</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {profile.skills?.length > 0 && (
        <div className="pp-extra-section">
          <div className="pp-extra-section-header">
            <Icon name="results" size={18} />
            <h4>Kỹ năng chuyên môn</h4>
          </div>
          <div className="pp-tags">
            {profile.skills.map((skill) => (
              <span key={skill.skill_id} className="pp-tag">
                {skill.name}
                <span className="pp-tag-level">({skill.level})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {profile.certifications?.length > 0 && (
        <div className="pp-extra-section">
          <div className="pp-extra-section-header">
            <Icon name="security" size={18} />
            <h4>Chứng chỉ & Bằng cấp</h4>
          </div>
          <div className="pp-mini-list">
            {profile.certifications.map((certification) => (
              <div key={certification.certification_id} className="pp-mini-list-item">
                <div className="pp-mini-list-main">
                  <strong>{certification.title}</strong>
                  <span>{certification.issued_by || 'N/A'} • {formatDate(certification.issued_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}

export default PortalPersonalInfoPage;
