import { useEffect, useMemo, useRef } from 'react';

function CaptchaField({ id = 'captcha', value, onChange, onRefresh, challenge, error, disabled, loading }) {
  const label = useMemo(() => challenge?.prompt || 'Xác thực bảo mật', [challenge]);
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const text = String(label || '').toUpperCase();
    if (!canvas || !text) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#f4f9f6';
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 7; i += 1) {
      ctx.strokeStyle = `rgba(10,92,54,${0.18 + Math.random() * 0.25})`;
      ctx.lineWidth = 1 + Math.random() * 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.random() * width, Math.random() * height);
      ctx.bezierCurveTo(
        Math.random() * width,
        Math.random() * height,
        Math.random() * width,
        Math.random() * height,
        Math.random() * width,
        Math.random() * height
      );
      ctx.stroke();
    }

    const charSpacing = width / (text.length + 1);
    for (let i = 0; i < text.length; i += 1) {
      const char = text[i];
      const fontSize = Math.max(20, Math.floor(height * 0.5 + Math.random() * 4));
      const x = charSpacing * (i + 1);
      const y = Math.round(height * 0.68 + Math.random() * 6);
      const angle = (Math.random() - 0.5) * 0.7;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.font = `700 ${fontSize}px 'Segoe UI', sans-serif`;
      ctx.fillStyle = '#0a5c36';
      ctx.fillText(char, -8, 0);
      ctx.restore();
    }

    for (let i = 0; i < 40; i += 1) {
      ctx.fillStyle = `rgba(127,29,29,${0.08 + Math.random() * 0.22})`;
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, Math.random() * 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [label, challenge?.challenge_id]);

  return (
    <label className="captcha-field">
      <div className="captcha-head">
        <span className="mini-label">Captcha</span>
        <button type="button" onClick={onRefresh} className="captcha-refresh" disabled={loading}>
          {loading ? 'Đang tải...' : 'Làm mới'}
        </button>
      </div>
      <div className="captcha-body">
        <div className="captcha-visual" aria-label="captcha-text">
          <canvas ref={canvasRef} className="captcha-canvas" width={176} height={52} />
        </div>
        <input
          id={id}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          placeholder="Nhập chữ/số"
          inputMode="text"
          maxLength={6}
          spellCheck={false}
          autoComplete="off"
          disabled={disabled || loading}
        />
      </div>
      {error && <small className="form-message" style={{ color: '#ff9b71' }}>{error}</small>}
    </label>
  );
}

export default CaptchaField;
