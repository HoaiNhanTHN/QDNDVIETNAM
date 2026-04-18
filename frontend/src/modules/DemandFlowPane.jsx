import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import './DemandFlowPane.css';

const PRIORITY_META = {
  P1: { label: 'P1', className: 'is-p1' },
  P2: { label: 'P2', className: 'is-p2' },
  P3: { label: 'P3', className: 'is-p3' }
};

const WORKFLOW_COLUMNS = ['new', 'reviewing', 'applied', 'closed'];
const WORKFLOW_LABELS = {
  new: 'Mới tạo',
  reviewing: 'Đang thẩm định',
  applied: 'Đã áp dụng',
  closed: 'Đã đóng'
};
const WORKFLOW_NEXT = {
  new: { next: 'reviewing', cta: 'Đưa vào thẩm định' },
  reviewing: { next: 'applied', cta: 'Đánh dấu đã áp dụng' },
  applied: { next: 'closed', cta: 'Đóng vòng xử lý' },
  closed: null
};

const MAX_WORKFLOW_ITEMS_PER_LANE = 6;

const HORIZON_DAY_OPTIONS = [7, 30, 90];

const normalizeWorkflowLane = (status) => {
  const key = String(status || '').toLowerCase();
  if (['new', 'pending', 'open'].includes(key)) return 'new';
  if (['reviewing', 'in_progress', 'processing'].includes(key)) return 'reviewing';
  if (['applied', 'completed', 'done'].includes(key)) return 'applied';
  if (['closed', 'resolved', 'dismissed', 'cancelled'].includes(key)) return 'closed';
  return 'new';
};

const formatTargetLabel = (row, groupBy) => {
  if (!row) return '--';
  return groupBy === 'category' ? (row.category || row.target_key || '--') : (row.unit_id || row.target_key || '--');
};

const normalizeTrendText = (value) => {
  const text = String(value || '').toLowerCase();
  if (text.includes('tang') || text.includes('tăng')) return 'Tăng';
  if (text.includes('giam') || text.includes('giảm')) return 'Giảm';
  return 'Ổn định';
};

const getPeriodToDayFactor = (period) => {
  if (period === 'day') return 1;
  if (period === 'week') return 1 / 7;
  return 1 / 30;
};

const getPeriodDays = (period) => {
  if (period === 'day') return 1;
  if (period === 'week') return 7;
  return 30;
};

const scaleUsageToDays = (value, period, horizonDays) => {
  const baseDays = getPeriodDays(period);
  const safeDays = Math.max(1, Number(horizonDays || 30));
  const scaled = (Number(value || 0) / baseDays) * safeDays;
  if (!Number.isFinite(scaled) || scaled <= 0) return 0;
  return Math.max(0, Math.ceil(scaled));
};

const projectDemandMetrics = (row, demandPeriod, horizonDays) => {
  const basePredicted = Number(row?.predicted_usage || 0);
  const baseAdjusted = Number(row?.adjusted_usage || basePredicted || 0);
  const availableStock = Math.max(0, Number(row?.available_stock || 0));
  const projectedPredicted = scaleUsageToDays(basePredicted, demandPeriod, horizonDays);
  const projectedAdjusted = scaleUsageToDays(baseAdjusted, demandPeriod, horizonDays);
  const projectedShortage = Math.max(0, projectedAdjusted - availableStock);
  const dailyDemand = Math.max(0.0001, baseAdjusted * getPeriodToDayFactor(demandPeriod));
  const stockCoverageDays = availableStock <= 0 ? 0 : Math.floor(availableStock / dailyDemand);
  const stockCoverageMonths = Math.max(0, Number((stockCoverageDays / 30).toFixed(1)));
  return {
    projectedPredicted,
    projectedAdjusted,
    projectedShortage,
    availableStock,
    stockCoverageDays,
    stockCoverageMonths
  };
};

const computePriorityScore = (row, overrides = {}) => {
  const predictedUsage = Number(overrides.predictedUsage ?? row?.predicted_usage ?? 0);
  const adjustedUsage = Number(overrides.adjustedUsage ?? row?.adjusted_usage ?? predictedUsage ?? 0);
  const availableStock = Math.max(0, Number(overrides.availableStock ?? row?.available_stock ?? 0));
  const shortage = Math.max(0, Number(overrides.shortage ?? row?.shortage ?? (adjustedUsage - availableStock) ?? 0));
  const shortageWeight = Math.min(60, shortage * 4);
  const trend = normalizeTrendText(row?.trend || row?.demand_trend);
  const growthWeight = trend === 'Tăng' ? 20 : trend === 'Ổn định' ? 10 : 4;
  const stockRatio = adjustedUsage > 0 ? availableStock / adjustedUsage : 1;
  const lowStockWeight = stockRatio < 0.35 ? 25 : stockRatio < 0.65 ? 14 : 4;
  const confidence = Math.max(0, Math.min(1, Number(row?.confidence ?? 0.78)));
  const confidencePenalty = Math.round((1 - confidence) * 25);
  const score = shortageWeight + growthWeight + lowStockWeight + confidencePenalty;
  const priority = score >= 76 ? 'P1' : score >= 46 ? 'P2' : 'P3';
  return {
    score,
    priority,
    shortage,
    shortageWeight,
    growthWeight,
    lowStockWeight,
    confidencePenalty
  };
};

const getPriorityBusinessLabel = (priority) => {
  if (priority === 'P1') return 'Khẩn cấp';
  if (priority === 'P2') return 'Cần xử lý sớm';
  return 'Theo dõi định kỳ';
};

const formatCoverageText = (projected) => {
  if (!projected || Number(projected.projectedAdjusted || 0) <= 0) return 'Chưa phát sinh nhu cầu';
  if (Number(projected.stockCoverageMonths || 0) >= 24) return 'Trên 24 tháng';
  return `${projected.stockCoverageMonths} tháng`;
};

const toYmd = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
};

const IconGlyph = ({ type }) => {
  if (type === 'filter') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
      </svg>
    );
  }
  if (type === 'analyze') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    );
  }
  if (type === 'export') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
    );
  }
  if (type === 'plus') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
};

export function DemandKpiStrip({ kpis }) {
  return (
    <section className="dfp-kpi-strip">
      <article className="dfp-kpi-card">
        <small>Nhu cầu điều chỉnh</small>
        <strong>{kpis.adjustedTotal}</strong>
      </article>
      <article className="dfp-kpi-card">
        <small>Thiếu hụt</small>
        <strong>{kpis.shortageTotal}</strong>
      </article>
      <article className="dfp-kpi-card">
        <small>Điểm nóng P1</small>
        <strong>{kpis.hotspots}</strong>
      </article>
      <article className="dfp-kpi-card">
        <small>Tăng trưởng</small>
        <strong className={kpis.growthPct >= 0 ? 'is-up' : 'is-down'}>
          {kpis.growthPct >= 0 ? `+${kpis.growthPct}%` : `${kpis.growthPct}%`}
        </strong>
      </article>
      <article className="dfp-kpi-card">
        <small>Công việc mở</small>
        <strong>{kpis.openActions}</strong>
      </article>
      <article className="dfp-kpi-card">
        <small>Công việc quá hạn</small>
        <strong>{kpis.overdueActions}</strong>
      </article>
      <article className="dfp-kpi-card">
        <small>Đã áp dụng 7 ngày</small>
        <strong>{kpis.applied7d}</strong>
      </article>
      <article className="dfp-kpi-card">
        <small>Tỷ lệ đóng vòng 7 ngày</small>
        <strong>{kpis.closureRate7d}%</strong>
      </article>
    </section>
  );
}

