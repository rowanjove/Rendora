import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { RotateCw, Move, FlipHorizontal, FlipVertical, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';

export const TransformInspector: React.FC = () => {
  const { selectedNodeComputedStyles, updateSelectedNodeStyle } = useEditorStore();
  const [isOpen, setIsOpen] = useState(false);

  const rawTransform = selectedNodeComputedStyles['transform'] || '';

  // 辅助解析 transform 字符串
  const parseRotate = (): number => {
    const match = rawTransform.match(/rotate\(([-0-9.]+)deg\)/);
    return match ? parseFloat(match[1]) : 0;
  };

  const parseScaleX = (): number => {
    const match = rawTransform.match(/scaleX?\(([-0-9.]+)/);
    return match ? parseFloat(match[1]) : 1;
  };

  const parseScaleY = (): number => {
    const match = rawTransform.match(/scaleY\(([-0-9.]+)\)/);
    return match ? parseFloat(match[1]) : parseScaleX();
  };

  const parseSkewX = (): number => {
    const match = rawTransform.match(/skewX\(([-0-9.]+)deg\)/);
    return match ? parseFloat(match[1]) : 0;
  };

  const parseSkewY = (): number => {
    const match = rawTransform.match(/skewY\(([-0-9.]+)deg\)/);
    return match ? parseFloat(match[1]) : 0;
  };

  const rotate = parseRotate();
  const scaleX = parseScaleX();
  const scaleY = parseScaleY();
  const skewX = parseSkewX();
  const skewY = parseSkewY();

  const applyTransform = (newRot: number, newSx: number, newSy: number, newSkx: number, newSky: number) => {
    const parts: string[] = [];
    if (newRot !== 0) parts.push(`rotate(${newRot}deg)`);
    if (newSx !== 1 || newSy !== 1) parts.push(`scale(${newSx}, ${newSy})`);
    if (newSkx !== 0) parts.push(`skewX(${newSkx}deg)`);
    if (newSky !== 0) parts.push(`skewY(${newSky}deg)`);

    const result = parts.length > 0 ? parts.join(' ') : 'none';
    updateSelectedNodeStyle('transform', result);
  };

  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateSelectedNodeStyle('transform', 'none');
  };

  return (
    <div className="border-b border-studio-borderSubtle">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 flex items-center justify-between text-2xs font-semibold text-studio-textDim hover:text-studio-text uppercase tracking-wider"
      >
        <div className="flex items-center gap-1.5">
          <RotateCw className="w-3 h-3 text-cyan-400" />
          <span>自由变换 (Transform)</span>
          {rawTransform && rawTransform !== 'none' && (
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
          )}
        </div>
        <div className="flex items-center gap-1">
          {rawTransform && rawTransform !== 'none' && (
            <span
              onClick={handleReset}
              className="text-4xs text-studio-textDim hover:text-rose-400 font-mono px-1 py-0.2 rounded hover:bg-studio-surface"
              title="重置变换"
            >
              Reset
            </span>
          )}
          {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3 text-studio-textDim" />}
        </div>
      </button>

      {isOpen && (
        <div className="p-3 pt-0 space-y-3">
          {/* Rotate 旋转 */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-3xs text-studio-textDim">
              <span className="flex items-center gap-1">
                <RotateCw className="w-2.5 h-2.5" />
                <span>旋转 (Rotate)</span>
              </span>
              <span className="font-mono text-studio-text">{rotate}°</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="-180"
                max="180"
                value={rotate}
                onChange={(e) => applyTransform(parseFloat(e.target.value), scaleX, scaleY, skewX, skewY)}
                className="flex-1 accent-studio-accent cursor-pointer h-1 bg-studio-surface rounded"
              />
              <input
                type="number"
                value={rotate}
                onChange={(e) => applyTransform(parseFloat(e.target.value) || 0, scaleX, scaleY, skewX, skewY)}
                className="w-12 bg-studio-bg border border-studio-border rounded px-1.5 py-0.5 text-2xs text-studio-text font-mono text-right"
              />
            </div>
            {/* 快速角度预设 */}
            <div className="flex gap-1">
              {[0, 45, 90, 180].map((deg) => (
                <button
                  key={deg}
                  onClick={() => applyTransform(deg, scaleX, scaleY, skewX, skewY)}
                  className={`flex-1 py-0.5 rounded text-4xs font-mono transition-colors ${
                    rotate === deg
                      ? 'bg-studio-accent text-white font-semibold'
                      : 'bg-studio-surface text-studio-textDim hover:text-studio-text'
                  }`}
                >
                  {deg}°
                </button>
              ))}
            </div>
          </div>

          {/* Scale 缩放 */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <span className="text-3xs text-studio-textDim flex items-center gap-1">
                <FlipHorizontal className="w-2.5 h-2.5" />
                <span>Scale X</span>
              </span>
              <input
                type="number"
                step="0.1"
                value={scaleX}
                onChange={(e) => applyTransform(rotate, parseFloat(e.target.value) || 1, scaleY, skewX, skewY)}
                className="bg-studio-bg border border-studio-border rounded px-2 py-1 text-2xs text-studio-text font-mono"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-3xs text-studio-textDim flex items-center gap-1">
                <FlipVertical className="w-2.5 h-2.5" />
                <span>Scale Y</span>
              </span>
              <input
                type="number"
                step="0.1"
                value={scaleY}
                onChange={(e) => applyTransform(rotate, scaleX, parseFloat(e.target.value) || 1, skewX, skewY)}
                className="bg-studio-bg border border-studio-border rounded px-2 py-1 text-2xs text-studio-text font-mono"
              />
            </div>
          </div>

          {/* Skew 倾斜 */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <span className="text-3xs text-studio-textDim">Skew X (deg)</span>
              <input
                type="number"
                value={skewX}
                onChange={(e) => applyTransform(rotate, scaleX, scaleY, parseFloat(e.target.value) || 0, skewY)}
                className="bg-studio-bg border border-studio-border rounded px-2 py-1 text-2xs text-studio-text font-mono"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-3xs text-studio-textDim">Skew Y (deg)</span>
              <input
                type="number"
                value={skewY}
                onChange={(e) => applyTransform(rotate, scaleX, scaleY, skewX, parseFloat(e.target.value) || 0)}
                className="bg-studio-bg border border-studio-border rounded px-2 py-1 text-2xs text-studio-text font-mono"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
