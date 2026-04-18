import React, { useMemo, useState, useEffect } from 'react';
import { api } from '../../services/api';
import ViDatePicker from '../../components/ViDatePicker.jsx';

const VIOLATION_OPTIONS = ['Vi phạm giờ giấc', 'Vi phạm quy trình trực', 'Báo cáo chậm', 'Vi phạm nội vụ'];
const ACTION_OPTIONS = ['Khiển trách', 'Cảnh cáo', 'Phê bình trước đơn vị', 'Hạ mức thi đua'];
const LEVEL_OPTIONS = ['Tiểu đội', 'Trung đội', 'Đại đội', 'Tiểu đoàn', 'Trung đoàn'];
const ISSUED_BY_OPTIONS = ['Hội đồng kỷ luật', 'Chỉ huy tiểu đoàn', 'Chỉ huy trung đoàn', 'Bộ tư lệnh'];

function serializeApplyStatuses(statuses) {
  const values = Array.isArray(statuses) ? statuses.map((item) => String(item || '').toLowerCase()) : [];
  const hasApproved = values.includes('approved');
  const hasExecuted = values.includes('executed');
  if (hasApproved && hasExecuted) return 'approved_executed';
  if (hasApproved) return 'approved_only';
  if (hasExecuted) return 'executed_only';
  return 'approved_executed';
}

function deserializeApplyStatuses(mode) {
  if (mode === 'approved_only') return ['approved'];
  if (mode === 'executed_only') return ['executed'];
  return ['approved', 'executed'];
}

function normalizeText(value) {
  return String(value || '').trim().toLowerCase();
}

