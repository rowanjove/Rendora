import React, { useState, useEffect } from 'react';

interface ColorInputProps {
  label?: string;
  value: string;
  onChange: (color: string) => void;
  onPreview?: (color: string) => void;
  className?: string;
}

export const ColorInput: React.FC<ColorInputProps> = ({
  label,
  value,
  onChange,
  onPreview,
  className = '',
}) => {
  const [internalColor, setInternalColor] = useState(value || '#ffffff');

  useEffect(() => {
    setInternalColor(value || '#ffffff');
  }, [value]);

  // 提取有效 hex 进行原生 color input 兼容
  const getHexForPicker = (val: string) => {
    if (val.startsWith('#') && (val.length === 7 || val.length === 4)) {
      return val.length === 4 ? `#${val[1]}${val[1]}${val[2]}${val[2]}${val[3]}${val[3]}` : val;
    }
    return '#3e63dd';
  };

  return (
    <div className={`flex items-center bg-studio-surface border border-studio-border hover:border-studio-hover rounded h-7 text-xs select-none transition-colors px-1.5 gap-1.5 ${className}`}>
      {label && (
        <span className="font-mono text-xs text-studio-textMuted uppercase tracking-wider font-medium">
          {label}
        </span>
      )}
      
      {/* 隐藏原生 input 用真实色块替代 */}
      <label className="relative flex items-center justify-center cursor-pointer shrink-0">
        <div
          className="w-4 h-4 rounded border border-studio-border shadow-inner"
          style={{ backgroundColor: internalColor }}
        />
        <input
          type="color"
          value={getHexForPicker(internalColor)}
          onInput={(e) => {
            const val = (e.target as HTMLInputElement).value;
            setInternalColor(val);
            if (onPreview) {
              onPreview(val);
            }
          }}
          onChange={(e) => {
            const val = e.target.value;
            setInternalColor(val);
            if (val !== value) {
              onChange(val);
            }
          }}
          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
        />
      </label>

      <input
        type="text"
        value={internalColor}
        onChange={(e) => {
          const val = e.target.value;
          setInternalColor(val);
          if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(val) || val.startsWith('rgb') || val.startsWith('hsl')) {
            if (onPreview) {
              onPreview(val);
            }
          }
        }}
        onBlur={() => {
          if (internalColor !== value) onChange(internalColor);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && internalColor !== value) onChange(internalColor);
        }}
        className="w-full bg-transparent font-mono text-studio-text text-xs font-medium focus:outline-none"
        placeholder="#000000"
      />
    </div>
  );
};