function DemandCapabilityGuide({ horizonDays, demandExample, trendExample, anomalyExample, inventoryExample, allocationExample, lifecycleExample, procurementExample }) {
  return (
    <section className="dfp-card dfp-guide">
      <header className="dfp-card__header">
        <h4>AI làm gì cho bạn? (Bản dễ hiểu)</h4>
        <span>Nhìn 1 lần là hiểu luồng ra quyết định</span>
      </header>
      <div className="dfp-guide__grid">
        <article className="dfp-guide__item">
          <h5>1. Dự đoán nhu cầu trang bị</h5>
          <p>AI dự đoán đơn vị cần bao nhiêu trang bị trong {horizonDays} ngày tới.</p>
          <small>Ví dụ: {demandExample}</small>
        </article>
        <article className="dfp-guide__item">
          <h5>2. Phân tích xu hướng sử dụng</h5>
          <p>Cho biết nhu cầu đang tăng, giảm hay ổn định theo thời gian.</p>
          <small>Ví dụ: {trendExample}</small>
        </article>
        <article className="dfp-guide__item">
          <h5>3. Phát hiện bất thường</h5>
          <p>Nhận diện tăng đột biến hoặc giảm đột ngột so với mức bình thường.</p>
          <small>Ví dụ: {anomalyExample}</small>
        </article>
        <article className="dfp-guide__item">
          <h5>4. Tối ưu tồn kho</h5>
          <p>Đề xuất mức tồn nên giữ và thời điểm cần nhập thêm.</p>
          <small>Ví dụ: {inventoryExample}</small>
        </article>
        <article className="dfp-guide__item">
          <h5>5. Gợi ý phân bổ trang bị</h5>
          <p>Gợi ý chuyển từ nơi dư sang nơi thiếu để cân bằng nhanh.</p>
          <small>Ví dụ: {allocationExample}</small>
        </article>
        <article className="dfp-guide__item">
          <h5>6. Dự đoán hao mòn và vòng đời</h5>
          <p>Dự báo thiết bị nào sắp hỏng để chủ động bảo dưỡng/thay thế.</p>
          <small>Ví dụ: {lifecycleExample}</small>
        </article>
        <article className="dfp-guide__item">
          <h5>7. Gợi ý mua sắm</h5>
          <p>Đề xuất nên mua gì và mua bao nhiêu theo thiếu hụt thực tế.</p>
          <small>Ví dụ: {procurementExample}</small>
        </article>
      </div>
      <div className="dfp-guide__summary">
        <strong>Tóm tắt siêu ngắn:</strong>
        <span>Dự đoán = Cần bao nhiêu</span>
        <span>Xu hướng = Đang tăng hay giảm</span>
        <span>Bất thường = Có gì sai</span>
        <span>Tồn kho = Giữ bao nhiêu</span>
        <span>Phân bổ = Chuyển từ đâu</span>
        <span>Hao mòn = Khi nào hỏng</span>
        <span>Mua sắm = Nên mua gì</span>
      </div>
    </section>
  );
}

function DemandBusinessInsights({ rows, groupBy, demandPeriod, horizonDays }) {
  const insight = useMemo(() => {
    const sourceRows = Array.isArray(rows) ? rows : [];
    const topByShortage = sourceRows
      .map((row) => ({ row, projected: projectDemandMetrics(row, demandPeriod, horizonDays) }))
      .sort((a, b) => b.projected.projectedShortage - a.projected.projectedShortage)[0];

    const highDemandRows = sourceRows
      .map((row) => ({ row, projected: projectDemandMetrics(row, demandPeriod, horizonDays) }))
      .filter((item) => item.projected.projectedAdjusted >= Math.max(1, item.projected.availableStock * 0.9))
      .sort((a, b) => b.projected.projectedAdjusted - a.projected.projectedAdjusted)
      .slice(0, 3);

    const lowDemandHighStockRows = sourceRows
      .map((row) => ({ row, projected: projectDemandMetrics(row, demandPeriod, horizonDays) }))
      .filter((item) => item.projected.availableStock > item.projected.projectedAdjusted * 1.7)
      .sort((a, b) => (b.projected.availableStock - b.projected.projectedAdjusted) - (a.projected.availableStock - a.projected.projectedAdjusted))
      .slice(0, 3);

    return {
      topByShortage,
      highDemandRows,
      lowDemandHighStockRows
    };
  }, [rows, demandPeriod, horizonDays]);

  const topTarget = insight.topByShortage
    ? formatTargetLabel(insight.topByShortage.row, groupBy)
    : '--';

  return (
    <section className="dfp-insights">
      <article className="dfp-insight-card is-shortage">
        <h5>Nguy cơ thiếu hụt cao nhất ({horizonDays} ngày)</h5>
        <strong>{topTarget}</strong>
        <p>
          {insight.topByShortage
            ? `Thiếu dự kiến ${insight.topByShortage.projected.projectedShortage} đơn vị, tồn kho chỉ đủ khoảng ${insight.topByShortage.projected.stockCoverageMonths} tháng.`
            : 'Chưa đủ dữ liệu để tính thiếu hụt.'}
        </p>
      </article>

      <article className="dfp-insight-card is-demand">
        <h5>Nhóm cầu tăng cần giữ sẵn hàng</h5>
        <p>
          {insight.highDemandRows.length
            ? insight.highDemandRows.map((item) => formatTargetLabel(item.row, groupBy)).join(', ')
            : 'Không có nhóm cầu tăng rõ rệt theo bộ lọc hiện tại.'}
        </p>
      </article>

      <article className="dfp-insight-card is-overstock">
        <h5>Cầu thấp nhưng tồn cao</h5>
        <p>
          {insight.lowDemandHighStockRows.length
            ? insight.lowDemandHighStockRows.map((item) => formatTargetLabel(item.row, groupBy)).join(', ')
            : 'Không ghi nhận nhóm dư tồn đáng chú ý.'}
        </p>
      </article>
    </section>
  );
}

function formatDeadlineFromOffset(daysOffset) {
  const safeOffset = Math.max(0, Number(daysOffset || 0));
  const date = new Date();
  date.setDate(date.getDate() + safeOffset);
  return date.toLocaleDateString('vi-VN');
}

function parseDueDateLikeValue(rawValue) {
  const raw = String(rawValue || '').trim();
  if (!raw) return null;

  const ymd = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd) {
    const date = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const ym = raw.match(/^(\d{4})-(\d{2})$/);
  if (ym) {
    const year = Number(ym[1]);
    const monthIndex = Number(ym[2]) - 1;
    const date = new Date(year, monthIndex + 1, 0);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const yw = raw.match(/^(\d{4})-W(\d{2})$/i);
  if (yw) {
    const year = Number(yw[1]);
    const week = Number(yw[2]);
    if (week < 1 || week > 53) return null;
    const jan4 = new Date(year, 0, 4);
    const day = jan4.getDay() || 7;
    const mondayWeek1 = new Date(jan4);
    mondayWeek1.setDate(jan4.getDate() - day + 1);
    const weekEnd = new Date(mondayWeek1);
    weekEnd.setDate(mondayWeek1.getDate() + ((week - 1) * 7) + 6);
    return Number.isNaN(weekEnd.getTime()) ? null : weekEnd;
  }

  return null;
}

function formatDueDateFull(rawValue) {
  const parsed = parseDueDateLikeValue(rawValue);
  if (parsed) return parsed.toLocaleDateString('vi-VN');
  return String(rawValue || '--');
}

function DemandExecutiveSummary({ summary }) {
  if (!summary) return null;

  return (
    <section className="dfp-card dfp-exec">
      <header className="dfp-card__header">
        <h4>Kết luận điều hành từ AI</h4>
        <span>Đọc nhanh để ra quyết định ngay</span>
      </header>

      <div className="dfp-exec__story">
        <article className="dfp-exec__card is-demand">
          <h5>1) Nhu cầu</h5>
          <p>{summary.demandLine}</p>
        </article>
        <article className="dfp-exec__card is-stock">
          <h5>2) Tồn kho</h5>
          <p>{summary.stockLine}</p>
        </article>
        <article className="dfp-exec__card is-action">
          <h5>3) Hành động cần làm</h5>
          <p>{summary.actionLine}</p>
        </article>
      </div>

      <div className="dfp-exec__chips">
        {summary.quickChips.map((chip) => (
          <span key={chip}>{chip}</span>
        ))}
      </div>
    </section>
  );
}

