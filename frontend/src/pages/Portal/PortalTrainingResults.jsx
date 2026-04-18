import { useState, useEffect, useMemo } from 'react';
import { api } from '../../services/api.js';
import './PortalPages.css';

function PortalTrainingResults() {
  const [results, setResults] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('results');
  const [selectedResult, setSelectedResult] = useState(null);
  const [selectedEvaluation, setSelectedEvaluation] = useState(null);
  const [search, setSearch] = useState('');
  const [scoreFilter, setScoreFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date_desc');

  useEffect(() => {
    const load = async () => {
      try {
        const profile = await api.soldiers.myProfile().catch(() => null);
        const soldierId = profile?.soldier_id;
        setProfile(profile || null);
        const [res, evals] = await Promise.all([
          soldierId ? api.training.results.list({ soldier_id: soldierId }).catch(() => []) : api.training.results.list().catch(() => []),
          soldierId ? api.training.evaluations.list({ soldier_id: soldierId }).catch(() => []) : api.training.evaluations.list().catch(() => []),
        ]);
        const normalizedResults = (Array.isArray(res) ? res : []).map((r) => ({
          ...r,
          subject: r.session?.title || r.subject || 'Buổi huấn luyện',
          date: r.session?.date || r.date,
          score: Number(r.total_score ?? r.score ?? 0),
          classification: r.classification,
          notes: r.note || r.notes || r.comment || '',
          source_session: r.session || null,
          source_soldier: r.soldier || null,
          ky_thuat: Number(r.ky_thuat ?? 0),
          the_luc: Number(r.the_luc ?? 0),
          ky_luat: Number(r.ky_luat ?? 0),
          chuyen_can: Number(r.chuyen_can ?? 0),
        }));
        setResults(normalizedResults);
        setEvaluations(Array.isArray(evals) ? evals : []);
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const getScoreClass = (score) => {
    if (score >= 85) return 'success';
    if (score >= 60) return 'warning';
    return 'danger';
  };

  const scoreLabel = (score) => {
    if (score >= 85) return 'Xuất sắc';
    if (score >= 70) return 'Tốt';
    if (score >= 60) return 'Đạt';
    return 'Cần cải thiện';
  };

  const evaluationClassificationLabel = (raw) => {
    const key = String(raw || '').trim().toLowerCase();
    const map = {
      xuat_sac: 'Xuất sắc',
      gioi: 'Giỏi',
      tot: 'Tốt',
      kha: 'Khá',
      dat: 'Đạt',
      can_cai_thien: 'Cần cải thiện',
      khong_dat: 'Không đạt',
    };
    return map[key] || (raw || '—');
  };

  const trainingSourceLabel = (raw) => {
    const key = String(raw || '').trim().toLowerCase();
    if (!key) return 'Chưa cập nhật';
    const map = {
      tactical: 'Huấn luyện chiến thuật',
      strategy: 'Huấn luyện chiến thuật',
      fitness: 'Huấn luyện thể lực',
      physical: 'Huấn luyện thể lực',
      discipline: 'Rèn luyện kỷ luật',
      medical: 'Huấn luyện y tế',
      health: 'Huấn luyện y tế',
      shooting: 'Huấn luyện bắn súng',
      engineering: 'Huấn luyện công binh',
      logistics: 'Huấn luyện hậu cần',
    };
    return map[key] || raw;
  };

  const stats = {
    total: results.length,
    avg: results.length ? (results.reduce((s, r) => s + (r.score || 0), 0) / results.length).toFixed(1) : '—',
    passed: results.filter(r => (r.score || 0) >= 60).length,
    excellent: results.filter(r => (r.score || 0) >= 85).length,
  };

  const scoreBuckets = useMemo(() => {
    return {
      excellent: results.filter((r) => (r.score || 0) >= 85).length,
      good: results.filter((r) => (r.score || 0) >= 70 && (r.score || 0) < 85).length,
      pass: results.filter((r) => (r.score || 0) >= 60 && (r.score || 0) < 70).length,
      improve: results.filter((r) => (r.score || 0) < 60).length,
    };
  }, [results]);

  const filteredResults = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const list = results.filter((r) => {
      const score = r.score || 0;
      const matchesFilter =
        scoreFilter === 'all' ||
        (scoreFilter === 'excellent' && score >= 85) ||
        (scoreFilter === 'good' && score >= 70 && score < 85) ||
        (scoreFilter === 'pass' && score >= 60 && score < 70) ||
        (scoreFilter === 'improve' && score < 60);

      if (!matchesFilter) return false;
      if (!normalizedSearch) return true;

      const haystack = `${r.subject || ''} ${r.notes || ''} ${r.classification || ''}`.toLowerCase();
      return haystack.includes(normalizedSearch);
    });

    return list.sort((a, b) => {
      if (sortBy === 'score_desc') return (b.score || 0) - (a.score || 0);
      if (sortBy === 'score_asc') return (a.score || 0) - (b.score || 0);
      const timeA = a.date ? new Date(a.date).getTime() : 0;
      const timeB = b.date ? new Date(b.date).getTime() : 0;
      if (sortBy === 'date_asc') return timeA - timeB;
      return timeB - timeA;
    });
  }, [results, search, scoreFilter, sortBy]);

  const latestResult = useMemo(() => {
    if (!results.length) return null;
    return [...results].sort((a, b) => {
      const timeA = a.date ? new Date(a.date).getTime() : 0;
      const timeB = b.date ? new Date(b.date).getTime() : 0;
      return timeB - timeA;
    })[0];
  }, [results]);

  const passRate = results.length ? Math.round((stats.passed / results.length) * 100) : 0;

  if (loading) return <div className="portal-page"><div className="portal-page__loading">Đang tải kết quả huấn luyện...</div></div>;

  return (
    <div className="portal-page ptr-page">
      <section className="ptr-overview">
        <div className="ptr-overview__main">
          <p className="ptr-overview__eyebrow">Năng lực quân nhân</p>
          <h2 className="ptr-overview__title">Bảng điều hành kết quả huấn luyện</h2>
          <p className="ptr-overview__subtitle">Theo dõi nhanh tiến độ kết quả theo từng buổi của {profile?.full_name || 'quân nhân'}.</p>
          <div className="ptr-overview__stats">
            <article className="ptr-overview__stat"><span>Tổng bài</span><strong>{stats.total}</strong></article>
            <article className="ptr-overview__stat"><span>Điểm TB</span><strong>{stats.avg}</strong></article>
            <article className="ptr-overview__stat"><span>Tỷ lệ đạt</span><strong>{passRate}%</strong></article>
            <article className="ptr-overview__stat"><span>Xuất sắc</span><strong>{scoreBuckets.excellent}</strong></article>
          </div>
        </div>
        <aside className="ptr-overview__latest">
          <article className="ptr-overview__latest-card">
            <span>Buổi gần nhất</span>
            <strong>{latestResult?.subject || 'Chưa có dữ liệu'}</strong>
            <p>{latestResult?.date ? new Date(latestResult.date).toLocaleDateString('vi-VN') : '—'}</p>
          </article>
          <article className="ptr-overview__latest-card ptr-overview__latest-card--score">
            <span>Điểm gần nhất</span>
            <strong>{latestResult?.score ?? '—'}</strong>
            <p>{latestResult ? scoreLabel(latestResult.score || 0) : 'Chưa phân loại'}</p>
          </article>
        </aside>
      </section>

      <div className="portal-page__header">
        <div className="portal-page__actions ptr-tabs">
          <button className={`portal-page__tab ${tab === 'results' ? 'is-active' : ''}`} onClick={() => setTab('results')}>Chi tiết buổi huấn</button>
          <button className={`portal-page__tab ${tab === 'evaluations' ? 'is-active' : ''}`} onClick={() => setTab('evaluations')}>Đánh giá theo kỳ</button>
          <button className={`portal-page__tab ${tab === 'stats' ? 'is-active' : ''}`} onClick={() => setTab('stats')}>Phân tích tổng hợp</button>
        </div>
      </div>

      <div className="portal-page__stat-row">
        <div className="portal-page__mini-stat portal-page__mini-stat--primary">
          <span className="portal-page__mini-stat-value">{stats.total}</span>
          <span className="portal-page__mini-stat-label">Tổng bài kiểm tra</span>
        </div>
        <div className="portal-page__mini-stat portal-page__mini-stat--success">
          <span className="portal-page__mini-stat-value">{stats.avg}</span>
          <span className="portal-page__mini-stat-label">Điểm trung bình</span>
        </div>
        <div className="portal-page__mini-stat portal-page__mini-stat--warning">
          <span className="portal-page__mini-stat-value">{stats.passed}</span>
          <span className="portal-page__mini-stat-label">Đạt yêu cầu</span>
        </div>
        <div className="portal-page__mini-stat portal-page__mini-stat--danger">
          <span className="portal-page__mini-stat-value">{stats.excellent}</span>
          <span className="portal-page__mini-stat-label">Xuất sắc (≥85)</span>
        </div>
      </div>

      {tab === 'results' && (
        <div className="portal-page__section">
          <div className="ptr-source-card">
            <h4>Nguồn dữ liệu kết quả</h4>
            <p>
              Kết quả hiển thị cho <strong>{profile?.full_name || 'quân nhân hiện tại'}</strong> được lấy từ điểm từng buổi huấn luyện do quản trị nhập trong tab Phân công.
              Mỗi bản ghi gồm 4 yếu tố: Kỹ thuật, Thể lực, Kỷ luật, Chuyên cần.
            </p>
            <p>Công thức điểm tổng: 0.4 × Kỹ thuật + 0.3 × Thể lực + 0.2 × Kỷ luật + 0.1 × Chuyên cần.</p>
          </div>

          <div className="ptr-controls">
            <input
              className="ptr-controls__search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên buổi huấn luyện, nhận xét..."
            />
            <select className="ptr-controls__select" value={scoreFilter} onChange={(e) => setScoreFilter(e.target.value)}>
              <option value="all">Tất cả mức điểm</option>
              <option value="excellent">Xuất sắc (≥85)</option>
              <option value="good">Tốt (70-84)</option>
              <option value="pass">Đạt (60-69)</option>
              <option value="improve">Cần cải thiện (&lt;60)</option>
            </select>
            <select className="ptr-controls__select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="date_desc">Mới nhất</option>
              <option value="date_asc">Cũ nhất</option>
              <option value="score_desc">Điểm cao đến thấp</option>
              <option value="score_asc">Điểm thấp đến cao</option>
            </select>
          </div>

          {filteredResults.length === 0 ? (
            <div className="portal-page__empty-state"><p>Chưa có kết quả huấn luyện nào.</p></div>
          ) : (
            <div className="ptr-result-grid">
              {filteredResults.map((r, i) => (
                <article
                  key={r.result_id || i}
                  className={`ptr-result-card ptr-result-card--${getScoreClass(r.score || 0)}`}
                  onClick={() => setSelectedResult(r)}
                  title="Bấm để xem chi tiết"
                >
                  <header className="ptr-result-card__header">
                    <h4>{r.subject || r.program_title || '—'}</h4>
                    <span className={`portal-page__badge portal-page__badge--${getScoreClass(r.score || 0)}`}>
                      {scoreLabel(r.score || 0)}
                    </span>
                  </header>
                  <div className="ptr-result-card__meta">
                    <span>{r.date ? new Date(r.date).toLocaleDateString('vi-VN') : r.period || '—'}</span>
                    <strong>{r.score ?? '—'}/100</strong>
                  </div>
                  <div className="ptr-result-card__metrics">
                    <div><span>Kỹ thuật</span><strong>{r.ky_thuat}</strong></div>
                    <div><span>Thể lực</span><strong>{r.the_luc}</strong></div>
                    <div><span>Kỷ luật</span><strong>{r.ky_luat}</strong></div>
                    <div><span>Chuyên cần</span><strong>{r.chuyen_can}</strong></div>
                  </div>
                  <p className="ptr-result-card__note">{r.notes || 'Không có nhận xét từ cán bộ huấn luyện.'}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'evaluations' && (
        <div className="portal-page__section">
          {evaluations.length === 0 ? (
            <div className="portal-page__empty-state"><p>Chưa có đánh giá tổng hợp nào.</p></div>
          ) : (
            <div className="ptr-eval-grid">
              {evaluations.map((ev, i) => (
                <div key={ev.evaluation_id || i} className="portal-page__eval-card ptr-eval-card" onClick={() => setSelectedEvaluation(ev)} style={{ cursor: 'pointer' }} title="Bấm để xem chi tiết">
                  <div className="portal-page__eval-header ptr-eval-card__header">
                    <h4>{ev.period || ev.title || `Đợt ${i + 1}`}</h4>
                    <span className={`portal-page__badge portal-page__badge--${getScoreClass(ev.avg_total || 0)}`}>
                      {ev.avg_total ?? '—'}/100
                    </span>
                  </div>
                  <div className="portal-page__eval-criteria">
                    {(ev.criteria || [
                      { name: 'Kỹ thuật', score: ev.avg_ky_thuat },
                      { name: 'Thể lực', score: ev.avg_the_luc },
                      { name: 'Kỷ luật', score: ev.avg_ky_luat },
                      { name: 'Chuyên cần', score: ev.avg_chuyen_can },
                    ]).map((c, ci) => (
                      <div key={ci} className="portal-page__eval-criterion">
                        <span>{c.name || c.label}</span>
                        <div className="portal-page__progress">
                          <div className="portal-page__progress-bar" style={{ width: `${Math.min((c.score || 0), 100)}%` }} />
                        </div>
                        <span className="portal-page__eval-score">{c.score ?? '—'}</span>
                      </div>
                    ))}
                  </div>
                  <p className="portal-page__eval-comment">TRI: {ev.tri_score ?? '—'} • Xếp loại: {evaluationClassificationLabel(ev.classification)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'stats' && (
        <div className="portal-page__section">
          <div className="ptr-stats-grid">
            <div className="ptr-stats-card">
              <h4 className="ptr-stats-card__title">Phân bố điểm số</h4>
              <div className="ptr-stats-bars">
                {[
                  { label: 'Xuất sắc (≥85)', count: scoreBuckets.excellent, color: '#4CAF50' },
                  { label: 'Tốt (70-84)', count: scoreBuckets.good, color: '#6FAF8F' },
                  { label: 'Đạt (60-69)', count: scoreBuckets.pass, color: '#D4A017' },
                  { label: 'Cần cải thiện (<60)', count: scoreBuckets.improve, color: '#C62828' },
                ].map((bar) => (
                  <div key={bar.label} className="ptr-stats-bar">
                    <span className="ptr-stats-bar__label">{bar.label}</span>
                    <div className="ptr-stats-bar__track">
                      <div className="ptr-stats-bar__fill" style={{ width: results.length ? `${(bar.count / results.length) * 100}%` : '0%', background: bar.color }} />
                    </div>
                    <span className="ptr-stats-bar__count">{bar.count}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="ptr-stats-card">
              <h4 className="ptr-stats-card__title">Tổng quan thành tích</h4>
              <div className="ptr-performance-chart">
                <div
                  className="ptr-performance-chart__donut"
                  style={{
                    background: `conic-gradient(#0A5C36 0 ${passRate}%, #dbe5df ${passRate}% 100%)`,
                  }}
                >
                  <div className="ptr-performance-chart__center">
                    <strong>{passRate}%</strong>
                    <span>Tỷ lệ đạt</span>
                  </div>
                </div>
                <div className="ptr-performance-chart__legend">
                  <div><span>Điểm TB</span><strong>{stats.avg}</strong></div>
                  <div><span>Bài thi</span><strong>{stats.total}</strong></div>
                  <div><span>Xuất sắc</span><strong>{scoreBuckets.excellent}</strong></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedResult && (
        <div className="portal-page__modal-overlay" onClick={() => setSelectedResult(null)}>
          <div className="portal-page__modal ptr-detail-modal ptr-detail-modal--v2" onClick={(e) => e.stopPropagation()}>
            <div className="portal-page__modal-header ptr-detail-modal__header">
              <div>
                <h3>Chi tiết kết quả huấn luyện</h3>
                <p>Dữ liệu lấy từ buổi huấn luyện đã nhập điểm ở hệ quản trị</p>
              </div>
              <button className="portal-page__modal-close" onClick={() => setSelectedResult(null)}>×</button>
            </div>
            <div className="portal-page__modal-body">
              <div className="portal-page__detail-grid ptr-detail-grid--v2">
                <div className="portal-page__detail-item ptr-detail-item--v2"><span>Buổi huấn luyện</span><strong>{selectedResult.subject || '—'}</strong></div>
                <div className="portal-page__detail-item ptr-detail-item--v2"><span>Quân nhân</span><strong>{selectedResult.source_soldier?.full_name || profile?.full_name || '—'}</strong></div>
                <div className="portal-page__detail-item ptr-detail-item--v2"><span>Ngày</span><strong>{selectedResult.date ? new Date(selectedResult.date).toLocaleDateString('vi-VN') : '—'}</strong></div>
                <div className="portal-page__detail-item ptr-detail-item--v2"><span>Điểm tổng</span><strong>{selectedResult.score ?? '—'}/100</strong></div>
                <div className="portal-page__detail-item ptr-detail-item--v2"><span>Xếp loại</span><strong>{scoreLabel(selectedResult.score || 0)}</strong></div>
                <div className="portal-page__detail-item ptr-detail-item--v2"><span>Nguồn huấn luyện</span><strong>{selectedResult.source_session?.title || trainingSourceLabel(selectedResult.source_session?.training_type)}</strong></div>
                <div className="portal-page__detail-item ptr-detail-item--v2"><span>Kỹ thuật</span><strong>{selectedResult.ky_thuat}</strong></div>
                <div className="portal-page__detail-item ptr-detail-item--v2"><span>Thể lực</span><strong>{selectedResult.the_luc}</strong></div>
                <div className="portal-page__detail-item ptr-detail-item--v2"><span>Kỷ luật</span><strong>{selectedResult.ky_luat}</strong></div>
                <div className="portal-page__detail-item ptr-detail-item--v2"><span>Chuyên cần</span><strong>{selectedResult.chuyen_can}</strong></div>
                <div className="portal-page__detail-item portal-page__detail-item--full ptr-detail-item--v2"><span>Nhận xét</span><p>{selectedResult.notes || 'Không có nhận xét.'}</p></div>
                <div className="portal-page__detail-item portal-page__detail-item--full ptr-detail-item--v2">
                  <span>Cách tính điểm</span>
                  <p>Điểm tổng = 0.4 × Kỹ thuật + 0.3 × Thể lực + 0.2 × Kỷ luật + 0.1 × Chuyên cần.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedEvaluation && (
        <div className="portal-page__modal-overlay" onClick={() => setSelectedEvaluation(null)}>
          <div className="portal-page__modal ptr-eval-modal ptr-eval-modal--v2" onClick={(e) => e.stopPropagation()}>
            <div className="portal-page__modal-header ptr-eval-modal__header">
              <div>
                <h3>Chi tiết đánh giá tổng hợp</h3>
                <p>Dữ liệu tổng hợp theo kỳ đánh giá từ hệ quản trị</p>
              </div>
              <button className="portal-page__modal-close" onClick={() => setSelectedEvaluation(null)}>×</button>
            </div>
            <div className="portal-page__modal-body">
              <div className="portal-page__detail-grid ptr-eval-detail-grid--v2">
                <div className="portal-page__detail-item ptr-eval-detail-item--v2"><span>Kỳ đánh giá</span><strong>{selectedEvaluation.period || '—'}</strong></div>
                <div className="portal-page__detail-item ptr-eval-detail-item--v2"><span>TRI</span><strong>{selectedEvaluation.tri_score ?? '—'}</strong></div>
                <div className="portal-page__detail-item ptr-eval-detail-item--v2"><span>Điểm TB tổng</span><strong>{selectedEvaluation.avg_total ?? '—'}</strong></div>
                <div className="portal-page__detail-item ptr-eval-detail-item--v2"><span>Xếp loại</span><strong>{evaluationClassificationLabel(selectedEvaluation.classification)}</strong></div>
                <div className="portal-page__detail-item ptr-eval-detail-item--v2"><span>Kỹ thuật</span><strong>{selectedEvaluation.avg_ky_thuat ?? '—'}</strong></div>
                <div className="portal-page__detail-item ptr-eval-detail-item--v2"><span>Thể lực</span><strong>{selectedEvaluation.avg_the_luc ?? '—'}</strong></div>
                <div className="portal-page__detail-item ptr-eval-detail-item--v2"><span>Kỷ luật</span><strong>{selectedEvaluation.avg_ky_luat ?? '—'}</strong></div>
                <div className="portal-page__detail-item ptr-eval-detail-item--v2"><span>Chuyên cần</span><strong>{selectedEvaluation.avg_chuyen_can ?? '—'}</strong></div>
                <div className="portal-page__detail-item ptr-eval-detail-item--v2"><span>Số buổi tham gia</span><strong>{selectedEvaluation.present_count ?? 0}/{selectedEvaluation.sessions_count ?? 0}</strong></div>
                <div className="portal-page__detail-item ptr-eval-detail-item--v2"><span>Vắng mặt</span><strong>{selectedEvaluation.absent_count ?? 0}</strong></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PortalTrainingResults;
