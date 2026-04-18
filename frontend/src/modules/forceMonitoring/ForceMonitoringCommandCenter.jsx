import ViDatePicker from '../../components/ViDatePicker.jsx';

const FORCE_STATUS_LABELS = {
  GOOD: 'Ổn định',
  NORMAL: 'Ổn định',
  WARNING: 'Cần chú ý',
  ALERT: 'Cảnh báo',
  CRITICAL: 'Nguy cơ cao',
  LOW: 'Thấp',
  MEDIUM: 'Trung bình',
  HIGH: 'Cao'
};

const MISSION_STATUS_LABELS = {
  READY: 'Sẵn sàng',
  SCHEDULED: 'Đã lên lịch',
  IN_PROGRESS: 'Đang thực hiện',
  ACTIVE: 'Đang triển khai',
  AT_RISK: 'Có rủi ro',
  UNDERSTAFFED: 'Thiếu quân số',
  COMPLETED: 'Hoàn thành',
  DELAYED: 'Chậm tiến độ'
};

function normalizeStatus(value) {
  return String(value || '').trim().toUpperCase().replace(/[\s-]+/g, '_');
}

function toForceStatusLabel(value) {
  const normalized = normalizeStatus(value);
  return FORCE_STATUS_LABELS[normalized] || value || 'Chưa xác định';
}

function toMissionStatusLabel(value) {
  const normalized = normalizeStatus(value);
  return MISSION_STATUS_LABELS[normalized] || value || 'Chưa xác định';
}

