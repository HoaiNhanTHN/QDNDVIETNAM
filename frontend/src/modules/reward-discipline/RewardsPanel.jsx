import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import ViDatePicker from '../../components/ViDatePicker.jsx';

const REWARD_TYPE_OPTIONS = ['Giấy khen đơn vị', 'Bằng khen Bộ tư lệnh', 'Huân chương chiến công', 'Thưởng đột xuất'];
const REWARD_LEVEL_OPTIONS = ['Tiểu đội', 'Trung đội', 'Đại đội', 'Tiểu đoàn', 'Trung đoàn', 'Sư đoàn', 'Quân khu'];
const ISSUED_BY_OPTIONS = ['Bộ tư lệnh', 'Chỉ huy quân khu', 'Chỉ huy sư đoàn', 'Chỉ huy trung đoàn', 'Hội đồng thi đua'];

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

export default function RewardsPanel({
  rewardFilters,
  setRewardFilters,
  rewardForm,
  setRewardForm,
  rewardEditingId,
  setRewardEditingId,
  rewardLoading,
  rewardRecords,
  rewardPage,
  rewardTotalPages,
  rewardTotal,
  rewardExporting,
  soldiers,
  availableUnits,
  unitLookupLoading,
  soldierNameById,
  loadRewardRecords,
  handleSaveReward,
  handleDeleteReward,
  handleRewardSort,
  handleRewardExportCsv,
  handleCreateRewardSamples,
  rewardSampleLoading,
  REWARD_FORM_INITIAL,
  Icons,
  formatDate
}) {
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [localKeyword, setLocalKeyword] = useState(String(rewardFilters.keyword || ''));
  const [previewPayload, setPreviewPayload] = useState({ impacted_count: 0, impacted_soldiers: [] });
  const statusViMap = {
    pending: 'Chờ duyệt',
    approved: 'Đã duyệt',
    executed: 'Đã thi hành',
    revoked: 'Đã hủy'
  };

  useEffect(() => {
    const t = setTimeout(() => {
      if (localKeyword !== String(rewardFilters.keyword || '')) {
        setRewardFilters((prev) => ({ ...prev, keyword: localKeyword }));
      }
    }, 350);
    return () => clearTimeout(t);
  }, [localKeyword, rewardFilters.keyword, setRewardFilters]);

  useEffect(() => {
    let mounted = true;
    const q = {
      target_type: rewardForm.target_type || 'individual',
      target_unit: rewardForm.target_unit || '',
      target_soldier_id: rewardForm.target_soldier_id || rewardForm.soldier_id || ''
    };
    api.soldiers.previewRewardTargets(q).then((r) => {
      if (mounted && r) setPreviewPayload(r);
    }).catch(() => {});
    return () => { mounted = false; };
  }, [rewardForm.target_type, rewardForm.target_unit, rewardForm.target_soldier_id, rewardForm.soldier_id]);

  const summary = useMemo(() => {
    const byStatus = rewardRecords.reduce((acc, item) => {
      const key = String(item?.status || 'pending').toLowerCase();
      const viKey = statusViMap[key] || key;
      acc[viKey] = (acc[viKey] || 0) + 1;
      return acc;
    }, {});
    return {
      total: rewardTotal,
      pending: byStatus['Chờ duyệt'] || 0,
      approved: byStatus['Đã duyệt'] || 0,
      executed: byStatus['Đã thi hành'] || 0,
      revoked: byStatus['Đã hủy'] || 0
    };
  }, [rewardRecords, rewardTotal]);

  const activeFilterCount = useMemo(() => {
    let total = 0;
    if (String(rewardFilters.target_type || 'all') !== 'all') total += 1;
    if (String(rewardFilters.soldier_id || '').trim()) total += 1;
    if (String(rewardFilters.target_unit || '').trim()) total += 1;
    if (String(rewardFilters.keyword || '').trim()) total += 1;
    if (String(rewardFilters.reward_type || '').trim()) total += 1;
    if (String(rewardFilters.status || 'all') !== 'all') total += 1;
    if (String(rewardFilters.decision_from || '').trim()) total += 1;
    if (String(rewardFilters.decision_to || '').trim()) total += 1;
    return total;
  }, [rewardFilters]);

  const formTargetType = String(rewardForm.target_type || 'individual').toLowerCase();
  const impactedSoldiers = useMemo(() => {
    if (previewPayload && Array.isArray(previewPayload.impacted_soldiers) && previewPayload.impacted_soldiers.length) {
      return previewPayload.impacted_soldiers;
    }
    if (formTargetType === 'unit') {
      const unitName = normalizeText(rewardForm.target_unit);
      if (!unitName) return [];
      return soldiers.filter((item) => normalizeText(item.unit) === unitName);
    }
    const soldierId = String(rewardForm.target_soldier_id || rewardForm.soldier_id || '').trim();
    if (!soldierId) return [];
    const found = soldiers.find((item) => String(item.soldier_id) === soldierId);
    return found ? [found] : [];
  }, [formTargetType, rewardForm.target_unit, rewardForm.target_soldier_id, rewardForm.soldier_id, soldiers, previewPayload]);

  const targetInvalid = (formTargetType === 'individual' && !String(rewardForm.target_soldier_id || rewardForm.soldier_id || '').trim())
    || (formTargetType === 'unit' && !String(rewardForm.target_unit || '').trim());

  const estimatedImpact = useMemo(() => {
    if (!rewardForm.payroll_impact_enabled || !impactedSoldiers.length) return 0;
    const calcType = String(rewardForm.payroll_impact_calc_type || 'fixed_amount');
    const value = Number(rewardForm.payroll_impact_value ?? rewardForm.payroll_impact_amount ?? 0);
    if (!Number.isFinite(value) || value <= 0) return 0;
    if (calcType === 'percent_base') {
      return impactedSoldiers.reduce((sum, soldier) => {
        const base = Number(soldier.current_salary || soldier.starting_salary || 0);
        return sum + Math.round((base * value) / 100);
      }, 0);
    }
    return Math.round(value) * impactedSoldiers.length;
  }, [rewardForm, impactedSoldiers]);

  const resetFilters = () => {
    const reset = {
      target_type: 'all',
      target_unit: '',
      soldier_id: '',
      keyword: '',
      reward_type: '',
      status: 'all',
      decision_from: '',
      decision_to: '',
      sortBy: 'decision_date',
      sortOrder: 'desc'
    };
    setRewardFilters(reset);
    loadRewardRecords(reset, 1);
  };

  const startEditing = (record) => {
    if (!record) return;
    setRewardEditingId(record.reward_id || '');
    setRewardForm((prev) => ({
      ...prev,
      ...REWARD_FORM_INITIAL,
      ...record,
      target_type: record.target_type || (record.target_unit ? 'unit' : 'individual'),
      target_soldier_id: record.target_soldier_id || record.soldier_id || '',
      soldier_id: record.soldier_id || record.target_soldier_id || '',
      target_unit: record.target_unit || '',
      payroll_impact_apply_statuses: Array.isArray(record.payroll_impact_apply_statuses)
        ? record.payroll_impact_apply_statuses
        : ['approved', 'executed']
    }));
  };

  return (
    <div className="sm-section-content">
      <div className="sm-records-panel sm-records-panel--reward">
        <div className="sm-record-summary-grid">
          <div className="sm-record-summary-card"><span>Tổng hồ sơ</span><strong>{summary.total}</strong></div>
          <div className="sm-record-summary-card sm-record-summary-card--pending"><span>Chờ duyệt</span><strong>{summary.pending}</strong></div>
          <div className="sm-record-summary-card sm-record-summary-card--approved"><span>Đã duyệt</span><strong>{summary.approved}</strong></div>
          <div className="sm-record-summary-card sm-record-summary-card--executed"><span>Đã thi hành</span><strong>{summary.executed}</strong></div>
        </div>

        <section className="sm-filter-panel" aria-label="Bộ lọc khen thưởng">
          <header className="sm-filter-panel__header">
            <div className="sm-filter-panel__title-wrap">
              <h3>Bộ lọc dữ liệu</h3>
              <span className="sm-filter-panel__badge">{activeFilterCount} điều kiện</span>
            </div>
            <div className="sm-filter-panel__actions">
              <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={() => setShowFilterPanel((prev) => !prev)}>
                <span className="sm-btn__icon">{Icons.filter}</span>{showFilterPanel ? 'Ẩn bộ lọc' : 'Hiện bộ lọc'}
              </button>
              <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={() => loadRewardRecords(rewardFilters, 1)}>
                <span className="sm-btn__icon">{Icons.search}</span>Áp dụng lọc
              </button>
              <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={resetFilters}>
                <span className="sm-btn__icon">{Icons.x}</span>Xóa lọc
              </button>
            </div>
          </header>
          {showFilterPanel && (
            <div className="sm-filter-panel__grid">
              <div className="sm-field-stack">
                <label>Đối tượng</label>
                <select value={rewardFilters.target_type || 'all'} onChange={(e) => setRewardFilters((prev) => ({ ...prev, target_type: e.target.value }))}>
                  <option value="all">Tất cả</option><option value="individual">Cá nhân</option><option value="unit">Đơn vị</option>
                </select>
              </div>
              <div className="sm-field-stack">
                <label>Quân nhân</label>
                <select value={rewardFilters.soldier_id || ''} onChange={(e) => setRewardFilters((prev) => ({ ...prev, soldier_id: e.target.value }))}>
                  <option value="">Tất cả quân nhân</option>
                  {soldiers.map((s) => <option key={s.soldier_id} value={s.soldier_id}>{s.service_number} - {s.full_name}</option>)}
                </select>
              </div>
              <div className="sm-field-stack">
                <label>Đơn vị</label>
                <select value={rewardFilters.target_unit || ''} onChange={(e) => setRewardFilters((prev) => ({ ...prev, target_unit: e.target.value }))} disabled={unitLookupLoading}>
                  <option value="">Tất cả đơn vị</option>
                  {availableUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                </select>
              </div>
              <div className="sm-field-stack"><label>Từ khóa</label><input type="text" value={localKeyword} onChange={(e) => setLocalKeyword(e.target.value)} /></div>
            </div>
          )}
        </section>

        <form className="sm-record-form sm-record-form--reward" onSubmit={handleSaveReward}>
          <div className="sm-record-form__top">
            <div>
              <h3>{rewardEditingId ? 'Cập nhật hồ sơ khen thưởng' : 'Tạo hồ sơ khen thưởng mới'}</h3>
              <p className="sm-record-form__helper">Nhập quyết định, đối tượng áp dụng, nội dung và tác động đãi ngộ.</p>
            </div>
            <div className="sm-record-form__top-actions">
              <span className="sm-record-form__pill sm-record-form__pill--reward">Triển khai</span>
              <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleCreateRewardSamples} disabled={rewardSampleLoading}>
                <span className="sm-btn__icon">{Icons.add}</span>{rewardSampleLoading ? 'Đang tạo mẫu...' : 'Thêm dữ liệu mẫu'}
              </button>
            </div>
          </div>

          <div className="sm-record-form__grid">
            <div className="sm-field-stack"><label>Số quyết định *</label><input value={rewardForm.decision_number || ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, decision_number: e.target.value }))} required /></div>
            <div className="sm-field-stack"><label>Ngày quyết định *</label><ViDatePicker value={rewardForm.decision_date || ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, decision_date: e.target.value }))} required /></div>
            <div className="sm-field-stack"><label>Người ban hành</label><input list="reward-issued-by-list" value={rewardForm.issued_by || ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, issued_by: e.target.value }))} /><datalist id="reward-issued-by-list">{ISSUED_BY_OPTIONS.map((item) => <option key={item} value={item} />)}</datalist></div>
            <div className="sm-field-stack"><label>Trạng thái *</label><select value={rewardForm.status || 'pending'} onChange={(e) => setRewardForm((prev) => ({ ...prev, status: e.target.value }))}><option value="pending">Chờ duyệt</option><option value="approved">Đã duyệt</option><option value="executed">Đã thi hành</option><option value="revoked">Đã hủy</option></select></div>

            <div className="sm-field-stack"><label>Đối tượng *</label><select value={rewardForm.target_type || 'individual'} onChange={(e) => setRewardForm((prev) => ({ ...prev, target_type: e.target.value, target_soldier_id: e.target.value === 'individual' ? prev.target_soldier_id : '', target_unit: e.target.value === 'unit' ? prev.target_unit : '' }))}><option value="individual">Cá nhân</option><option value="unit">Đơn vị</option></select></div>
            {formTargetType === 'individual' ? (
              <div className="sm-field-stack sm-field-stack--target-pick"><label>Quân nhân áp dụng *</label><select value={rewardForm.target_soldier_id || rewardForm.soldier_id || ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, target_soldier_id: e.target.value, soldier_id: e.target.value }))} required><option value="">Chọn quân nhân</option>{soldiers.map((s) => <option key={s.soldier_id} value={s.soldier_id}>{s.service_number} - {s.full_name}</option>)}</select></div>
            ) : (
              <div className="sm-field-stack sm-field-stack--target-pick"><label>Đơn vị áp dụng *</label><select value={rewardForm.target_unit || ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, target_unit: e.target.value }))} disabled={unitLookupLoading} required><option value="">Chọn đơn vị</option>{availableUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}</select></div>
            )}

            <div className="sm-impact-preview sm-record-form__full">
              <h5>Xem trước đối tượng</h5>
              <p>{formTargetType === 'unit' ? `Áp dụng cho ${impactedSoldiers.length} quân nhân trong đơn vị.` : (impactedSoldiers.length ? `Áp dụng cho: ${impactedSoldiers[0].full_name}` : 'Chưa chọn quân nhân mục tiêu.')}</p>
            </div>

            <div className="sm-field-stack"><label>Loại khen thưởng *</label><select value={rewardForm.reward_type || ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, reward_type: e.target.value }))} required><option value="">Chọn loại</option>{REWARD_TYPE_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
            <div className="sm-field-stack"><label>Cấp khen thưởng</label><select value={rewardForm.level || ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, level: e.target.value }))}><option value="">Chọn cấp</option>{REWARD_LEVEL_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
            <div className="sm-field-stack"><label>Hiệu lực từ</label><ViDatePicker value={rewardForm.effective_from || ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, effective_from: e.target.value }))} /></div>
            <div className="sm-field-stack"><label>Hiệu lực đến</label><ViDatePicker value={rewardForm.effective_to || ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, effective_to: e.target.value }))} /></div>
            <div className="sm-field-stack sm-record-form__full"><label>Lý do khen thưởng *</label><input value={rewardForm.reason || ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, reason: e.target.value }))} required /></div>

            <label className="sm-record-form__checkbox sm-record-form__full"><input type="checkbox" checked={Boolean(rewardForm.payroll_impact_enabled)} onChange={(e) => setRewardForm((prev) => ({ ...prev, payroll_impact_enabled: e.target.checked }))} />Tác động vào chế độ đãi ngộ</label>
            {rewardForm.payroll_impact_enabled && (
              <>
                <div className="sm-field-stack"><label>Hướng tác động</label><select value={rewardForm.payroll_impact_type || 'bonus'} onChange={(e) => setRewardForm((prev) => ({ ...prev, payroll_impact_type: e.target.value }))}><option value="bonus">Cộng</option><option value="deduction">Trừ</option></select></div>
                <div className="sm-field-stack"><label>Kiểu tính</label><select value={rewardForm.payroll_impact_calc_type || 'fixed_amount'} onChange={(e) => setRewardForm((prev) => ({ ...prev, payroll_impact_calc_type: e.target.value }))}><option value="fixed_amount">Số tiền cố định</option><option value="percent_base">% Lương cơ bản</option></select></div>
                <div className="sm-field-stack"><label>Giá trị</label><input type="number" min="0" value={rewardForm.payroll_impact_value ?? rewardForm.payroll_impact_amount ?? ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, payroll_impact_value: e.target.value, payroll_impact_amount: e.target.value }))} /></div>
                <div className="sm-field-stack"><label>Phạm vi</label><select value={rewardForm.payroll_impact_scope || 'one-time'} onChange={(e) => setRewardForm((prev) => ({ ...prev, payroll_impact_scope: e.target.value }))}><option value="one-time">Một kỳ</option><option value="recurring">Nhiều kỳ</option></select></div>
                <div className="sm-impact-preview sm-record-form__full"><p>Ước tính kỳ đầu: <strong>{estimatedImpact.toLocaleString('vi-VN')} ₫</strong></p></div>
              </>
            )}

            <div className="sm-field-stack sm-record-form__full"><label>Ghi chú</label><textarea rows={2} className="sm-record-form__textarea" value={rewardForm.notes || ''} onChange={(e) => setRewardForm((prev) => ({ ...prev, notes: e.target.value }))} /></div>
          </div>

          {targetInvalid && <div className="sm-form-warning">Vui lòng chọn đúng đối tượng áp dụng trước khi lưu.</div>}

          <div className="sm-record-form__actions">
            <button type="submit" className="sm-btn sm-btn--primary sm-btn--sm" disabled={targetInvalid}><span className="sm-btn__icon">{Icons.check}</span>{rewardEditingId ? 'Cập nhật' : 'Thêm mới'}</button>
            {rewardEditingId && <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={() => { setRewardEditingId(''); setRewardForm({ ...REWARD_FORM_INITIAL }); }}><span className="sm-btn__icon">{Icons.x}</span>Hủy sửa</button>}
          </div>
        </form>

        <div className="sm-record-table-wrap">
          <table className="sm-table sm-record-table">
            <thead>
              <tr>
                <th><button type="button" className="sm-table-sort-btn" onClick={() => handleRewardSort('decision_number')}>Số quyết định</button></th>
                <th>Đối tượng</th>
                <th><button type="button" className="sm-table-sort-btn" onClick={() => handleRewardSort('decision_date')}>Ngày</button></th>
                <th>Loại</th>
                <th>Lý do</th>
                <th>Trạng thái</th>
                <th>Tác động đãi ngộ</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!rewardLoading && rewardRecords.length === 0 && (
                <tr><td colSpan={8} style={{ textAlign: 'center' }}>Chưa có hồ sơ khen thưởng.</td></tr>
              )}
              {rewardRecords.map((record) => (
                <tr key={record.reward_id}>
                  <td>{record.decision_number || '--'}</td>
                  <td>
                    {record.target_type === 'unit'
                      ? (record.target_unit || '--')
                      : (soldierNameById.get(record.soldier_id) || record.soldier?.full_name || '--')}
                  </td>
                  <td>{formatDate(record.decision_date)}</td>
                  <td>{record.reward_type || '--'}</td>
                  <td style={{ whiteSpace: 'normal', maxWidth: 300 }}>{record.reason || '--'}</td>
                  <td>
                    <span className={`sm-status-chip sm-status-chip--${record.status || 'pending'}`}>
                      {statusViMap[String(record.status || 'pending').toLowerCase()] || (record.status || 'pending')}
                    </span>
                  </td>
                  <td>{record.payroll_impact_enabled ? 'Có' : 'Không'}</td>
                  <td>
                    <div className="sm-table-actions">
                      <button type="button" className="sm-btn sm-btn--ghost sm-btn--xs" onClick={() => startEditing(record)}><span className="sm-btn__icon">{Icons.edit}</span></button>
                      <button type="button" className="sm-btn sm-btn--danger sm-btn--xs" onClick={() => handleDeleteReward(record)}><span className="sm-btn__icon">{Icons.trash}</span></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sm-pagination">
          <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" disabled={rewardPage <= 1 || rewardLoading} onClick={() => loadRewardRecords(rewardFilters, rewardPage - 1)}>Trang trước</button>
          <span>Trang {rewardPage} / {Math.max(1, rewardTotalPages || 1)} ({rewardTotal} hồ sơ)</span>
          <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" disabled={rewardPage >= Math.max(1, rewardTotalPages || 1) || rewardLoading} onClick={() => loadRewardRecords(rewardFilters, rewardPage + 1)}>Trang sau</button>
          <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleRewardExportCsv} disabled={rewardExporting || !rewardFilters.soldier_id}><span className="sm-btn__icon">{Icons.download}</span>{rewardExporting ? 'Đang xuất...' : 'Xuất CSV'}</button>
        </div>
      </div>
    </div>
  );
}