function DemandPastFutureUsage({ rows, groupBy }) {
  return (
    <section className="dfp-card">
      <header className="dfp-card__header">
        <h4>Quá khứ vs Tương lai theo trang bị</h4>
        <span>AI dùng dữ liệu kho + lịch sử huấn luyện để dự báo</span>
      </header>
      <div className="dfp-table-wrap">
        <table className="dfp-table">
          <thead>
            <tr>
              <th>Trang bị/Nhóm</th>
              <th>Quá khứ 28 ngày</th>
              <th>Dự báo 30 ngày tới</th>
              <th>Xu hướng</th>
              <th>Diễn giải</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={`pf-${idx}-${row.target}`}>
                <td>{row.target}</td>
                <td>{row.pastUsage}</td>
                <td>{row.futureUsage}</td>
                <td>
                  <span className={`dfp-trend-inline ${row.deltaPct > 0 ? 'is-up' : row.deltaPct < 0 ? 'is-down' : 'is-neutral'}`}>
                    {row.deltaPct > 0 ? `Tăng ${Math.abs(row.deltaPct)}%` : row.deltaPct < 0 ? `Giảm ${Math.abs(row.deltaPct)}%` : 'Ổn định'}
                  </span>
                </td>
                <td>{row.deltaPct > 0 ? 'Nhu cầu tăng, cần theo dõi đủ hàng.' : row.deltaPct < 0 ? 'Nhu cầu giảm, tránh đặt dư.' : 'Nhu cầu ổn định theo kỳ.'}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan="5" className="dfp-empty-inline">Chưa có dữ liệu quá khứ/tương lai để so sánh.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="dfp-note-inline">Gợi ý đọc nhanh: số tương lai cao hơn quá khứ nghĩa là kỳ tới dùng nhiều hơn, cần chuẩn bị trước kho.</p>
    </section>
  );
}

function DemandUnitAnomalyPanel({ rows }) {
  return (
    <section className="dfp-card">
      <header className="dfp-card__header">
        <h4>Phát hiện bất thường theo đơn vị</h4>
        <span>Tăng đột biến hoặc giảm đột ngột trong nhu cầu huấn luyện</span>
      </header>
      <div className="dfp-anomaly-list">
        {rows.map((item, idx) => (
          <article key={`unit-anomaly-${idx}-${item.unit}`} className={`dfp-anomaly-item ${item.level === 'HIGH' ? 'is-high' : 'is-medium'}`}>
            <strong>{item.unit}</strong>
            <p>{item.message}</p>
          </article>
        ))}
        {!rows.length && <p className="dfp-empty-inline">Không phát hiện đơn vị có biến động bất thường trong kỳ hiện tại.</p>}
      </div>
    </section>
  );
}

