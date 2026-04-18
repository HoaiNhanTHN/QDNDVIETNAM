import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import './ViMonthPicker.css';

const MONTHS_VI = ['Tháng 1','Tháng 2','Tháng 3','Tháng 4','Tháng 5','Tháng 6','Tháng 7','Tháng 8','Tháng 9','Tháng 10','Tháng 11','Tháng 12'];

function formatMonthVi(val) {
  if (!val) return '';
  const [y, m] = val.split('-');
  if (!y || !m) return val;
  return `${m}/${y}`;
}

export default function ViMonthPicker({ value, onChange, className = '', placeholder = 'mm/yyyy', disabled = false, style }) {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => { if (value) { const [y] = value.split('-'); return parseInt(y, 10) || new Date().getFullYear(); } return new Date().getFullYear(); });
  const [inputText, setInputText] = useState(() => formatMonthVi(value));
  const ref = useRef(null);
  const inputRef = useRef(null);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 280 });

  useEffect(() => {
    if (open && inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const ddH = 260;
      const top = spaceBelow >= ddH ? rect.bottom + 6 : rect.top - ddH - 6;
      setPos({ top: Math.max(4, top), left: rect.left, width: Math.max(280, rect.width) });
    }
  }, [open, viewYear]);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target) && !e.target.closest('.vi-mp__dropdown--portal')) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    setInputText(formatMonthVi(value));
    if (value) { const [y] = value.split('-'); const yr = parseInt(y, 10); if (yr) setViewYear(yr); }
  }, [value]);

  const selectMonth = (monthIdx) => {
    const iso = `${viewYear}-${String(monthIdx + 1).padStart(2, '0')}`;
    onChange?.({ target: { value: iso } });
    setOpen(false);
  };

  const handleInputChange = (e) => {
    const raw = e.target.value;
    setInputText(raw);
    const parts = raw.split('/');
    if (parts.length === 2) {
      const mm = parseInt(parts[0], 10);
      const yyyy = parseInt(parts[1], 10);
      if (mm >= 1 && mm <= 12 && yyyy >= 1900 && yyyy <= 2100) {
        const iso = `${yyyy}-${String(mm).padStart(2, '0')}`;
        onChange?.({ target: { value: iso } });
      }
    }
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 6) {
      const mm = parseInt(digits.slice(0, 2), 10);
      const yyyy = parseInt(digits.slice(2, 6), 10);
      if (mm >= 1 && mm <= 12 && yyyy >= 1900 && yyyy <= 2100) {
        const iso = `${yyyy}-${String(mm).padStart(2, '0')}`;
        onChange?.({ target: { value: iso } });
      }
    }
  };

  const handleInputBlur = () => { setInputText(formatMonthVi(value)); };

  const currentMonth = value ? parseInt(value.split('-')[1], 10) - 1 : -1;
  const currentYear = value ? parseInt(value.split('-')[0], 10) : -1;

  return (
    <div className={`vi-mp ${className}`} ref={ref} style={style}>
      <div className="vi-mp__input-wrap" ref={inputRef}>
        <input type="text" className="vi-mp__input" value={inputText} onChange={handleInputChange} onBlur={handleInputBlur} onFocus={() => !disabled && setOpen(true)} placeholder={placeholder} disabled={disabled} />
        <span className="vi-mp__icon" onClick={() => !disabled && setOpen(!open)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        </span>
      </div>
      {open && createPortal(
        <div className="vi-mp__dropdown vi-mp__dropdown--portal" style={{ position: 'fixed', top: pos.top, left: pos.left, width: pos.width }}>
          <div className="vi-mp__nav">
            <button type="button" className="vi-mp__nav-btn" onClick={() => setViewYear(y => y - 1)}>&lsaquo;</button>
            <span className="vi-mp__nav-title">{viewYear}</span>
            <button type="button" className="vi-mp__nav-btn" onClick={() => setViewYear(y => y + 1)}>&rsaquo;</button>
          </div>
          <div className="vi-mp__grid">
            {MONTHS_VI.map((label, i) => (
              <button type="button" key={i} className={`vi-mp__month${currentMonth === i && currentYear === viewYear ? ' vi-mp__month--selected' : ''}`} onClick={() => selectMonth(i)}>
                {label}
              </button>
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
