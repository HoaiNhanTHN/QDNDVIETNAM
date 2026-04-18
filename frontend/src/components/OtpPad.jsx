import { useRef } from 'react';

function OtpPad({ length = 6, value = '', onChange, disabled }) {
  const inputsRef = useRef([]);

  const handleInput = (index, event) => {
    const nextValue = event.target.value.replace(/[^0-9]/g, '');
    const chars = value.split('');
    chars[index] = nextValue.slice(-1);
    const sanitized = chars.join('').slice(0, length);
    onChange(sanitized);
    if (nextValue && inputsRef.current[index + 1]) {
      inputsRef.current[index + 1].focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !value[index] && inputsRef.current[index - 1]) {
      inputsRef.current[index - 1].focus();
    }
  };

  return (
    <div className="otp-pad">
      {Array.from({ length }).map((_, idx) => (
        <input
          key={idx}
          type="text"
          maxLength={1}
          inputMode="numeric"
          pattern="[0-9]*"
          value={value[idx] || ''}
          onChange={(event) => handleInput(idx, event)}
          onKeyDown={(event) => handleKeyDown(idx, event)}
          ref={(element) => { inputsRef.current[idx] = element; }}
          disabled={disabled}
        />
      ))}
    </div>
  );
}

export default OtpPad;