function DemandReplenishmentAlerts({ rows }) {
  return (
    <section className="dfp-card dfp-replenish">
      <header className="dfp-card__header">
        <h4>Cảnh báo nhập kho theo nhu cầu</h4>
        <span>Trang bị nào thiếu, nên nhập bao nhiêu, trước ngày nào</span>
      </header>
      <div className="dfp-table-wrap">
        <table className="dfp-table">
          <thead>
            <tr>
              <th>Trang bị/Nhóm</th>
              <th>Thiếu dự kiến</th>
              <th>Nên nhập thêm</th>
              <th>Nhập trước ngày</th>
              <th>Mức độ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={`replenish-${idx}-${row.target}`}>
                <td>{row.target}</td>
                <td>{row.shortage}</td>
                <td>{row.recommendedQty}</td>
                <td>{row.deadlineText}</td>
                <td>
                  <span className={`dfp-priority-pill ${row.priority === 'P1' ? 'is-p1' : row.priority === 'P2' ? 'is-p2' : 'is-p3'}`}>
                    {row.priority}
                  </span>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan="5" className="dfp-empty-inline">Chưa có cảnh báo thiếu hụt cần nhập kho ngay.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DemandTrendChart({
  chartPastRows,
  chartFutureRows,
  chartPastMax,
  chartFutureMax,
  scenarioFactor,
  onScenarioChange,
  demandPeriod,
  horizonDays,
  sourceLabel,
  isLoading
}) {
  const scenarioMultiplier = Math.max(0.1, Number(scenarioFactor || 100) / 100);
  return (
    <section className="dfp-card">
      <header className="dfp-card__header">
        <h4>Xu hướng sử dụng: Quá khứ vs Dự báo</h4>
        <span>{sourceLabel}</span>
      </header>

      <div className="dfp-scenario-switcher" role="group" aria-label="Kịch bản nhu cầu">
        {[85, 100, 115, 130].map((factor) => (
          <button
            key={factor}
            type="button"
            className={`dfp-scenario-btn ${scenarioFactor === factor ? 'is-active' : ''}`}
            onClick={() => onScenarioChange(factor)}
          >
            {factor === 100 ? 'Cơ sở 100%' : `${factor > 100 ? 'Tăng' : 'Giảm'} ${Math.abs(factor - 100)}%`}
          </button>
        ))}
      </div>

      <div className="dfp-chart-grid">
        <div>
          <h5>Quá khứ ({demandPeriod === 'day' ? 'ngày' : demandPeriod === 'week' ? 'tuần' : 'tháng'})</h5>
          <div className="dfp-bars">
            {chartPastRows.map((row) => (
              <div key={`past-${row.label}`} className="dfp-bar-row">
                <span>{row.label}</span>
                <div className="dfp-bar-track is-past">
                  <div className="dfp-bar-fill" style={{ width: `${Math.min(100, (Number(row.value || 0) / chartPastMax) * 100)}%` }} />
                </div>
                <strong>{row.value}</strong>
              </div>
            ))}
            {!chartPastRows.length && <p className="dfp-empty-inline">Chưa có dữ liệu quá khứ theo bộ lọc.</p>}
          </div>
        </div>

        <div>
          <h5>Dự báo AI cho {horizonDays} ngày</h5>
          <div className="dfp-bars">
            {chartFutureRows.map((row) => (
              <div key={`future-${row.label}`} className="dfp-bar-row">
                <span>{row.label}</span>
                <div className="dfp-bar-track is-future">
                  <div className="dfp-bar-fill" style={{ width: `${Math.min(100, (Number(row.value || 0) / chartFutureMax) * 100)}%` }} />
                </div>
                <strong>{Math.max(0, Math.round(scaleUsageToDays(row.value, demandPeriod, horizonDays) * scenarioMultiplier))}</strong>
              </div>
            ))}
            {!chartFutureRows.length && <p className="dfp-empty-inline">Chưa có dữ liệu dự báo theo bộ lọc.</p>}
          </div>
        </div>
      </div>

      <p className="dfp-note-inline">
        Kịch bản hiện tại: <strong>{scenarioFactor}%</strong>. Số bên cột dự báo đã được điều chỉnh theo kịch bản này.
      </p>

      {isLoading && <div className="dfp-state dfp-state--loading">Đang cập nhật xu hướng...</div>}
    </section>
  );
}

export function DemandPriorityBoard({ rows, groupBy, onCreateSingle, loadingKey, demandPeriod, horizonDays }) {
  return (
    <section className="dfp-card">
      <header className="dfp-card__header">
        <h4>Ma trận ưu tiên theo {horizonDays} ngày</h4>
        <span>Ưu tiên hành động theo P1/P2/P3</span>
      </header>

      <div className="dfp-priority-list">
        {rows.map((row) => {
          const target = formatTargetLabel(row, groupBy);
          const projected = projectDemandMetrics(row, demandPeriod, horizonDays);
          const scoreData = computePriorityScore(row, {
            predictedUsage: projected.projectedPredicted,
            adjustedUsage: projected.projectedAdjusted,
            availableStock: projected.availableStock,
            shortage: projected.projectedShortage
          });
          const priority = scoreData.priority;
          const meta = PRIORITY_META[priority];
          const rowKey = `${target}-${row.date_bucket || row.date || demandPeriod}`;
          const isLoading = loadingKey === rowKey;
          const shortage = projected.projectedShortage;
          const reorderInDays = projected.stockCoverageDays <= 0 ? 0 : Math.max(0, projected.stockCoverageDays - 15);
          const reorderDeadline = formatDeadlineFromOffset(reorderInDays);

          const reorderText = shortage > 0
            ? (projected.stockCoverageDays <= 15
              ? `Nhập ngay, hạn hoàn tất trước ${reorderDeadline}`
              : `Nên nhập trước ${reorderDeadline}`)
            : 'Chưa cần nhập thêm';

          return (
            <article key={rowKey} className={`dfp-priority-item ${meta.className}`}>
              <div className="dfp-priority-item__head">
                <span className={`dfp-priority-pill ${meta.className}`}>{meta.label}</span>
                <strong>{target}</strong>
                <small className="dfp-priority-item__label">{getPriorityBusinessLabel(priority)}</small>
              </div>
              <div className="dfp-priority-item__meta">
                <span>Dự báo {horizonDays} ngày: {projected.projectedPredicted}</span>
                <span>Nhu cầu điều phối: {projected.projectedAdjusted}</span>
                <span>{shortage > 0 ? `Thiếu ${shortage}` : 'Đủ kho'}</span>
                <span>Phủ kho: {formatCoverageText(projected)}</span>
                <span>{reorderText}</span>
                <span>Độ ưu tiên AI: {scoreData.score}</span>
              </div>
              <small className="dfp-priority-item__formula">AI ưu tiên mục này do thiếu hụt, xu hướng nhu cầu và mức tồn hiện tại.</small>
              <button
                type="button"
                className="dfp-btn dfp-btn--primary"
                onClick={() => onCreateSingle(row, projected.projectedAdjusted)}
                disabled={isLoading}
              >
                {isLoading ? 'Đang tạo...' : 'Tạo điều phối'}
              </button>
            </article>
          );
        })}
        {!rows.length && <div className="dfp-state">Không có mục ưu tiên theo bộ lọc hiện tại.</div>}
      </div>
    </section>
  );
}

export function DemandActionBoard({ workflowActions, demandRows, demandBatchCreated, sourceLabel, onWorkflowStatusChange }) {
  const [statusLoadingId, setStatusLoadingId] = useState('');
  const [noteDrafts, setNoteDrafts] = useState({});

  const rows = useMemo(() => {
    const fromWorkflow = (Array.isArray(workflowActions) ? workflowActions : [])
      .filter((item) => {
        const title = String(item?.title || '').toLowerCase();
        const desc = String(item?.description || '').toLowerCase();
        const actionType = String(item?.action_type || '').toLowerCase();
        const category = String(item?.category || '').toLowerCase();
        return category === 'demand_coordination' || title.includes('điều phối nhu cầu') || desc.includes('nhu cầu') || actionType.includes('demand');
      })
      .map((item) => ({
        id: item?.action_id || item?.id || `${item?.title || 'wf'}-${item?.created_at || ''}`,
        actionId: item?.action_id || item?.id,
        title: String(item?.title || '').trim() || 'Điều phối nhu cầu',
        lane: normalizeWorkflowLane(item?.status),
        status: String(item?.status || 'new'),
        ref: item?.source_ref?.equipment_id || item?.source_ref?.target || '--',
        dueDate: item?.payload?.due_date || item?.payload?.date_bucket || null,
        updatedAt: item?.updated_at || item?.created_at || null
      }));

    if (fromWorkflow.length > 0) return fromWorkflow;

    const fromBatch = (Array.isArray(demandBatchCreated) ? demandBatchCreated : []).map((item, idx) => ({
      id: `batch-${item.targetName}-${idx}`,
      actionId: null,
      title: `Điều phối ${item.targetName}`,
      lane: item.ok ? 'applied' : 'reviewing',
      status: item.ok ? 'applied' : 'reviewing',
      ref: sourceLabel,
      dueDate: null,
      updatedAt: null
    }));

    if (fromBatch.length > 0) return fromBatch;

    return (Array.isArray(demandRows) ? demandRows : []).slice(0, 6).map((item, idx) => ({
      id: `draft-${idx}`,
      actionId: null,
      title: `Điều phối ${item?.category || item?.unit_id || '--'}`,
      lane: 'new',
      status: 'new',
      ref: sourceLabel,
      dueDate: null,
      updatedAt: null
    }));
  }, [workflowActions, demandBatchCreated, demandRows, sourceLabel]);

  const grouped = useMemo(() => {
    const map = { new: [], reviewing: [], applied: [], closed: [] };
    rows.forEach((row) => {
      map[row.lane]?.push(row);
    });
    return map;
  }, [rows]);

  const getStatusLabel = (status) => {
    const lane = normalizeWorkflowLane(status);
    return WORKFLOW_LABELS[lane] || 'Mới tạo';
  };

  const toReadableTitle = (title) => {
    const raw = String(title || '').trim();
    if (!raw) return 'Điều phối nhu cầu';
    const lower = raw.toLowerCase();
    if (lower.includes('demand') || lower.includes('điều phối')) {
      return raw.startsWith('Điều phối nhu cầu') ? raw : `Điều phối nhu cầu: ${raw.replace(/^.*?:\s*/i, '')}`;
    }
    return raw;
  };

  const changeStatus = async (item) => {
    if (!item?.actionId || statusLoadingId) return;
    const lane = normalizeWorkflowLane(item.status);
    const next = WORKFLOW_NEXT[lane];
    if (!next) return;
    const note = String(noteDrafts[item.id] || '').trim();
    if (typeof onWorkflowStatusChange !== 'function') return;
    try {
      setStatusLoadingId(item.id);
      await onWorkflowStatusChange(item.actionId, next.next, note);
      setNoteDrafts((prev) => ({ ...prev, [item.id]: '' }));
    } finally {
      setStatusLoadingId('');
    }
  };

  return (
    <section className="dfp-card">
      <header className="dfp-card__header">
        <h4>Bảng luồng hành động</h4>
        <span>Luồng xử lý điều phối nhu cầu theo 4 trạng thái nghiệp vụ</span>
      </header>
      <div className="dfp-action-board">
        {WORKFLOW_COLUMNS.map((lane) => (
          <div key={lane} className={`dfp-action-col dfp-action-col--${lane}`}>
            <h5>{WORKFLOW_LABELS[lane]} <span>({grouped[lane].length})</span></h5>
            {grouped[lane].slice(0, MAX_WORKFLOW_ITEMS_PER_LANE).map((item) => (
              <article key={item.id} className="dfp-action-card">
                <strong>{toReadableTitle(item.title)}</strong>
                <small>Trạng thái: {getStatusLabel(item.status)}</small>
                <small>Tham chiếu: {item.ref}</small>
                {item.dueDate && <small>Hạn xử lý: {formatDueDateFull(item.dueDate)}</small>}
                {item.actionId && WORKFLOW_NEXT[normalizeWorkflowLane(item.status)] && (
                  <>
                    <textarea
                      className="dfp-input"
                      rows={2}
                      value={noteDrafts[item.id] || ''}
                      onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="Ghi chú xử lý..."
                    />
                    <button
                      type="button"
                      className="dfp-btn dfp-btn--primary"
                      onClick={() => changeStatus(item)}
                      disabled={statusLoadingId === item.id}
                    >
                      {statusLoadingId === item.id ? 'Đang cập nhật...' : WORKFLOW_NEXT[normalizeWorkflowLane(item.status)].cta}
                    </button>
                  </>
                )}
              </article>
            ))}
            {grouped[lane].length > MAX_WORKFLOW_ITEMS_PER_LANE && (
              <p className="dfp-empty-inline">+{grouped[lane].length - MAX_WORKFLOW_ITEMS_PER_LANE} mục, tiếp tục cuộn để xem thêm theo kỳ sau.</p>
            )}
            {grouped[lane].length === 0 && <p className="dfp-empty-inline">Không có mục</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

export function DemandTable({ rows, groupBy, demandPeriod, horizonDays }) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('projected_adjusted');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const next = (Array.isArray(rows) ? rows : []).filter((row) => {
      if (!q) return true;
      const target = formatTargetLabel(row, groupBy).toLowerCase();
      return target.includes(q);
    });

    const getSortValue = (row, key) => {
      const projected = projectDemandMetrics(row, demandPeriod, horizonDays);
      if (key === 'projected_adjusted') return projected.projectedAdjusted;
      if (key === 'projected_shortage') return projected.projectedShortage;
      if (key === 'projected_predicted') return projected.projectedPredicted;
      if (key === 'stock_coverage') return projected.stockCoverageMonths;
      if (key === 'available_stock') return projected.availableStock;
      return Number(row?.[key] || 0);
    };

    next.sort((a, b) => {
      const va = Number(getSortValue(a, sortBy) || 0);
      const vb = Number(getSortValue(b, sortBy) || 0);
      return sortDir === 'asc' ? va - vb : vb - va;
    });

    return next;
  }, [rows, groupBy, search, sortBy, sortDir, demandPeriod, horizonDays]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <section className="dfp-card">
      <header className="dfp-card__header">
        <h4>Bảng chi tiết nhu cầu</h4>
        <span>Kỳ kế hoạch {horizonDays} ngày</span>
      </header>

      <div className="dfp-table-tools">
        <div className="dfp-search">
          <span className="dfp-search__icon"><IconGlyph type="search" /></span>
          <input
            type="text"
            className="dfp-input"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo loại hoặc đơn vị..."
          />
        </div>
        <select className="dfp-input" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="projected_adjusted">Sắp xếp theo nhu cầu điều phối</option>
          <option value="projected_shortage">Sắp xếp theo thiếu hụt</option>
          <option value="projected_predicted">Sắp xếp theo dự báo</option>
          <option value="stock_coverage">Sắp xếp theo độ phủ kho</option>
          <option value="available_stock">Sắp xếp theo tồn kho</option>
        </select>
        <select className="dfp-input" value={sortDir} onChange={(e) => setSortDir(e.target.value)}>
          <option value="desc">Giảm dần</option>
          <option value="asc">Tăng dần</option>
        </select>
      </div>

      <div className="dfp-table-wrap">
        <table className="dfp-table">
          <thead>
            <tr>
              <th>Đối tượng</th>
              <th>Dự báo {horizonDays} ngày</th>
              <th>Nhu cầu điều phối</th>
              <th>Tồn kho</th>
              <th>Thiếu hụt</th>
              <th>Độ phủ kho</th>
              <th>Mức ưu tiên</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, idx) => {
              const target = formatTargetLabel(row, groupBy);
              const projected = projectDemandMetrics(row, demandPeriod, horizonDays);
              const priority = computePriorityScore(row, {
                predictedUsage: projected.projectedPredicted,
                adjustedUsage: projected.projectedAdjusted,
                availableStock: projected.availableStock,
                shortage: projected.projectedShortage
              }).priority;
              const meta = PRIORITY_META[priority];
              return (
                <tr key={`${target}-${row.date_bucket || row.date || idx}-${demandPeriod}`}>
                  <td>{target}</td>
                  <td>{projected.projectedPredicted}</td>
                  <td>{projected.projectedAdjusted}</td>
                  <td>{projected.availableStock}</td>
                  <td>{projected.projectedShortage}</td>
                  <td>{formatCoverageText(projected)}</td>
                  <td><span className={`dfp-priority-pill ${meta.className}`}>{meta.label}</span></td>
                </tr>
              );
            })}
            {!pageRows.length && (
              <tr>
                <td colSpan="7" className="dfp-empty-inline">Không có dữ liệu phù hợp bộ lọc hiện tại.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="dfp-pagination">
        <button type="button" className="dfp-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1}>Trước</button>
        <span>Trang {safePage}/{totalPages}</span>
        <button type="button" className="dfp-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages}>Sau</button>
      </div>
    </section>
  );
}

function DemandFlowPane({
  hasActiveSourceData,
  forecastLoading,
  forecastSource,
  showDemandFilters,
  setShowDemandFilters,
  demandPeriod,
  setDemandPeriod,
  demandGroupBy,
  setDemandGroupBy,
  demandCategory,
  setDemandCategory,
  demandCategoryOptions,
  demandScenarioFactor,
  setDemandScenarioFactor,
  demandPriorityRows,
  demandScenarioRows,
  chartPastRows,
  chartFutureRows,
  chartPastMax,
  chartFutureMax,
  demandTotalAdjusted,
  demandTotalShortage,
  demandGrowthPct,
  demandCriticalCount,
  demandActionLoadingKey,
  demandActionMessage,
  demandAutoAlertHint,
  demandBatchCreated,
  demandSourceLabel,
  demandMeta,
  demandHighlights,
  demandSmartAnalysis,
  demandByCategoryStats,
  demandByUnitStats,
  demandUnitRows,
  lifecycleRows,
  workflowActions,
  demandEffectiveness,
  onAnalyze,
  onCreateBatch,
  onCreateSingle,
  onWorkflowStatusChange,
  onDismissFeedback,
  onExportCsv
}) {
  const [horizonDays, setHorizonDays] = useState(30);
  const [resourceOptimization, setResourceOptimization] = useState(null);
  const openActions = Number(demandEffectiveness?.open_actions || 0);

  useEffect(() => {
    let mounted = true;
    if (!hasActiveSourceData) {
      setResourceOptimization(null);
      return () => {
        mounted = false;
      };
    }

    api.ai.resourceOptimization()
      .then((result) => {
        if (!mounted) return;
        setResourceOptimization(result || null);
      })
      .catch(() => {
        if (!mounted) return;
        setResourceOptimization(null);
      });

    return () => {
      mounted = false;
    };
  }, [hasActiveSourceData]);

  const trendSummary = useMemo(() => {
    const sourceRows = Array.isArray(demandByCategoryStats) ? demandByCategoryStats : [];
    const rows = sourceRows.map((row) => {
      const historical = Number(row?.historical_28d_usage || 0);
      const predicted30 = Number(row?.predicted_next_30d || 0);
      const growthPct = historical > 0 ? Math.round(((predicted30 - historical) / historical) * 100) : 0;
      const direction = growthPct >= 5 ? 'UP' : growthPct <= -5 ? 'DOWN' : 'STABLE';
      return {
        ...row,
        growthPct,
        direction
      };
    });

    return {
      topUp: rows.filter((r) => r.direction === 'UP').sort((a, b) => b.growthPct - a.growthPct).slice(0, 5),
      topDown: rows.filter((r) => r.direction === 'DOWN').sort((a, b) => a.growthPct - b.growthPct).slice(0, 5)
    };
  }, [demandByCategoryStats]);

  const anomalyRows = useMemo(() => {
    const rows = [];
    const pastValues = (Array.isArray(chartPastRows) ? chartPastRows : []).map((item) => Number(item?.value || 0));
    const avg = pastValues.length ? pastValues.reduce((sum, n) => sum + n, 0) / pastValues.length : 0;
    const variance = pastValues.length
      ? pastValues.reduce((sum, n) => sum + ((n - avg) ** 2), 0) / pastValues.length
      : 0;
    const std = Math.sqrt(variance);
    const latest = pastValues[pastValues.length - 1] ?? 0;

    if (pastValues.length >= 5 && latest > avg + (std * 1.8)) {
      rows.push({
        id: 'spike',
        level: latest > avg + (std * 2.6) ? 'HIGH' : 'MEDIUM',
        message: `Tiêu thụ tăng đột biến: mốc mới nhất ${latest}, cao hơn nền trung bình ${Math.round(avg)}.`
      });
    }
    if (pastValues.length >= 5 && latest < Math.max(0, avg - (std * 1.8))) {
      rows.push({
        id: 'drop',
        level: 'MEDIUM',
        message: `Tiêu thụ giảm bất thường: mốc mới nhất ${latest}, thấp hơn rõ rệt so với mức nền.`
      });
    }

    (Array.isArray(demandScenarioRows) ? demandScenarioRows : []).slice(0, 8).forEach((row, idx) => {
      const projected = projectDemandMetrics(row, demandPeriod, horizonDays);
      const ratio = projected.projectedAdjusted > 0 ? projected.projectedShortage / projected.projectedAdjusted : 0;
      if (ratio < 0.2) return;
      rows.push({
        id: `shortage-${idx}`,
        level: ratio >= 0.45 ? 'HIGH' : 'MEDIUM',
        message: `${formatTargetLabel(row, demandGroupBy)} thiếu ${projected.projectedShortage} đơn vị cho ${horizonDays} ngày tới.`
      });
    });

    return rows.slice(0, 6);
  }, [chartPastRows, demandScenarioRows, demandPeriod, horizonDays, demandGroupBy]);

  const allocationSuggestions = useMemo(() => {
    const unitRows = Array.isArray(demandUnitRows) ? demandUnitRows : [];
    const unitProjected = unitRows.map((row) => ({ row, projected: projectDemandMetrics(row, demandPeriod, horizonDays) }));
    const deficits = unitProjected
      .filter((item) => item.projected.projectedShortage > 0)
      .sort((a, b) => b.projected.projectedShortage - a.projected.projectedShortage);
    const surpluses = unitProjected
      .filter((item) => item.projected.availableStock > item.projected.projectedAdjusted * 1.2)
      .map((item) => ({
        ...item,
        transferable: Math.max(0, Math.floor(item.projected.availableStock - item.projected.projectedAdjusted * 1.1))
      }))
      .filter((item) => item.transferable > 0)
      .sort((a, b) => b.transferable - a.transferable);

    const suggestions = [];
    deficits.forEach((need) => {
      const donor = surpluses.find((s) => s.transferable > 0);
      if (!donor) return;
      const qty = Math.max(1, Math.min(need.projected.projectedShortage, donor.transferable));
      donor.transferable -= qty;
      suggestions.push({
        from: formatTargetLabel(donor.row, 'unit'),
        to: formatTargetLabel(need.row, 'unit'),
        quantity: qty
      });
    });

    if (suggestions.length > 0) return suggestions.slice(0, 5);

    const fallback = Array.isArray(resourceOptimization?.action_candidates?.redistribution)
      ? resourceOptimization.action_candidates.redistribution
      : [];

    return fallback.slice(0, 5).map((item) => ({
      from: 'Kho/đơn vị dư tải',
      to: item?.equipment_name || item?.equipment_id || '--',
      quantity: 1,
      note: item?.message || 'Đề xuất điều phối từ AI tối ưu tài nguyên'
    }));
  }, [demandUnitRows, demandPeriod, horizonDays, resourceOptimization]);

  const procurementRecommendations = useMemo(() => {
    return (Array.isArray(demandPriorityRows) ? demandPriorityRows : [])
      .map((row) => {
        const projected = projectDemandMetrics(row, demandPeriod, horizonDays);
        if (projected.projectedShortage <= 0) return null;
        const safetyQty = Math.ceil(projected.projectedAdjusted * 0.15);
        const buyQty = projected.projectedShortage + safetyQty;
        const reorderInDays = projected.stockCoverageDays <= 0 ? 0 : Math.max(0, projected.stockCoverageDays - 10);
        return {
          target: formatTargetLabel(row, demandGroupBy),
          buyQty,
          reorderInDays
        };
      })
      .filter(Boolean)
      .slice(0, 8);
  }, [demandPriorityRows, demandGroupBy, demandPeriod, horizonDays]);

  const aiNarratives = useMemo(() => {
    const narratives = [];
    const fromHighlights = demandHighlights || {};
    if (fromHighlights.month_growth) narratives.push(fromHighlights.month_growth);
    if (fromHighlights.top_unit) narratives.push(fromHighlights.top_unit);
    if (fromHighlights.shortage_focus) narratives.push(fromHighlights.shortage_focus);
    (Array.isArray(demandSmartAnalysis) ? demandSmartAnalysis : []).forEach((text) => {
      if (text) narratives.push(String(text));
    });
    if (procurementRecommendations[0]) {
      narratives.push(`Đơn vị/nhóm ${procurementRecommendations[0].target} cần bổ sung khoảng ${procurementRecommendations[0].buyQty} đơn vị trong ${horizonDays} ngày tới.`);
    }
    return Array.from(new Set(narratives)).slice(0, 6);
  }, [demandHighlights, demandSmartAnalysis, procurementRecommendations, horizonDays]);

  const guideExamples = useMemo(() => {
    const demandTop = demandPriorityRows?.[0];
    const demandTarget = demandTop ? formatTargetLabel(demandTop, demandGroupBy) : 'Đơn vị A';
    const demandProjected = demandTop ? projectDemandMetrics(demandTop, demandPeriod, horizonDays).projectedAdjusted : 120;

    const trendTop = trendSummary.topUp?.[0];
    const trendText = trendTop
      ? `${trendTop.category || 'Nhóm trang bị'} đang tăng ${Math.abs(Number(trendTop.growthPct || 0))}%`
      : 'Thiết bị liên lạc đang được dùng nhiều hơn 25%';

    const anomalyText = anomalyRows?.[0]?.message || 'Kho A đột nhiên dùng đạn gấp 2 lần so với bình thường';

    const inventoryTop = procurementRecommendations?.[0];
    const inventoryText = inventoryTop
      ? `Nên nhập thêm ${inventoryTop.buyQty} đơn vị cho ${inventoryTop.target}`
      : 'Nên nhập thêm 300 thiết bị trong 7 ngày tới';

    const allocationTop = allocationSuggestions?.[0];
    const allocationText = allocationTop
      ? `Chuyển ${allocationTop.quantity} thiết bị từ ${allocationTop.from} sang ${allocationTop.to}`
      : 'Chuyển 50 thiết bị từ Kho B sang Kho A';

    const lifecycleTop = (Array.isArray(lifecycleRows) ? lifecycleRows : [])[0];
    const lifecycleText = lifecycleTop
      ? `${lifecycleTop.equipment_name || lifecycleTop.equipment_id || 'Thiết bị'} có thể hỏng trong ${Math.max(1, Number(lifecycleTop.days_until || 10))} ngày nữa`
      : 'Thiết bị này có thể hỏng trong 10 ngày nữa';

    const procurementText = inventoryTop
      ? `Nên mua thêm ${inventoryTop.buyQty} bộ ${inventoryTop.target} trong kỳ này`
      : 'Nên mua thêm 200 bộ quân trang trong tháng này';

    return {
      demandText: `Trong ${horizonDays} ngày tới, ${demandTarget} cần khoảng ${demandProjected} đơn vị.`,
      trendText,
      anomalyText,
      inventoryText,
      allocationText,
      lifecycleText,
      procurementText
    };
  }, [demandPriorityRows, demandGroupBy, demandPeriod, horizonDays, trendSummary, anomalyRows, procurementRecommendations, allocationSuggestions, lifecycleRows]);

  const executiveSummary = useMemo(() => {
    const topPriority = (Array.isArray(demandPriorityRows) ? demandPriorityRows : [])[0] || null;
    const topProcurement = (Array.isArray(procurementRecommendations) ? procurementRecommendations : [])[0] || null;
    const topTrend = (trendSummary?.topUp || [])[0] || null;
    const topAnomaly = (Array.isArray(anomalyRows) ? anomalyRows : [])[0] || null;
    const topLifecycle = (Array.isArray(lifecycleRows) ? lifecycleRows : [])[0] || null;

    if (!topPriority && !topProcurement && !topTrend) return null;

    const targetName = topProcurement?.target || (topPriority ? formatTargetLabel(topPriority, demandGroupBy) : 'nhóm trọng điểm');
    const projected = topPriority ? projectDemandMetrics(topPriority, demandPeriod, horizonDays) : null;
    const demandAmount = projected?.projectedAdjusted ?? Math.max(0, Number(topProcurement?.buyQty || 0));
    const shortageAmount = projected?.projectedShortage ?? Math.max(0, Number(topProcurement?.buyQty || 0));
    const buyQty = Math.max(0, Number(topProcurement?.buyQty || shortageAmount || 0));
    const reorderInDays = Math.max(0, Number(topProcurement?.reorderInDays || 0));
    const deadlineText = formatDeadlineFromOffset(reorderInDays);
    const trendPct = Number(topTrend?.growthPct || 0);
    const trendLine = topTrend
      ? `${topTrend.category || targetName} tăng khoảng ${Math.abs(trendPct)}% so với kỳ trước`
      : `nhu cầu ${targetName} đang có xu hướng tăng`;

    const demandLine = `Trong ${horizonDays} ngày tới, AI dự báo ${trendLine}, nhu cầu cần đáp ứng khoảng ${demandAmount} đơn vị.`;
    const stockLine = shortageAmount > 0
      ? `Tồn kho hiện tại chưa đủ cho ${targetName}, thiếu khoảng ${shortageAmount} đơn vị để tránh gián đoạn.`
      : `Tồn kho hiện tại cơ bản đáp ứng nhu cầu cho ${targetName}, tiếp tục theo dõi để tránh phát sinh thiếu hụt.`;
    const actionLine = buyQty > 0
      ? `Khuyến nghị tạo phiếu mua sắm ${buyQty} đơn vị cho ${targetName} và hoàn tất đặt mua trước ngày ${deadlineText}.`
      : `Chưa cần mua thêm ngay, ưu tiên rà soát phân bổ và theo dõi tín hiệu mới trong kỳ.`;

    const quickChips = [
      `Đối tượng trọng điểm: ${targetName}`,
      `Nhu cầu dự báo: ${demandAmount}`,
      shortageAmount > 0 ? `Thiếu hụt: ${shortageAmount}` : 'Thiếu hụt: không đáng kể',
      buyQty > 0 ? `Đề xuất mua: ${buyQty}` : 'Đề xuất mua: chưa cần',
      buyQty > 0 ? `Hạn nhập: ${deadlineText}` : 'Hạn nhập: theo dõi thêm'
    ];

    if (topAnomaly?.message) {
      quickChips.push(`Cảnh báo: ${topAnomaly.message}`);
    }
    if (topLifecycle) {
      quickChips.push(`Vòng đời: ${topLifecycle.equipment_name || topLifecycle.equipment_id || 'Thiết bị'} còn khoảng ${Math.max(1, Number(topLifecycle.days_until || 1))} ngày`);
    }

    return {
      demandLine,
      stockLine,
      actionLine,
      quickChips: quickChips.slice(0, 7)
    };
  }, [demandPriorityRows, procurementRecommendations, trendSummary, anomalyRows, lifecycleRows, demandGroupBy, demandPeriod, horizonDays]);

  const pastFutureRows = useMemo(() => {
    const sourceRows = demandGroupBy === 'category'
      ? (Array.isArray(demandByCategoryStats) ? demandByCategoryStats : [])
      : (Array.isArray(demandByUnitStats) ? demandByUnitStats : []);

    return sourceRows
      .map((row) => {
        const target = demandGroupBy === 'category'
          ? String(row?.category || '--')
          : String(row?.unit_id || '--');
        const pastUsage = Math.max(0, Number(row?.historical_28d_usage || 0));
        const futureUsage = Math.max(0, Number(row?.predicted_next_30d || 0));
        const deltaPct = pastUsage > 0 ? Math.round(((futureUsage - pastUsage) / pastUsage) * 100) : 0;
        return {
          target,
          pastUsage,
          futureUsage,
          deltaPct
        };
      })
      .sort((a, b) => b.futureUsage - a.futureUsage)
      .slice(0, 10);
  }, [demandGroupBy, demandByCategoryStats, demandByUnitStats]);

  const unitAnomalyRows = useMemo(() => {
    const rows = Array.isArray(demandByUnitStats) ? demandByUnitStats : [];
    return rows
      .map((row) => {
        const unit = String(row?.unit_id || '--');
        const past = Math.max(0, Number(row?.historical_28d_usage || 0));
        const future = Math.max(0, Number(row?.predicted_next_30d || 0));
        const deltaPct = past > 0 ? Math.round(((future - past) / past) * 100) : 0;
        if (Math.abs(deltaPct) < 30) return null;
        const level = Math.abs(deltaPct) >= 60 ? 'HIGH' : 'MEDIUM';
        const message = deltaPct > 0
          ? `Đơn vị ${unit} tăng nhu cầu khoảng ${deltaPct}% so với kỳ trước, cần rà soát năng lực kho và lịch cấp phát.`
          : `Đơn vị ${unit} giảm nhu cầu khoảng ${Math.abs(deltaPct)}%, nên kiểm tra khả năng dư tồn và điều phối lại.`;
        return { unit, level, message, deltaPct };
      })
      .filter(Boolean)
      .sort((a, b) => Math.abs(b.deltaPct) - Math.abs(a.deltaPct))
      .slice(0, 8);
  }, [demandByUnitStats]);

  const replenishmentAlerts = useMemo(() => {
    return (Array.isArray(demandPriorityRows) ? demandPriorityRows : [])
      .map((row) => {
        const projected = projectDemandMetrics(row, demandPeriod, horizonDays);
        if (projected.projectedShortage <= 0) return null;
        const score = computePriorityScore(row, {
          predictedUsage: projected.projectedPredicted,
          adjustedUsage: projected.projectedAdjusted,
          availableStock: projected.availableStock,
          shortage: projected.projectedShortage
        });
        const safetyQty = Math.ceil(projected.projectedAdjusted * 0.15);
        const recommendedQty = projected.projectedShortage + safetyQty;
        const reorderInDays = projected.stockCoverageDays <= 0 ? 0 : Math.max(0, projected.stockCoverageDays - 10);
        return {
          target: formatTargetLabel(row, demandGroupBy),
          shortage: projected.projectedShortage,
          recommendedQty,
          deadlineText: formatDeadlineFromOffset(reorderInDays),
          priority: score.priority
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.shortage - a.shortage)
      .slice(0, 10);
  }, [demandPriorityRows, demandPeriod, horizonDays, demandGroupBy]);

  const errorMessage = /khong the|không thể|that bai|thất bại/i.test(String(demandActionMessage || ''))
    ? demandActionMessage
    : '';

  if (!hasActiveSourceData && !forecastLoading) {
    return (
      <div className="dfp-pane">
        <div className="dfp-state dfp-state--empty">Chưa có dữ liệu phân tích. Hãy bấm “Phân tích AI cho luồng Xu hướng & Nhu cầu”.</div>
      </div>
    );
  }

  return (
    <div className="dfp-pane">
      <section className="dfp-toolbar">
        <div className="dfp-toolbar__left">
          <h3>Xu hướng & Nhu cầu điều phối</h3>
          <span>Nguồn: {forecastSource === 'database' ? 'CSDL' : 'CSV'}</span>
          {demandMeta?.computed_at && (
            <span>
              Cập nhật: {String(demandMeta.computed_at).slice(0, 19).replace('T', ' ')} | Mẫu usage: {Number(demandMeta.sample_size_usage_logs || 0)} | Mẫu huấn luyện: {Number(demandMeta.sample_size_training_sessions || 0)} | Chất lượng dữ liệu: {Number(demandMeta.data_quality_score || 0)}%
            </span>
          )}
        </div>
        <div className="dfp-toolbar__right">
          <button type="button" className={`dfp-btn ${showDemandFilters ? 'is-active' : ''}`} onClick={() => setShowDemandFilters((v) => !v)}>
            <span className="dfp-btn__icon"><IconGlyph type="filter" /></span>
            {showDemandFilters ? 'Ẩn bộ lọc' : 'Bộ lọc'}
          </button>
          <button type="button" className="dfp-btn dfp-btn--primary" onClick={onAnalyze} disabled={forecastLoading}>
            <span className="dfp-btn__icon"><IconGlyph type="analyze" /></span>
            {forecastLoading ? 'Đang phân tích...' : 'Phân tích AI'}
          </button>
          <button type="button" className="dfp-btn" onClick={onExportCsv} disabled={!demandPriorityRows.length}>
            <span className="dfp-btn__icon"><IconGlyph type="export" /></span>
            Xuất CSV
          </button>
        </div>
      </section>

      {showDemandFilters && (
        <section className="dfp-filters">
          <label>
            Khung dự báo AI
            <select className="dfp-input" value={String(horizonDays)} onChange={(e) => setHorizonDays(Number(e.target.value))}>
              {HORIZON_DAY_OPTIONS.map((d) => (
                <option key={d} value={String(d)}>{d} ngày</option>
              ))}
            </select>
          </label>
          <label>
            Nhịp dữ liệu nền
            <select className="dfp-input" value={demandPeriod} onChange={(e) => setDemandPeriod(e.target.value)}>
              <option value="day">Theo ngày</option>
              <option value="week">Theo tuần</option>
              <option value="month">Theo tháng</option>
            </select>
          </label>
          <label>
            Nhóm theo
            <select className="dfp-input" value={demandGroupBy} onChange={(e) => setDemandGroupBy(e.target.value)}>
              <option value="category">Loại thiết bị</option>
              <option value="unit">Đơn vị</option>
            </select>
          </label>
          <label>
            Lọc hiển thị
            <select className="dfp-input" value={demandCategory} onChange={(e) => setDemandCategory(e.target.value)}>
              <option value="">Tất cả</option>
              {demandCategoryOptions.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>
          <button type="button" className="dfp-btn dfp-btn--primary dfp-btn--compact" onClick={onCreateBatch} disabled={!demandPriorityRows.length || demandActionLoadingKey === 'batch'}>
            <span className="dfp-btn__icon"><IconGlyph type="plus" /></span>
            {demandActionLoadingKey === 'batch' ? 'Đang tạo...' : 'Tạo điều phối Top 3'}
          </button>
        </section>
      )}

      <DemandKpiStrip
        kpis={{
          adjustedTotal: scaleUsageToDays(Number(demandTotalAdjusted || 0), demandPeriod, horizonDays),
          shortageTotal: Math.max(0, scaleUsageToDays(Number(demandTotalShortage || 0), demandPeriod, horizonDays)),
          hotspots: demandCriticalCount,
          growthPct: demandGrowthPct,
          openActions,
          overdueActions: Number(demandEffectiveness?.overdue_actions || 0),
          applied7d: Number(demandEffectiveness?.applied_7d || 0),
          closureRate7d: Number(demandEffectiveness?.closure_rate_7d || 0)
        }}
      />

      {demandActionMessage && <div className="dfp-state dfp-state--info">{demandActionMessage}</div>}
      {demandAutoAlertHint && <div className="dfp-state dfp-state--info">{demandAutoAlertHint}</div>}
      {errorMessage && <div className="dfp-state dfp-state--error">{errorMessage}</div>}
      {Array.isArray(demandBatchCreated) && demandBatchCreated.length > 0 && (
        <section className="dfp-card">
          <header className="dfp-card__header">
            <h4>Kết quả tạo điều phối Top 3</h4>
            <span>Hệ thống đã xử lý và phản hồi cho từng mục</span>
          </header>
          <div className="dfp-batch-results">
            {demandBatchCreated.map((item, idx) => (
              <article key={`demand-batch-${item.targetName}-${idx}`} className={`dfp-batch-item ${item.ok ? 'is-ok' : 'is-skip'}`}>
                <strong>{item.targetName}</strong>
                <small>Nhu cầu điều phối: {Number(item.adjustedUsage || 0)} | Tồn: {Number(item.availableStock || 0)} | Thiếu: {Number(item.shortage || 0)}</small>
                <small>{item.ok ? 'Kết quả: đã tạo/cập nhật điều phối' : `Kết quả: bỏ qua (${item.reason || 'Không xác định'})`}</small>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="dfp-top-grid">
        <DemandTrendChart
          chartPastRows={chartPastRows}
          chartFutureRows={chartFutureRows}
          chartPastMax={chartPastMax}
          chartFutureMax={chartFutureMax}
          scenarioFactor={demandScenarioFactor}
          onScenarioChange={setDemandScenarioFactor}
          demandPeriod={demandPeriod}
          horizonDays={horizonDays}
          sourceLabel={demandSourceLabel}
          isLoading={forecastLoading}
        />

        <DemandPriorityBoard
          rows={demandPriorityRows.slice(0, 8)}
          groupBy={demandGroupBy}
          onCreateSingle={onCreateSingle}
          loadingKey={demandActionLoadingKey}
          demandPeriod={demandPeriod}
          horizonDays={horizonDays}
        />
      </div>

      <DemandTable
        rows={demandScenarioRows}
        groupBy={demandGroupBy}
        demandPeriod={demandPeriod}
        horizonDays={horizonDays}
      />

      <DemandActionBoard
        workflowActions={workflowActions}
        demandRows={demandPriorityRows}
        demandBatchCreated={demandBatchCreated}
        sourceLabel={demandSourceLabel}
        onWorkflowStatusChange={onWorkflowStatusChange}
      />
    </div>
  );
}

export default DemandFlowPane;
