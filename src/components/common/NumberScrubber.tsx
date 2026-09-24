import React, { useState, useRef, useEffect } from 'react';

interface NumberScrubberProps {
  label: string;
  value: number;
  onChange: (val: number) => void;
  onPreview?: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  className?: string;
}

export const NumberScrubber: React.FC<NumberScrubberProps> = ({
  label,
  value,
  onChange,
  onPreview,
  min = -Infinity,
  max = Infinity,
  step = 1,
  suffix = 'px',
  className = '',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState(value.toString());
  const startPos = useRef<{ x: number; val: number }>({ x: 0, val: 0 });
  const latestValueRef = useRef<number>(value);

  useEffect(() => {
    setInputValue(value.toString());
    latestValueRef.current = value;
  }, [value]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isEditing) return;
    setIsDragging(true);
    startPos.current = { x: e.clientX, val: value };
    latestValueRef.current = value;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientX - startPos.current.x;
      const multiplier = moveEvent.shiftKey ? 10 : moveEvent.altKey ? 0.1 : 1;
      const nextVal = Math.round((startPos.current.val + delta * step * multiplier) * 10) / 10;
      const clamped = Math.min(Math.max(nextVal, min), max);
      latestValueRef.current = clamped;
      setInputValue(clamped.toString());
      if (onPreview) {
        onPreview(clamped);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      // 仅在鼠标释放时提交单次原子变更命令至撤销栈，杜绝频繁打满
      if (latestValueRef.current !== startPos.current.val) {
        onChange(latestValueRef.current);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleInputBlur = () => {
    setIsEditing(false);
    const num = parseFloat(inputValue);
    if (!isNaN(num)) {
      const clamped = Math.min(Math.max(num, min), max);
      onChange(clamped);
    } else {
      setInputValue(value.toString());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleInputBlur();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const stepVal = e.shiftKey ? 10 : 1;
      onChange(Math.min(value + stepVal, max));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const stepVal = e.shiftKey ? 10 : 1;
      onChange(Math.max(value - stepVal, min));
    }
  };

  return (
    <div
      className={`flex items-center bg-studio-surface border border-studio-border hover:border-studio-hover rounded h-7 text-xs select-none transition-colors ${className}`}
    >
      <div
        onMouseDown={handleMouseDown}
        className="px-2 font-mono text-xs text-studio-textMuted uppercase tracking-wider cursor-ew-resize hover:text-studio-text font-medium"
        title="拖动调整数值（Shift 加速，Alt 精微）"
      >
        {label}
      </div>

      {isEditing ? (
        <input
          type="text"
          autoFocus
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onBlur={handleInputBlur}
          onKeyDown={handleKeyDown}
          className="w-full bg-transparent px-1 font-mono text-studio-text text-xs font-medium focus:outline-none text-right"
        />
      ) : (
        <div
          onClick={() => setIsEditing(true)}
          className="w-full px-2 font-mono text-studio-text text-xs font-medium text-right truncate cursor-text"
        >
          {value}
          <span className="text-studio-textMuted ml-0.5 text-xs">{suffix}</span>
        </div>
      )}
    </div>
  );
};
