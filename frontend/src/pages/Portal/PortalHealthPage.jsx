import { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api.js';
import BmiTimelineChart from '../../components/BmiTimelineChart.jsx';
import './PortalPages.css';

const PERIOD_OPTIONS = [
  { value: 'month', label: 'Theo tháng' },
  { value: '3m', label: 'Theo 3 tháng' },
  { value: '6m', label: 'Theo 6 tháng' },
  { value: '12m', label: 'Theo 12 tháng' },
];

function formatValue(value, suffix = '') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '--';
  return `${value}${suffix}`;
}

function getAlertClass(level = '') {
  const normalized = String(level || '').toLowerCase();
  if (normalized.includes('đỏ') || normalized.includes('do')) return 'portal-page__badge portal-page__badge--danger';
  if (normalized.includes('vàng') || normalized.includes('vang')) return 'portal-page__badge portal-page__badge--warning';
  return 'portal-page__badge portal-page__badge--info';
}

export default function PortalHealthPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState(null);
  const [periodType, setPeriodType] = useState('month');
  const [timelineData, setTimelineData] = useState({ lines: [], timeline: [], latest: null, alerts: [] });

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      setLoading(true);
      setError('');

      try {
        const me = await api.soldiers.myProfile();
        if (!me?.soldier_id) {
          throw new Error('Không tìm thấy thông tin quân nhân hiện tại.');
        }

        if (!ignore) {
          setProfile(me);
        }

        const data = await api.ai.bmiTimeline({ soldier_id: me.soldier_id, period_type: periodType });
        if (!ignore) {
          setTimelineData({
            lines: Array.isArray(data?.lines) ? data.lines : [],
            timeline: Array.isArray(data?.timeline) ? data.timeline : [],
            latest: data?.latest || null,
            alerts: Array.isArray(data?.alerts) ? data.alerts : []
          });
        }
      } catch (err) {
        if (!ignore) {
          setError(err?.message || 'Không thể tải dữ liệu sức khỏe.');
          setTimelineData({ lines: [], timeline: [], latest: null, alerts: [] });
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      ignore = true;
    };
  }, [periodType]);

  const latest = timelineData.latest;

  const yellowHealthAlert = useMemo(() => {
    return (timelineData.alerts || []).find((alert) => {
      const level = String(alert?.level || '').toLowerCase();
      const message = String(alert?.message || '').toLowerCase();
      return (level.includes('vàng') || level.includes('vang')) && message.includes('chỉ số sức khỏe luyện tập');
    });
  }, [timelineData.alerts]);

  return (
    <div className="portal-page phm-page">
      <section className="phm-header-card">
        <div>
          <p className="phm-eyebrow">Sức khỏe quân nhân</p>
          <h2 className="portal-page__title">BMI theo thời gian</h2>
          <p className="portal-page__subtitle">
            Theo dõi xu hướng BMI và xu hướng sức khỏe của {profile?.full_name || 'quân nhân'} theo từng kỳ gần nhất.
          </p>
        </div>
        <div className="portal-page__actions">
          <select className="portal-page__btn" value={periodType} onChange={(e) => setPeriodType(e.target.value)}>
            {PERIOD_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>
      </section>

      {loading && (
        <div className="portal-page__section">
          <div className="portal-page__empty-state"><p>Đang tải dữ liệu sức khỏe...</p></div>
        </div>
      )}

      {!loading && error && (
        <div className="portal-page__section">
          <div className="portal-page__empty-state"><p>{error}</p></div>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="portal-page__stat-row">
            <div className="portal-page__mini-stat portal-page__mini-stat--primary">
              <span className="portal-page__mini-stat-value">{formatValue(latest?.bmi)}</span>
              <span className="portal-page__mini-stat-label">BMI cá nhân</span>
            </div>
            <div className="portal-page__mini-stat portal-page__mini-stat--warning">
              <span className="portal-page__mini-stat-value">{formatValue(latest?.compare_branch_avg)}</span>
              <span className="portal-page__mini-stat-label">TB binh chủng</span>
            </div>
            <div className="portal-page__mini-stat portal-page__mini-stat--success">
              <span className="portal-page__mini-stat-value">{formatValue(latest?.compare_unit_avg)}</span>
              <span className="portal-page__mini-stat-label">TB đơn vị</span>
            </div>
            <div className="portal-page__mini-stat portal-page__mini-stat--danger">
              <span className="portal-page__mini-stat-value">{formatValue(latest?.health_index, '/100')}</span>
              <span className="portal-page__mini-stat-label">Chỉ số sức khỏe luyện tập</span>
            </div>
          </div>

          {yellowHealthAlert && (
            <div className="phm-highlight-alert">
              <strong>{yellowHealthAlert.level}:</strong> {yellowHealthAlert.message}
            </div>
          )}

          <section className="portal-page__section">
            <div className="phm-chart-card">
              <h3 className="portal-page__section-title">BMI theo thời gian</h3>
              {timelineData.timeline.length ? (
                <div className="phm-chart-wrap">
                  <BmiTimelineChart
                    lines={timelineData.lines}
                    timeline={timelineData.timeline}
                    alerts={timelineData.alerts}
                    getAlertClass={getAlertClass}
                  />
                </div>
              ) : (
                <div className="portal-page__empty-state">
                  <p>Chưa có dữ liệu BMI để hiển thị biểu đồ.</p>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
