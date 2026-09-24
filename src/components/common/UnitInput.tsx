import React, { useState, useEffect, useRef } from 'react';

interface UnitInputProps {
  label?: string;
  value: string;
  onChange: (newVal: string) => void;
  units?: string[];
  placeholder?: string;
  className?: string;
}

export const UnitInput: React.FC<UnitInputProps> = ({
  label,
  value,
  onChange,
  units = ['px', '%', 'rem', 'vw', 'vh', 'auto'],
  placeholder = 'auto',
  className = '',
}) => {
  const parseVal = (valStr: string) => {
    if (!valStr || valStr === 'auto') return { num: '', unit: 'auto' };
    const match = valStr.match(/^([+-]?[0-9.]+)([a-zA-Z%]*)$/);
    if (match) {
      return { num: match[1], unit: match[2] || 'px' };
    }
    return { num: valStr, unit: 'px' };
  };

  const parsed = parseVal(value);
  const [numVal, setNumVal] = useState(parsed.num);
  const [unitVal, setUnitVal] = useState(parsed.unit);
  const debounceTimerRef = useRef<any>(null);

  useEffect(() => {
    const p = parseVal(value);
    setNumVal(p.num);
    setUnitVal(p.unit);
  }, [value]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const commitChange = (nextNum: string, nextUnit: string) => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    if (nextUnit === 'auto' || nextNum === 'auto' || nextNum === '') {
      onChange('auto');
    } else {
      onChange(`${nextNum}${nextUnit}`);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setNumVal(val);
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      if (val === 'auto' || val === '' || !isNaN(parseFloat(val))) {
        if (unitVal === 'auto' || val === 'auto' || val === '') {
          onChange('auto');
        } else {
          onChange(`${val}${unitVal}`);
        }
      }
    }, 180);
  };

  return (
    <div className={`flex items-center bg-studio-surface border border-studio-border hover:border-studio-hover focus-within:border-studio-accent rounded h-7 text-xs select-none transition-colors overflow-hidden ${className}`}>
      {label && (
        <span className="px-1.5 font-mono text-3xs text-studio-textDim uppercase tracking-wider font-semibold whitespace-nowrap shrink-0">
          {label}
        </span>
      )}
      <input
        type="text"
        value={numVal}
        placeholder={placeholder}
        onChange={handleInputChange}
        onBlur={() => commitChange(numVal, unitVal)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commitChange(numVal, unitVal);
        }}
        className="flex-1 min-w-0 bg-transparent px-1 font-mono text-studio-text text-xs font-medium focus:outline-none text-right placeholder:text-studio-textDim/50"
      />
      <select
        value={unitVal}
        onChange={(e) => {
          const newU = e.target.value;
          setUnitVal(newU);
          commitChange(numVal, newU);
        }}
        className="bg-studio-panel text-studio-textMuted hover:text-studio-text text-3xs font-mono h-full px-1 border-l border-studio-border focus:outline-none cursor-pointer rounded-r shrink-0"
      >
        {units.map((u) => (
          <option key={u} value={u} className="bg-studio-panel text-studio-text">
            {u}
          </option>
        ))}
      </select>
    </div>
  );
};