function ForceMonitoringCommandCenter({
  attendanceDate,
  setAttendanceDate,
  filterUnit,
  setFilterUnit,
  availableUnits,
  forceMonitoringLoading,
  loadForceMonitoringData,
  summaryCards,
  forceMonitoringLastUpdated,
  forceMonitoringData,
  openForceLink,
  toForceStatusClass,
  toMissionStatusClass,
  Icons,
  forceMonitoringError
}) {
  const summary = forceMonitoringData.summary || {};
  const absenceEntries = Object.entries(summary.absenceBreakdown || {});
  const personnelAttention = Array.isArray(summary.personnelNeedingAttention) ? summary.personnelNeedingAttention : [];
  const hasUnitStatus = Array.isArray(forceMonitoringData.unitStatus) && forceMonitoringData.unitStatus.length > 0;
  const hasMissions = Array.isArray(forceMonitoringData.missions) && forceMonitoringData.missions.length > 0;
  const alerts = Array.isArray(forceMonitoringData.alerts) ? forceMonitoringData.alerts : [];

  const unitStatusRows = Array.isArray(forceMonitoringData.unitStatus) ? forceMonitoringData.unitStatus : [];
  const criticalUnits = [...unitStatusRows]
    .sort((a, b) => {
      const readinessDiff = (a.readiness || 0) - (b.readiness || 0);
      if (readinessDiff !== 0) return readinessDiff;
      return (b.attentionCount || 0) - (a.attentionCount || 0);
    })
    .slice(0, 4);

  const missionRows = Array.isArray(forceMonitoringData.missions) ? forceMonitoringData.missions : [];
  const missionsAtRisk = missionRows.filter((mission) => ['AT_RISK', 'UNDERSTAFFED', 'DELAYED'].includes(normalizeStatus(mission.status))).length;

  const formatPercent = (value) => Number.isFinite(value) ? `${value}%` : 'Chưa có dữ liệu';

  const toAlertTone = (severity) => {
    const normalized = normalizeStatus(severity);
    if (['CRITICAL', 'HIGH', 'DANGER', 'ALERT'].includes(normalized)) return 'danger';
    if (['WARNING', 'MEDIUM'].includes(normalized)) return 'warning';
    return 'success';
  };

  const toReadinessStatus = (value) => {
    const score = Number(value) || 0;
    if (score < 65) return 'Critical';
    if (score < 80) return 'Warning';
    return 'Good';
  };

  const commandOverviewCards = [
    {
      key: 'total-personnel',
      label: 'Tổng quân số',
      value: summary.totalPersonnel || 0,
      note: 'Biên chế hiện có',
      tone: 'neutral'
    },
    {
      key: 'available-personnel',
      label: 'Quân số sẵn sàng',
      value: summary.available || 0,
      note: `${summary.personnelReadiness || 0}% sẵn sàng chiến đấu`,
      tone: 'success'
    },
    {
      key: 'missing-personnel',
      label: 'Quân số vắng',
      value: summary.missing || 0,
      note: 'Cần bù quân số',
      tone: 'danger'
    },
    {
      key: 'risk-units',
      label: 'Đơn vị rủi ro',
      value: summary.unitsAtRisk || 0,
      note: 'Dưới ngưỡng an toàn tác chiến',
      tone: 'warning'
    },
    {
      key: 'active-missions',
      label: 'Nhiệm vụ triển khai',
      value: summary.activeMissions || 0,
      note: 'Đang triển khai trong ngày',
      tone: 'info'
    },
    {
      key: 'quality-index',
      label: 'Chất lượng lực lượng',
      value: `${summary.qualityForceIndex || 0}%`,
      note: 'Điểm tổng hợp hiện tại',
      tone: 'success'
    }
  ];

  const readinessMetrics = [
    { key: 'personnel', label: 'Quân số sẵn sàng', value: summary.personnelReadiness || 0 },
    { key: 'health', label: 'Sức khỏe lực lượng', value: summary.healthReadiness || 0 },
    { key: 'training', label: 'Huấn luyện', value: Number.isFinite(summary.trainingReadiness) ? summary.trainingReadiness : null },
    { key: 'equipment', label: 'VKTB', value: summary.equipmentReadiness || 0 },
    { key: 'mission', label: 'Nhiệm vụ', value: summary.missionReadiness || 0 },
    { key: 'combat', label: 'SSCĐ tổng hợp', value: summary.combatReadiness || 0 }
  ];

  const openWithFallback = (target, fallback) => {
    openForceLink(target || fallback);
  };

  return (
    <div className="fmcc">
      <div className="fmcc__toolbar">
        <div className="fmcc__toolbar-left">
          <h3>Trung tâm chỉ huy giám sát lực lượng</h3>
          <p>Giám sát theo thời gian thực, hỗ trợ ra quyết định điều động và bảo đảm quân số.</p>
        </div>
        <div className="fmcc__toolbar-right">
          <div className="fmcc__filter">
            <label>Ngày giám sát</label>
            <ViDatePicker value={attendanceDate} onChange={(e) => setAttendanceDate(e.target.value)} className="fmcc__input" />
          </div>
          <div className="fmcc__filter">
            <label>Đơn vị</label>
            <select value={filterUnit} onChange={(e) => setFilterUnit(e.target.value)} className="fmcc__input">
              <option value="all">Toàn lực lượng</option>
              {availableUnits.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <button
            type="button"
            className="sm-btn sm-btn--ghost sm-btn--sm"
            onClick={() => loadForceMonitoringData(attendanceDate, { unit: filterUnit !== 'all' ? filterUnit : '' })}
            disabled={forceMonitoringLoading}
          >
            <span className="sm-btn__icon">{Icons.refresh}</span>
            Làm mới
          </button>
        </div>
      </div>

      {forceMonitoringLoading && <div className="fmcc__loading">Đang đồng bộ dữ liệu chỉ huy...</div>}
      {forceMonitoringError && <div className="fmcc__error">{forceMonitoringError}</div>}

      <section className="fmcc__section">
        <div className="fmcc__section-head">
          <h4>Bản đồ tác chiến tức thời</h4>
          <span>{forceMonitoringLastUpdated ? `Cập nhật: ${new Date(forceMonitoringLastUpdated).toLocaleTimeString('vi-VN')}` : 'Chưa có cập nhật'}</span>
        </div>
        <div className="fmcc__summary-grid fmcc__summary-grid--hero">
          {commandOverviewCards.map((item) => (
            <article key={item.key} className={`fmcc-overview-card fmcc-overview-card--${item.tone}`}>
              <span className="fmcc-overview-card__label">{item.label}</span>
              <strong className="fmcc-overview-card__value">{item.value}</strong>
              <small className="fmcc-overview-card__note">{item.note}</small>
            </article>
          ))}
        </div>
        <div className="fmcc__kpi-grid">
          {readinessMetrics.map((metric) => {
            const metricValue = Number.isFinite(metric.value) ? metric.value : 0;
            const meterTone = toForceStatusClass(toReadinessStatus(metricValue));
            return (
              <article key={metric.key} className="fmcc-kpi">
                <div className="fmcc-kpi__head">
                  <span>{metric.label}</span>
                  <strong>{formatPercent(metric.value)}</strong>
                </div>
                <div className="fmcc-kpi__track">
                  <div className={`fmcc-kpi__fill fmcc-kpi__fill--${meterTone}`} style={{ width: `${Math.max(0, Math.min(100, metricValue))}%` }} />
                </div>
              </article>
            );
          })}
        </div>
        <div className="fmcc__section-subhead">Điều hướng nhanh theo khối nghiệp vụ</div>
        <div className="fmcc__summary-grid fmcc__summary-grid--actions">
          {summaryCards.map((card) => (
            <button key={card.key} type="button" className={`fmcc-card fmcc-card--${card.tone}`} onClick={card.onClick}>
              <span className="fmcc-card__title">{card.title}</span>
              <strong className="fmcc-card__value">{card.value}</strong>
              <span className="fmcc-card__hint">Nhấn để mở chi tiết</span>
            </button>
          ))}
        </div>
      </section>

      <div className="fmcc__ops-layout">
        <section className="fmcc__section fmcc__section--critical">
          <div className="fmcc__section-head">
            <h4>Cảnh báo trọng yếu</h4>
            <span>{alerts.length} cảnh báo</span>
          </div>
          <div className="fmcc__alerts fmcc__scrollable fmcc__scrollable--alerts">
            {alerts.length > 0 ? alerts.map((alert, idx) => {
              const tone = toAlertTone(alert.severity);
              return (
                <article key={`${alert.category || 'alert'}-${idx}`} className={`fmcc-alert fmcc-alert--${tone}`}>
                  <div className="fmcc-alert__content">
                    <strong>{alert.title}</strong>
                    <p>{alert.reason}</p>
                    <small>{alert.action}</small>
                  </div>
                  <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={() => openForceLink(alert.linkTarget)}>
                    <span className="sm-btn__icon">{Icons.eye}</span>
                    Xử lý ngay
                  </button>
                </article>
              );
            }) : <div className="fmcc__empty">Không có cảnh báo trọng yếu tại thời điểm hiện tại.</div>}
          </div>

          {personnelAttention.length > 0 && (
            <div className="fmcc__watch-list fmcc__watch-list--embedded fmcc__scrollable fmcc__scrollable--watch">
              <div className="fmcc__watch-list-title">Danh sách quân nhân cần chú ý</div>
              {personnelAttention.map((item) => (
                <article key={item.soldierId} className="fmcc-watch-item">
                  <div className="fmcc-watch-item__identity">
                    <strong>{item.fullName}</strong>
                    <p>{item.unit}</p>
                  </div>
                  <div className="fmcc-watch-item__score">{item.score}/100</div>
                  <small>{Array.isArray(item.reasons) ? item.reasons.join('; ') : ''}</small>
                  <div className="fmcc-watch-item__actions">
                    <button
                      type="button"
                      className="sm-btn sm-btn--ghost sm-btn--sm"
                      onClick={() => openWithFallback(item.actions?.viewProfile, `/admin/soldiers/soldiers?search=${encodeURIComponent(item.fullName || '')}`)}
                    >
                      <span className="sm-btn__icon">{Icons.eye}</span>
                      Xem hồ sơ
                    </button>
                    <button
                      type="button"
                      className="sm-btn sm-btn--ghost sm-btn--sm"
                      onClick={() => openWithFallback(item.actions?.handleByTraining, '/admin/training/results')}
                    >
                      <span className="sm-btn__icon">{Icons.training}</span>
                      Bổ sung huấn luyện
                    </button>
                    <button
                      type="button"
                      className="sm-btn sm-btn--ghost sm-btn--sm"
                      onClick={() => openWithFallback(item.actions?.handleByDuty, '/admin/soldiers/calendar?tab=duty')}
                    >
                      <span className="sm-btn__icon">{Icons.calendar}</span>
                      Điều chỉnh nhiệm vụ
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="fmcc__section">
          <div className="fmcc__section-head">
            <h4>Đơn vị ưu tiên can thiệp</h4>
            <span>{criticalUnits.length} đơn vị trọng điểm</span>
          </div>
          <div className="fmcc__critical-units fmcc__scrollable fmcc__scrollable--units">
            {criticalUnits.length > 0 ? criticalUnits.map((unitRow) => (
              <article key={unitRow.unitName} className="fmcc-critical-unit" onClick={() => openForceLink(`/admin/soldiers/soldiers?unit=${encodeURIComponent(unitRow.unitName)}`)}>
                <div className="fmcc-critical-unit__head">
                  <strong>{unitRow.unitName}</strong>
                  <span className={`fmcc-pill fmcc-pill--${toForceStatusClass(unitRow.status)}`}>{toForceStatusLabel(unitRow.status)}</span>
                </div>
                <div className="fmcc-critical-unit__meta">
                  <span>Tổng quân số: {unitRow.totalPersonnel}</span>
                  <span>Vắng: {unitRow.missing}</span>
                  <span>Cần chú ý: {unitRow.attentionCount || 0}</span>
                </div>
                <div className="fmcc-progress">
                  <div className="fmcc-progress__track">
                    <div className={`fmcc-progress__fill fmcc-progress__fill--${toForceStatusClass(unitRow.status)}`} style={{ width: `${Math.max(0, Math.min(100, unitRow.readiness || 0))}%` }} />
                  </div>
                  <span>{unitRow.readiness || 0}%</span>
                </div>
              </article>
            )) : <div className="fmcc__empty">Chưa phát hiện đơn vị cần can thiệp ưu tiên.</div>}
          </div>

          <div className="fmcc__section-subhead">Phân loại quân số thực tế trong ngày</div>
          <div className="fmcc__absence-grid">
            {absenceEntries.length > 0 ? absenceEntries.map(([label, count]) => (
              <div key={label} className="fmcc-absence-item">
                <span>{label}</span>
                <strong>{count}</strong>
              </div>
            )) : <div className="fmcc__empty">Chưa có dữ liệu phân loại quân số.</div>}
          </div>
        </section>
      </div>

      <section className="fmcc__section">
        <div className="fmcc__section-head">
          <h4>Chỉ số chất lượng lực lượng</h4>
          <span>{summary.qualityForceIndex || 0}% điểm chất lượng tổng hợp</span>
        </div>
        <div className="fmcc__quality-grid">
          <article className="fmcc-quality-card">
            <span>Quân số sẵn sàng</span>
            <strong>{summary.personnelReadiness || 0}%</strong>
          </article>
          <article className="fmcc-quality-card">
            <span>Sức khỏe lực lượng</span>
            <strong>{summary.healthReadiness || 0}%</strong>
          </article>
          <article className="fmcc-quality-card">
            <span>Huấn luyện</span>
            <strong>{formatPercent(summary.trainingReadiness)}</strong>
          </article>
          <article className="fmcc-quality-card">
            <span>Bảo đảm VKTB</span>
            <strong>{summary.equipmentReadiness || 0}%</strong>
          </article>
          <article className="fmcc-quality-card">
            <span>Sẵn sàng nhiệm vụ</span>
            <strong>{summary.missionReadiness || 0}%</strong>
          </article>
          <article className="fmcc-quality-card">
            <span>SSCĐ tổng hợp</span>
            <strong>{summary.combatReadiness || 0}%</strong>
          </article>
        </div>
      </section>

      {hasUnitStatus && (
        <section className="fmcc__section">
          <div className="fmcc__section-head">
            <h4>Trạng thái đơn vị</h4>
            <span>{forceMonitoringData.unitStatus.length} đơn vị</span>
          </div>
          <div className="fmcc-table-wrap fmcc-table-wrap--scrollY">
            <table className="fmcc-table">
              <thead>
                <tr>
                  <th>Đơn vị</th>
                  <th>Tổng quân số</th>
                  <th>Sẵn sàng</th>
                  <th>Vắng</th>
                  <th>Nghỉ phép</th>
                  <th>Chất lượng (%)</th>
                  <th>SSCĐ đơn vị (%)</th>
                  <th>Cần chú ý</th>
                  <th>Tỷ lệ sẵn sàng (%)</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {forceMonitoringData.unitStatus.map((unitRow) => (
                  <tr key={unitRow.unitName} onClick={() => openForceLink(`/admin/soldiers/soldiers?unit=${encodeURIComponent(unitRow.unitName)}`)}>
                    <td><strong>{unitRow.unitName}</strong></td>
                    <td>{unitRow.totalPersonnel}</td>
                    <td>{unitRow.available}</td>
                    <td>{unitRow.missing}</td>
                    <td>{unitRow.onLeave}</td>
                    <td>
                      <span className={`fmcc-pill fmcc-pill--${toForceStatusClass(toReadinessStatus(unitRow.qualityForceIndex))}`}>
                        {unitRow.qualityForceIndex || 0}%
                      </span>
                    </td>
                    <td>
                      <span className={`fmcc-pill fmcc-pill--${toForceStatusClass(toReadinessStatus(unitRow.combatReadiness))}`}>
                        {unitRow.combatReadiness || 0}%
                      </span>
                    </td>
                    <td>
                      <span className={`fmcc-pill fmcc-pill--${(unitRow.attentionCount || 0) > 0 ? 'danger' : 'success'}`}>
                        {unitRow.attentionCount || 0}
                      </span>
                    </td>
                    <td>
                      <div className="fmcc-progress">
                        <div className="fmcc-progress__track">
                          <div className={`fmcc-progress__fill fmcc-progress__fill--${toForceStatusClass(unitRow.status)}`} style={{ width: `${unitRow.readiness}%` }} />
                        </div>
                        <span>{unitRow.readiness}%</span>
                      </div>
                    </td>
                    <td>
                      <span className={`fmcc-pill fmcc-pill--${toForceStatusClass(unitRow.status)}`}>{toForceStatusLabel(unitRow.status)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {hasMissions && (
        <div className="fmcc__split">
          <section className="fmcc__section fmcc__section--mission">
            <div className="fmcc__section-head">
              <h4>Nhiệm vụ và lịch trực</h4>
              <span>{missionRows.length} nhiệm vụ • {missionsAtRisk} rủi ro</span>
            </div>
            <div className="fmcc__missions fmcc__scrollable fmcc__scrollable--missions">
              {missionRows.map((mission) => (
                <article key={mission.missionId} className="fmcc-mission">
                  <div className="fmcc-mission__head">
                    <strong>{mission.missionName}</strong>
                    <span className={`fmcc-pill fmcc-pill--${toMissionStatusClass(mission.status)}`}>{toMissionStatusLabel(mission.status)}</span>
                  </div>
                  <div className="fmcc-mission__meta">
                    <span>Ca: {mission.shift}</span>
                    <span>Quân số: {mission.assignedPersonnel}</span>
                    <span>Thiếu: {mission.missingAssignments}</span>
                  </div>
                  <div className="fmcc-progress fmcc-progress--mission">
                    <div className="fmcc-progress__track">
                      <div className={`fmcc-progress__fill fmcc-progress__fill--${toMissionStatusClass(mission.status)}`} style={{ width: `${mission.completion}%` }} />
                    </div>
                    <span>{mission.completion}%</span>
                  </div>
                  {mission.alert && <small className="fmcc-mission__alert">{mission.alert}</small>}
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

    </div>

  );
}

export default ForceMonitoringCommandCenter;
