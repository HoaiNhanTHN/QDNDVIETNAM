import { useMemo, useState } from 'react';

function buildSimpleLine(rows, key, maxY) {
  if (!rows.length || maxY <= 0) return '';
  return rows
    .map((row, idx) => {
      const x = (idx / Math.max(1, rows.length - 1)) * 100;
      const y = 100 - ((Number(row[key] || 0) / maxY) * 100);
      return `${x},${y}`;
    })
    .join(' ');
}

const FALLBACK_LINES = [
  { key: 'bmi_personal', label: 'BMI ca nhan', color: '#2563eb', group: 'bmi' },
  { key: 'bmi_branch_avg', label: 'TB binh chung', color: '#D4A017', group: 'bmi' },
  { key: 'bmi_unit_avg', label: 'TB don vi', color: '#4CAF50', group: 'bmi' }
];

export default function BmiTimelineChart({ lines = [], timeline = [], alerts = [], getAlertClass }) {
  const [rangeMode, setRangeMode] = useState('all');
  const [metricMode, setMetricMode] = useState('bmi');
  const [hoverIndex, setHoverIndex] = useState(-1);

  const lineDefs = useMemo(() => {
    const src = Array.isArray(lines) && lines.length ? lines : FALLBACK_LINES;
    const filtered = src.filter((item) => {
      if (!item?.key) return false;
      if (metricMode === 'health') return item.group === 'health';
      return item.group !== 'health';
    });
    return filtered.length ? filtered : FALLBACK_LINES;
  }, [lines, metricMode]);

  const chartData = useMemo(() => {
    const windowSize = rangeMode === '6' ? 6 : rangeMode === '12' ? 12 : 0;
    const rows = windowSize > 0 ? timeline.slice(-windowSize) : timeline;
    const values = rows.flatMap((row) => lineDefs.map((line) => Number(row[line.key] || 0))).filter((v) => Number.isFinite(v) && v > 0);
    const maxY = Math.max(30, ...values);

    const points = rows.map((row, idx) => {
      const x = (idx / Math.max(1, rows.length - 1)) * 100;
      return {
        index: idx,
        x,
        row,
        lineY: Object.fromEntries(lineDefs.map((line) => [
          line.key,
          100 - ((Number(row[line.key] || 0) / maxY) * 100)
        ]))
      };
    });

    const linePaths = Object.fromEntries(lineDefs.map((line) => [line.key, buildSimpleLine(rows, line.key, maxY)]));

    return {
      rows,
      maxY,
      points,
      linePaths
    };
  }, [timeline, rangeMode, lineDefs]);

  const hoverPoint = hoverIndex >= 0 ? chartData.points[hoverIndex] : null;

  return (
    <>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`trm-btn trm-btn--sm ${metricMode === 'bmi' ? 'trm-btn--primary' : 'trm-btn--ghost'}`}
          onClick={() => { setMetricMode('bmi'); setHoverIndex(-1); }}
        >
          Xu huong BMI
        </button>
        <button
          type="button"
          className={`trm-btn trm-btn--sm ${metricMode === 'health' ? 'trm-btn--primary' : 'trm-btn--ghost'}`}
          onClick={() => { setMetricMode('health'); setHoverIndex(-1); }}
        >
          Xu huong suc khoe
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`trm-btn trm-btn--sm ${rangeMode === '6' ? 'trm-btn--primary' : 'trm-btn--ghost'}`}
          onClick={() => { setRangeMode('6'); setHoverIndex(-1); }}
        >
          6 ky gan nhat
        </button>
        <button
          type="button"
          className={`trm-btn trm-btn--sm ${rangeMode === '12' ? 'trm-btn--primary' : 'trm-btn--ghost'}`}
          onClick={() => { setRangeMode('12'); setHoverIndex(-1); }}
        >
          12 ky gan nhat
        </button>
        <button
          type="button"
          className={`trm-btn trm-btn--sm ${rangeMode === 'all' ? 'trm-btn--primary' : 'trm-btn--ghost'}`}
          onClick={() => { setRangeMode('all'); setHoverIndex(-1); }}
        >
          Toan bo
        </button>
      </div>

      <div style={{ border: '1px solid var(--trm-border)', borderRadius: 8, padding: 8, background: '#fff' }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: '100%', height: 210 }}>
          {lineDefs.map((line) => (
            <polyline key={line.key} points={chartData.linePaths[line.key]} fill="none" stroke={line.color || '#2563eb'} strokeWidth="1.7" />
          ))}
          {chartData.points.map((point) => (
            <g key={`pt-${point.index}`}>
              {lineDefs.map((line) => (
                <circle
                  key={`${line.key}-${point.index}`}
                  cx={point.x}
                  cy={point.lineY[line.key]}
                  r="1.45"
                  fill={line.color || '#2563eb'}
                  onMouseEnter={() => setHoverIndex(point.index)}
                />
              ))}
            </g>
          ))}
        </svg>
      </div>

      <div style={{ display: 'flex', gap: 12, fontSize: '0.76rem', marginTop: 8, flexWrap: 'wrap' }}>
        {lineDefs.map((line) => (
          <span key={line.key}><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 8, background: line.color || '#2563eb', marginRight: 6 }}></i>{line.label}</span>
        ))}
      </div>

      {hoverPoint && (
        <div className="trm-ai-widget-tooltip" style={{ marginTop: 8 }}>
          <strong>Ky: {hoverPoint.row.time}</strong>
          {lineDefs.map((line) => (
            <div key={`tooltip-${line.key}`}>{line.label}: {hoverPoint.row[line.key] ?? '--'}</div>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
        {(alerts || []).map((item, idx) => (
          <span key={idx} className={getAlertClass(item.level)}>{item.level}: {item.message}</span>
        ))}
      </div>
    </>
  );
}