export default function DisciplinePanel({
  disciplineFilters,
  setDisciplineFilters,
  disciplineForm,
  setDisciplineForm,
  disciplineEditingId,
  setDisciplineEditingId,
  disciplineLoading,
  disciplineRecords,
  disciplinePage,
  disciplineTotalPages,
  disciplineTotal,
  disciplineExporting,
  soldiers,
  availableUnits,
  unitLookupLoading,
  soldierNameById,
  loadDisciplinaryRecords,
  handleSaveDiscipline,
  handleDeleteDiscipline,
  handleDisciplineSort,
  handleDisciplineExportCsv,
  handleCreateDisciplineSamples,
  disciplineSampleLoading,
  DISCIPLINE_FORM_INITIAL,
  Icons,
  formatDate
}) {
  const [showFilterPanel, setShowFilterPanel] = useState(false);

  const [localKeyword, setLocalKeyword] = useState(String(disciplineFilters.keyword || ''));
  const [previewPayload, setPreviewPayload] = useState({ impacted_count: 0, impacted_soldiers: [] });
  const statusViMap = {
    pending: 'Chờ duyệt',
    approved: 'Đã duyệt',
    executed: 'Đã thi hành',
    revoked: 'Đã hủy'
  };

  useEffect(() => {
    const t = setTimeout(() => {
      if (localKeyword !== String(disciplineFilters.keyword || '')) {
        setDisciplineFilters((prev) => ({ ...prev, keyword: localKeyword }));
      }
    }, 350);
    return () => clearTimeout(t);
  }, [localKeyword]);

  useEffect(() => {
    let mounted = true;
    const q = {
      target_type: disciplineForm.target_type || 'individual',
      target_unit: disciplineForm.target_unit || '',
      target_soldier_id: disciplineForm.target_soldier_id || disciplineForm.soldier_id || ''
    };
    api.soldiers.previewDisciplineTargets(q).then((r) => {
      if (mounted && r) setPreviewPayload(r);
    }).catch(() => {});
    return () => { mounted = false; };
  }, [disciplineForm.target_type, disciplineForm.target_unit, disciplineForm.target_soldier_id, disciplineForm.soldier_id]);

  const summary = useMemo(() => {
    const byStatus = disciplineRecords.reduce((acc, item) => {
      const key = String(item?.status || 'pending').toLowerCase();
      const viKey = statusViMap[key] || key;
      acc[viKey] = (acc[viKey] || 0) + 1;
      return acc;
    }, {});
    return {
      total: disciplineTotal,
      pending: byStatus['Chờ duyệt'] || 0,
      approved: byStatus['Đã duyệt'] || 0,
      executed: byStatus['Đã thi hành'] || 0,
      revoked: byStatus['Đã hủy'] || 0
    };
  }, [disciplineRecords, disciplineTotal]);

  const activeFilterCount = useMemo(() => {
    let total = 0;
    if (String(disciplineFilters.target_type || 'all') !== 'all') total += 1;
    if (String(disciplineFilters.soldier_id || '').trim()) total += 1;
    if (String(disciplineFilters.target_unit || '').trim()) total += 1;
    if (String(disciplineFilters.keyword || '').trim()) total += 1;
    if (String(disciplineFilters.violation_type || '').trim()) total += 1;
    if (String(disciplineFilters.status || 'all') !== 'all') total += 1;
    if (String(disciplineFilters.decision_from || '').trim()) total += 1;
    if (String(disciplineFilters.decision_to || '').trim()) total += 1;
    return total;
  }, [disciplineFilters]);

  const formTargetType = String(disciplineForm.target_type || 'individual').toLowerCase();
  const impactedSoldiers = useMemo(() => {
    if (previewPayload && Array.isArray(previewPayload.impacted_soldiers) && previewPayload.impacted_soldiers.length) {
      return previewPayload.impacted_soldiers;
    }
    if (formTargetType === 'unit') {
      const unitName = normalizeText(disciplineForm.target_unit);
      if (!unitName) return [];
      return soldiers.filter((item) => normalizeText(item.unit) === unitName);
    }
    const soldierId = String(disciplineForm.target_soldier_id || disciplineForm.soldier_id || '').trim();
    if (!soldierId) return [];
    const found = soldiers.find((item) => String(item.soldier_id) === soldierId);
    return found ? [found] : [];
  }, [formTargetType, disciplineForm.target_unit, disciplineForm.target_soldier_id, disciplineForm.soldier_id, soldiers, previewPayload]);

  const targetInvalid = (formTargetType === 'individual' && !String(disciplineForm.target_soldier_id || disciplineForm.soldier_id || '').trim())
    || (formTargetType === 'unit' && !String(disciplineForm.target_unit || '').trim());

  const estimatedImpact = useMemo(() => {
    if (!disciplineForm.payroll_impact_enabled || !impactedSoldiers.length) return 0;
    const calcType = String(disciplineForm.payroll_impact_calc_type || 'fixed_amount');
    const value = Number(disciplineForm.payroll_impact_value ?? disciplineForm.payroll_impact_amount ?? 0);
    if (!Number.isFinite(value) || value <= 0) return 0;
    if (calcType === 'percent_base') {
      return impactedSoldiers.reduce((sum, soldier) => {
        const base = Number(soldier.current_salary || soldier.starting_salary || 0);
        return sum + Math.round((base * value) / 100);
      }, 0);
    }
    return Math.round(value) * impactedSoldiers.length;
  }, [disciplineForm, impactedSoldiers]);

  const resetFilters = () => {
    const reset = {
      target_type: 'all',
      target_unit: '',
      soldier_id: '',
      keyword: '',
      violation_type: '',
      status: 'all',
      decision_from: '',
      decision_to: '',
      sortBy: 'decision_date',
      sortOrder: 'desc'
    };
    setDisciplineFilters(reset);
    loadDisciplinaryRecords(reset, 1);
  };

  return (
    <div className="sm-section-content">
      <div className="sm-records-panel sm-records-panel--discipline">
        <div className="sm-record-summary-grid">
          <div className="sm-record-summary-card">
            <span>Tổng hồ sơ</span>
            <strong>{summary.total}</strong>
          </div>
          <div className="sm-record-summary-card sm-record-summary-card--pending">
            <span>Chờ duyệt</span>
            <strong>{summary.pending}</strong>
          </div>
          <div className="sm-record-summary-card sm-record-summary-card--approved">
            <span>Đã duyệt</span>
            <strong>{summary.approved}</strong>
          </div>
          <div className="sm-record-summary-card sm-record-summary-card--executed">
            <span>Đã thi hành</span>
            <strong>{summary.executed}</strong>
          </div>
        </div>

        <section className="sm-filter-panel" aria-label="Bộ lọc kỷ luật">
          <header className="sm-filter-panel__header">
            <div className="sm-filter-panel__title-wrap">
              <h3>Bộ lọc dữ liệu</h3>
              <span className="sm-filter-panel__badge">{activeFilterCount} điều kiện</span>
            </div>
            <div className="sm-filter-panel__actions">
              <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={() => setShowFilterPanel((prev) => !prev)}>
                <span className="sm-btn__icon">{Icons.filter}</span>
                {showFilterPanel ? 'Ẩn bộ lọc' : 'Hiện bộ lọc'}
              </button>
              <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={() => loadDisciplinaryRecords(disciplineFilters, 1)}>
                <span className="sm-btn__icon">{Icons.search}</span>
                Áp dụng lọc
              </button>
              <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={resetFilters}>
                <span className="sm-btn__icon">{Icons.x}</span>
                Xóa lọc
              </button>
            </div>
          </header>
          {showFilterPanel && (
          <>
          <div className="sm-filter-panel__grid">
            <div className="sm-field-stack">
              <label htmlFor="discipline-filter-target-type">Đối tượng áp dụng</label>
              <select id="discipline-filter-target-type" value={disciplineFilters.target_type || 'all'} onChange={(e) => setDisciplineFilters((prev) => ({ ...prev, target_type: e.target.value }))}>
                <option value="all">Tất cả</option>
                <option value="individual">Cá nhân</option>
                <option value="unit">Đơn vị</option>
              </select>
            </div>
            <div className="sm-field-stack">
              <label htmlFor="discipline-filter-soldier">Quân nhân</label>
              <select id="discipline-filter-soldier" value={disciplineFilters.soldier_id || ''} onChange={(e) => setDisciplineFilters((prev) => ({ ...prev, soldier_id: e.target.value }))}>
                <option value="">Tất cả quân nhân</option>
                {soldiers.map((s) => (
                  <option key={s.soldier_id} value={s.soldier_id}>{s.service_number} - {s.full_name}</option>
                ))}
              </select>
            </div>
            <div className="sm-field-stack">
              <label htmlFor="discipline-filter-unit">Đơn vị</label>
              <select id="discipline-filter-unit" value={disciplineFilters.target_unit || ''} onChange={(e) => setDisciplineFilters((prev) => ({ ...prev, target_unit: e.target.value }))} disabled={unitLookupLoading}>
                <option value="">Tất cả đơn vị</option>
                {availableUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
              </select>
            </div>
            <div className="sm-field-stack">
              <label htmlFor="discipline-filter-keyword">Từ khóa</label>
              <input id="discipline-filter-keyword" type="text" placeholder="Số QĐ, lý do, hình thức" value={localKeyword} onChange={(e) => setLocalKeyword(e.target.value)} />
            </div>
            <div className="sm-field-stack">
              <label htmlFor="discipline-filter-type">Loại vi phạm</label>
              <select id="discipline-filter-type" value={disciplineFilters.violation_type || ''} onChange={(e) => setDisciplineFilters((prev) => ({ ...prev, violation_type: e.target.value }))}>
                <option value="">Tất cả loại vi phạm</option>
                {VIOLATION_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            <div className="sm-field-stack">
              <label htmlFor="discipline-filter-status">Trạng thái</label>
              <select id="discipline-filter-status" value={disciplineFilters.status || 'all'} onChange={(e) => setDisciplineFilters((prev) => ({ ...prev, status: e.target.value }))}>
                <option value="all">Mọi trạng thái</option>
                <option value="pending">Chờ duyệt</option>
                <option value="approved">Đã duyệt</option>
                <option value="executed">Đã thi hành</option>
                <option value="revoked">Đã hủy</option>
              </select>
            </div>
            <div className="sm-field-stack">
              <label htmlFor="discipline-filter-from">Từ ngày</label>
              <ViDatePicker value={disciplineFilters.decision_from || ''} onChange={(e) => setDisciplineFilters((prev) => ({ ...prev, decision_from: e.target.value }))} />
            </div>
            <div className="sm-field-stack">
              <label htmlFor="discipline-filter-to">Đến ngày</label>
              <ViDatePicker value={disciplineFilters.decision_to || ''} onChange={(e) => setDisciplineFilters((prev) => ({ ...prev, decision_to: e.target.value }))} />
            </div>
          </div>
          <div className="sm-filter-panel__chips" role="group" aria-label="Lọc nhanh trạng thái">
            {[
              { key: 'all', label: 'Tất cả' },
              { key: 'pending', label: 'Chờ duyệt' },
              { key: 'approved', label: 'Đã duyệt' },
              { key: 'executed', label: 'Đã thi hành' }
            ].map((chip) => (
              <button
                key={chip.key}
                type="button"
                className={`sm-filter-chip ${disciplineFilters.status === chip.key ? 'sm-filter-chip--active' : ''}`}
                onClick={() => setDisciplineFilters((prev) => ({ ...prev, status: chip.key }))}
              >
                {chip.label}
              </button>
            ))}
            <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleDisciplineExportCsv} disabled={disciplineExporting || !disciplineFilters.soldier_id} title="Xuất CSV cho mục tiêu cá nhân đang chọn">
              <span className="sm-btn__icon">{Icons.download}</span>
              {disciplineExporting ? 'Đang xuất...' : 'Xuất CSV'}
            </button>
          </div>
          </>
          )}
        </section>

        <form className="sm-record-form sm-record-form--discipline" onSubmit={handleSaveDiscipline}>
          <h3>{disciplineEditingId ? 'Cập nhật hồ sơ kỷ luật' : 'Tạo hồ sơ kỷ luật mới'}</h3>
          <p className="sm-record-form__helper">Form rõ theo nghiệp vụ: Quyết định, Đối tượng áp dụng, Nội dung vi phạm, Tác động đãi ngộ, Ghi chú.</p>

          <div className="sm-record-form__top-actions">
            <span className="sm-record-form__pill sm-record-form__pill--discipline">Kiểm soát</span>
            <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleCreateDisciplineSamples} disabled={disciplineSampleLoading}>
              <span className="sm-btn__icon">{Icons.add}</span>
              {disciplineSampleLoading ? 'Đang tạo mẫu...' : 'Thêm dữ liệu mẫu'}
            </button>
          </div>

          <div className="sm-record-section">
            <h4>Quyết định</h4>
            <div className="sm-record-form__grid">
              <div className="sm-field-stack">
                <label htmlFor="discipline-decision-number">Số quyết định *</label>
                <input id="discipline-decision-number" type="text" value={disciplineForm.decision_number} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, decision_number: e.target.value }))} required />
              </div>
              <div className="sm-field-stack">
                <label htmlFor="discipline-decision-date">Ngày quyết định *</label>
                <ViDatePicker value={disciplineForm.decision_date || ''} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, decision_date: e.target.value }))} required />
              </div>
              <div className="sm-field-stack">
                <label htmlFor="discipline-issued-by">Người ban hành</label>
                <input id="discipline-issued-by" list="discipline-issued-by-list" type="text" value={disciplineForm.issued_by || ''} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, issued_by: e.target.value }))} />
                <datalist id="discipline-issued-by-list">
                  {ISSUED_BY_OPTIONS.map((item) => <option key={item} value={item} />)}
                </datalist>
              </div>
              <div className="sm-field-stack">
                <label htmlFor="discipline-status">Trạng thái hồ sơ *</label>
                <select id="discipline-status" value={disciplineForm.status} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, status: e.target.value }))} required>
                  <option value="pending">Chờ duyệt</option>
                  <option value="approved">Đã duyệt</option>
                  <option value="executed">Đã thi hành</option>
                  <option value="revoked">Đã hủy</option>
                </select>
              </div>
            </div>
          </div>

          <div className="sm-record-section">
            <h4>Đối tượng áp dụng</h4>
            <div className="sm-record-form__grid">
              <div className="sm-field-stack">
                <label htmlFor="discipline-target-type">Kiểu đối tượng *</label>
                <select
                  id="discipline-target-type"
                  value={disciplineForm.target_type || 'individual'}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setDisciplineForm((prev) => ({
                      ...prev,
                      target_type: nextType,
                      target_soldier_id: nextType === 'individual' ? prev.target_soldier_id : '',
                      target_unit: nextType === 'unit' ? prev.target_unit : ''
                    }));
                  }}
                >
                  <option value="individual">Cá nhân</option>
                  <option value="unit">Đơn vị</option>
                </select>
              </div>

              {formTargetType === 'individual' ? (
                <div className="sm-field-stack sm-field-stack--target-pick">
                  <label htmlFor="discipline-target-soldier">Quân nhân áp dụng *</label>
                  <select id="discipline-target-soldier" value={disciplineForm.target_soldier_id || disciplineForm.soldier_id || ''} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, target_soldier_id: e.target.value, soldier_id: e.target.value }))} required>
                    <option value="">Chọn quân nhân</option>
                    {soldiers.map((s) => (
                      <option key={s.soldier_id} value={s.soldier_id}>{s.service_number} - {s.full_name} ({s.unit || 'Chưa rõ'})</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="sm-field-stack sm-field-stack--target-pick">
                  <label htmlFor="discipline-target-unit">Đơn vị áp dụng *</label>
                  <select id="discipline-target-unit" value={disciplineForm.target_unit || ''} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, target_unit: e.target.value }))} disabled={unitLookupLoading} required>
                    <option value="">Chọn đơn vị</option>
                    {availableUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                  </select>
                </div>
              )}

              <div className="sm-impact-preview sm-record-form__full">
                <h5>Xem trước đối tượng bị tác động</h5>
                <p>
                  {formTargetType === 'unit'
                    ? `Đơn vị này có ${impactedSoldiers.length} quân nhân phù hợp để áp dụng hồ sơ.`
                    : (impactedSoldiers.length ? `Áp dụng cho 1 quân nhân: ${impactedSoldiers[0].full_name}` : 'Chưa chọn quân nhân mục tiêu.')}
                </p>
                {impactedSoldiers.length > 0 && (
                  <div className="sm-impact-preview__list">
                    {impactedSoldiers.slice(0, 8).map((item) => (
                      <span key={item.soldier_id} className="sm-impact-preview__item">{item.service_number} - {item.full_name}</span>
                    ))}
                    {impactedSoldiers.length > 8 && <span className="sm-impact-preview__item">+{impactedSoldiers.length - 8} quân nhân khác</span>}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="sm-record-section">
            <h4>Nội dung nghiệp vụ</h4>
            <div className="sm-record-form__grid">
              <div className="sm-field-stack">
                <label htmlFor="discipline-violation-type">Loại vi phạm *</label>
                <select id="discipline-violation-type" value={disciplineForm.violation_type} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, violation_type: e.target.value }))} required>
                  <option value="">Chọn loại vi phạm</option>
                  {VIOLATION_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <div className="sm-field-stack">
                <label htmlFor="discipline-action">Hình thức kỷ luật *</label>
                <select id="discipline-action" value={disciplineForm.disciplinary_action} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, disciplinary_action: e.target.value }))} required>
                  <option value="">Chọn hình thức</option>
                  {ACTION_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <div className="sm-field-stack">
                <label htmlFor="discipline-level">Cấp xử lý</label>
                <select id="discipline-level" value={disciplineForm.level || ''} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, level: e.target.value }))}>
                  <option value="">Chọn cấp</option>
                  {LEVEL_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <div className="sm-field-stack">
                <label htmlFor="discipline-effective-from">Hiệu lực từ</label>
                <ViDatePicker value={disciplineForm.effective_from || ''} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, effective_from: e.target.value }))} />
              </div>
              <div className="sm-field-stack">
                <label htmlFor="discipline-effective-to">Hiệu lực đến</label>
                <ViDatePicker value={disciplineForm.effective_to || ''} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, effective_to: e.target.value }))} />
              </div>
              <div className="sm-field-stack sm-record-form__full">
                <label htmlFor="discipline-reason">Lý do vi phạm *</label>
                <input id="discipline-reason" type="text" value={disciplineForm.reason} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, reason: e.target.value }))} required />
              </div>
            </div>
          </div>

          <div className="sm-record-section">
            <h4>Tác động đãi ngộ</h4>
            <div className="sm-record-form__grid">
              <label className="sm-record-form__checkbox sm-record-form__full">
                <input type="checkbox" checked={Boolean(disciplineForm.payroll_impact_enabled)} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, payroll_impact_enabled: e.target.checked }))} />
                Tạo điều chỉnh chế độ đãi ngộ từ hồ sơ kỷ luật
              </label>

              {disciplineForm.payroll_impact_enabled && (
                <>
                  <div className="sm-field-stack">
                    <label htmlFor="discipline-impact-type">Hướng tác động *</label>
                    <select id="discipline-impact-type" value={disciplineForm.payroll_impact_type || 'deduction'} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, payroll_impact_type: e.target.value }))}>
                      <option value="deduction">Trừ</option>
                      <option value="bonus">Cộng</option>
                    </select>
                  </div>
                  <div className="sm-field-stack">
                    <label htmlFor="discipline-impact-calc">Kiểu tính *</label>
                    <select id="discipline-impact-calc" value={disciplineForm.payroll_impact_calc_type || 'fixed_amount'} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, payroll_impact_calc_type: e.target.value }))} title="fixed_amount: số tiền cố định; percent_base: phần trăm trên lương cơ bản">
                      <option value="fixed_amount">Số tiền cố định</option>
                      <option value="percent_base">% Lương cơ bản</option>
                    </select>
                  </div>
                  <div className="sm-field-stack">
                    <label htmlFor="discipline-impact-value">Giá trị *</label>
                    <input id="discipline-impact-value" type="number" min="0" value={disciplineForm.payroll_impact_value ?? disciplineForm.payroll_impact_amount ?? ''} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, payroll_impact_value: e.target.value, payroll_impact_amount: e.target.value }))} required={Boolean(disciplineForm.payroll_impact_enabled)} />
                  </div>
                  <div className="sm-field-stack">
                    <label htmlFor="discipline-impact-scope">Phạm vi kỳ áp dụng *</label>
                    <select id="discipline-impact-scope" value={disciplineForm.payroll_impact_scope || 'one-time'} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, payroll_impact_scope: e.target.value }))}>
                      <option value="one-time">Một kỳ</option>
                      <option value="recurring">Nhiều kỳ</option>
                    </select>
                  </div>
                  <div className="sm-field-stack">
                    <label htmlFor="discipline-impact-start">Kỳ bắt đầu *</label>
                    <input id="discipline-impact-start" type="month" value={disciplineForm.payroll_impact_start_period || ''} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, payroll_impact_start_period: e.target.value }))} />
                  </div>
                  {String(disciplineForm.payroll_impact_scope || 'one-time') === 'recurring' && (
                    <div className="sm-field-stack">
                      <label htmlFor="discipline-impact-end">Kỳ kết thúc</label>
                      <input id="discipline-impact-end" type="month" value={disciplineForm.payroll_impact_end_period || ''} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, payroll_impact_end_period: e.target.value }))} />
                    </div>
                  )}
                  <div className="sm-field-stack sm-record-form__full">
                    <label htmlFor="discipline-impact-statuses">Trạng thái được phép áp dụng</label>
                    <select id="discipline-impact-statuses" value={serializeApplyStatuses(disciplineForm.payroll_impact_apply_statuses)} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, payroll_impact_apply_statuses: deserializeApplyStatuses(e.target.value) }))}>
                      <option value="approved_executed">Đã duyệt + Đã thi hành</option>
                      <option value="approved_only">Chỉ đã duyệt</option>
                      <option value="executed_only">Chỉ đã thi hành</option>
                    </select>
                  </div>
                </>
              )}

              {disciplineForm.payroll_impact_enabled && (
                <div className="sm-impact-preview sm-record-form__full">
                  <h5>Xem trước tác động đãi ngộ</h5>
                  <p>Ước tính kỳ đầu: <strong>{estimatedImpact.toLocaleString('vi-VN')} ₫</strong> cho {impactedSoldiers.length} đối tượng.</p>
                </div>
              )}
            </div>
          </div>

          <div className="sm-record-section">
            <h4>Ghi chú</h4>
            <div className="sm-record-form__grid">
              <div className="sm-field-stack sm-record-form__full">
                <label htmlFor="discipline-notes">Ghi chú nội bộ</label>
                <textarea id="discipline-notes" className="sm-record-form__textarea" rows={2} value={disciplineForm.notes} onChange={(e) => setDisciplineForm((prev) => ({ ...prev, notes: e.target.value }))} />
              </div>
            </div>
          </div>

          {targetInvalid && (
            <div className="sm-form-warning" role="alert">
              {formTargetType === 'individual'
                ? 'Chưa chọn quân nhân mục tiêu. Vui lòng chọn 1 quân nhân cụ thể trước khi lưu.'
                : 'Chưa chọn đơn vị mục tiêu. Vui lòng chọn đơn vị và kiểm tra preview trước khi lưu.'}
            </div>
          )}

          <div className="sm-record-form__actions">
            <button type="submit" className="sm-btn sm-btn--primary sm-btn--sm" disabled={targetInvalid}>
              <span className="sm-btn__icon">{Icons.check}</span>
              {disciplineEditingId ? 'Cập nhật' : 'Thêm mới'}
            </button>
            {disciplineEditingId && (
              <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={() => { setDisciplineEditingId(''); setDisciplineForm({ ...DISCIPLINE_FORM_INITIAL }); }}>
                <span className="sm-btn__icon">{Icons.x}</span>
                Hủy sửa
              </button>
            )}
          </div>
        </form>

        <div className="sm-record-table-wrap">
          <table className="sm-table sm-record-table">
            <thead>
              <tr>
                <th><button type="button" className="sm-table-sort-btn" onClick={() => handleDisciplineSort('decision_number')}>Số quyết định</button></th>
                <th>Đối tượng áp dụng</th>
                <th><button type="button" className="sm-table-sort-btn" onClick={() => handleDisciplineSort('decision_date')}>Ngày</button></th>
                <th><button type="button" className="sm-table-sort-btn" onClick={() => handleDisciplineSort('violation_type')}>Loại vi phạm</button></th>
                <th>Hình thức</th>
                <th><button type="button" className="sm-table-sort-btn" onClick={() => handleDisciplineSort('status')}>Trạng thái</button></th>
                <th>Tác động đãi ngộ</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {disciplineLoading ? (
                <tr><td colSpan={8}><div className="sm-table-skeleton" /></td></tr>
              ) : disciplineRecords.length ? (
                disciplineRecords.map((record) => (
                  <tr key={record.disciplinary_id}>
                    <td>{record.decision_number}</td>
                    <td>{record.target_type === 'unit' ? `Đơn vị: ${record.target_unit || '--'}` : (record.soldier?.full_name || soldierNameById.get(record.soldier_id) || record.soldier_id)}</td>
                    <td>{formatDate(record.decision_date)}</td>
                    <td>{record.violation_type}</td>
                    <td>{record.disciplinary_action}</td>
                    <td>
                      <span className={`sm-status-badge sm-status-badge--${record.status || 'pending'}`}>
                        {statusViMap[String(record.status || 'pending').toLowerCase()] || (record.status || 'pending')}
                      </span>
                    </td>
                    <td>
                      {record.payroll_impact_enabled
                        ? `${record.payroll_impact_type === 'bonus' ? 'Cộng' : 'Giảm trừ'} ${Number(record.payroll_impact_amount || record.payroll_impact_value || 0).toLocaleString('vi-VN')}${record.payroll_impact_calc_type === 'percent_base' ? '%' : '₫'}`
                        : '--'}
                    </td>
                    <td>
                      <div className="sm-row-actions">
                        <button
                          type="button"
                          className="sm-btn sm-btn--ghost sm-btn--sm"
                          onClick={() => {
                            setDisciplineEditingId(record.disciplinary_id);
                            setDisciplineForm({
                              target_type: record.target_type || 'individual',
                              target_soldier_id: record.target_soldier_id || record.soldier_id || '',
                              target_unit: record.target_unit || '',
                              soldier_id: record.soldier_id,
                              decision_number: record.decision_number || '',
                              decision_date: String(record.decision_date || '').slice(0, 10),
                              issued_by: record.issued_by || '',
                              effective_from: String(record.effective_from || '').slice(0, 10),
                              effective_to: String(record.effective_to || '').slice(0, 10),
                              violation_type: record.violation_type || '',
                              reason: record.reason || '',
                              disciplinary_action: record.disciplinary_action || '',
                              level: record.level || '',
                              status: record.status || 'pending',
                              notes: record.notes || '',
                              payroll_impact_enabled: Boolean(record.payroll_impact_enabled),
                              payroll_impact_type: record.payroll_impact_type || 'deduction',
                              payroll_impact_calc_type: record.payroll_impact_calc_type || 'fixed_amount',
                              payroll_impact_scope: record.payroll_impact_scope || 'one-time',
                              payroll_impact_apply_statuses: Array.isArray(record.payroll_impact_apply_statuses)
                                ? record.payroll_impact_apply_statuses
                                : ['approved', 'executed'],
                              payroll_impact_value: record.payroll_impact_value ?? '',
                              payroll_impact_amount: record.payroll_impact_amount ?? '',
                              payroll_impact_start_period: record.payroll_impact_start_period || '',
                              payroll_impact_end_period: record.payroll_impact_end_period || ''
                            });
                          }}
                        >
                          <span className="sm-btn__icon">{Icons.edit}</span>
                        </button>
                        <button type="button" className="sm-btn sm-btn--danger sm-btn--sm" onClick={() => handleDeleteDiscipline(record)}>
                          <span className="sm-btn__icon">{Icons.trash}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={8}>Không có dữ liệu phù hợp với bộ lọc hiện tại.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="sm-pagination">
          <button type="button" className="sm-pagination__btn" onClick={() => loadDisciplinaryRecords(disciplineFilters, Math.max(1, disciplinePage - 1))} disabled={disciplineLoading || disciplinePage <= 1}>Trang trước</button>
          <div className="sm-pagination__info">Trang {disciplinePage}/{disciplineTotalPages} • Tổng {disciplineTotal} bản ghi</div>
          <button type="button" className="sm-pagination__btn" onClick={() => loadDisciplinaryRecords(disciplineFilters, Math.min(disciplineTotalPages, disciplinePage + 1))} disabled={disciplineLoading || disciplinePage >= disciplineTotalPages}>Trang sau</button>
        </div>
      </div>
    </div>
  );
}
