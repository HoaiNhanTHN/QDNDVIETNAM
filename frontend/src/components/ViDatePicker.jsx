import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import './ViDatePicker.css';

const MONTHS_VI = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
const DAYS_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function parseISODate(str) {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function toISO(date) {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatVi(str) {
  if (!str) return '';
  const dt = parseISODate(str);
  if (!dt) return str;
  return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
}

export default function ViDatePicker({ value, onChange, className = '', placeholder = 'dd/mm/yyyy', required = false, disabled = false, min, max, style }) {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => { const d = parseISODate(value) || new Date(); return d.getFullYear(); });
  const [viewMonth, setViewMonth] = useState(() => { const d = parseISODate(value) || new Date(); return d.getMonth(); });
  const [inputText, setInputText] = useState(() => formatVi(value));
  const ref = useRef(null);
  const inputRef = useRef(null);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });

  /* calculate dropdown position when it opens */
  useEffect(() => {
    if (open && inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const dropdownH = 340; // approximate height
      const dropdownW = Math.max(280, rect.width);
      const top = spaceBelow >= dropdownH ? rect.bottom + 6 : rect.top - dropdownH - 6;
      const maxLeft = window.innerWidth - dropdownW - 8;
      setDropdownPos({ top: Math.max(4, top), left: Math.max(0, Math.min(rect.left, maxLeft)), width: dropdownW });
    }
  }, [open, viewMonth, viewYear]);

  /* close on outside click */
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target) && !e.target.closest('.vi-dp__dropdown--portal')) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  /* sync view when value changes from outside */
  useEffect(() => {
    const d = parseISODate(value);
    if (d) { setViewYear(d.getFullYear()); setViewMonth(d.getMonth()); }
    setInputText(formatVi(value));
  }, [value]);

  const prevMonth = useCallback(() => {
    setViewMonth(m => { if (m === 0) { setViewYear(y => y - 1); return 11; } return m - 1; });
  }, []);
  const nextMonth = useCallback(() => {
    setViewMonth(m => { if (m === 11) { setViewYear(y => y + 1); return 0; } return m + 1; });
  }, []);

  const selectDate = (day) => {
    const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    onChange?.({ target: { value: iso } }); // mimic native input event shape
    setOpen(false);
  };

  /* handle direct text input in dd/mm/yyyy format */
  const handleInputChange = (e) => {
    const raw = e.target.value;
    setInputText(raw);
    // Auto-insert / separators
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 8) {
      const dd = parseInt(digits.slice(0, 2), 10);
      const mm = parseInt(digits.slice(2, 4), 10);
      const yyyy = parseInt(digits.slice(4, 8), 10);
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12 && yyyy >= 1900 && yyyy <= 2100) {
        const iso = `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
        // Validate the date is real
        const check = new Date(yyyy, mm - 1, dd);
        if (check.getFullYear() === yyyy && check.getMonth() === mm - 1 && check.getDate() === dd) {
          onChange?.({ target: { value: iso } });
          return;
        }
      }
    }
    // Also try parsing dd/mm/yyyy with slashes
    const parts = raw.split('/');
    if (parts.length === 3) {
      const dd = parseInt(parts[0], 10);
      const mm = parseInt(parts[1], 10);
      const yyyy = parseInt(parts[2], 10);
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12 && yyyy >= 1900 && yyyy <= 2100) {
        const check = new Date(yyyy, mm - 1, dd);
        if (check.getFullYear() === yyyy && check.getMonth() === mm - 1 && check.getDate() === dd) {
          const iso = `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
          onChange?.({ target: { value: iso } });
        }
      }
    }
  };

  const handleInputBlur = () => {
    // On blur, reset text to the formatted value if input is incomplete
    setInputText(formatVi(value));
  };

  const selected = parseISODate(value);
  const today = new Date();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const totalDays = daysInMonth(viewYear, viewMonth);

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);

  const isSelected = (day) => selected && selected.getFullYear() === viewYear && selected.getMonth() === viewMonth && selected.getDate() === day;
  const isToday = (day) => today.getFullYear() === viewYear && today.getMonth() === viewMonth && today.getDate() === day;

  return (
    <div className={`vi-dp ${className}`} ref={ref} style={style}>
      <div className="vi-dp__input-wrap" ref={inputRef}>
        <input type="text" className="vi-dp__input" value={inputText} onChange={handleInputChange} onBlur={handleInputBlur} onFocus={() => !disabled && setOpen(true)} placeholder={placeholder} required={required} disabled={disabled} />
        <span className="vi-dp__icon" onClick={() => !disabled && setOpen(!open)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        </span>
      </div>
      {open && createPortal(
        <div className="vi-dp__dropdown vi-dp__dropdown--portal" style={{ position: 'fixed', top: dropdownPos.top, left: dropdownPos.left, width: dropdownPos.width }}>
          <div className="vi-dp__nav">
            <button type="button" className="vi-dp__nav-btn" onClick={prevMonth}>&lsaquo;</button>
            <span className="vi-dp__nav-title">{MONTHS_VI[viewMonth]} {viewYear}</span>
            <button type="button" className="vi-dp__nav-btn" onClick={nextMonth}>&rsaquo;</button>
          </div>
          <div className="vi-dp__weekdays">{DAYS_VI.map(d => <span key={d} className="vi-dp__wd">{d}</span>)}</div>
          <div className="vi-dp__grid">
            {cells.map((day, i) => day ? (
              <button type="button" key={i} className={`vi-dp__day${isSelected(day) ? ' vi-dp__day--selected' : ''}${isToday(day) ? ' vi-dp__day--today' : ''}`} onClick={() => selectDate(day)}>{day}</button>
            ) : <span key={i} className="vi-dp__day vi-dp__day--empty" />)}
          </div>
          <div className="vi-dp__footer">
            <button type="button" className="vi-dp__today-btn" onClick={() => { const t = new Date(); setViewYear(t.getFullYear()); setViewMonth(t.getMonth()); selectDate(t.getDate()); }}>Hôm nay</button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
