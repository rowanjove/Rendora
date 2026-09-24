import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { ColorInput } from '../common/ColorInput';
import { UnitInput } from '../common/UnitInput';
import { Shapes, Palette, Activity } from 'lucide-react';

export const SvgInspector: React.FC = () => {
  const {
    selectedNodeId,
    nodes,
    selectedNodeComputedStyles,
    updateNodeAttribute,
    updateSelectedNodeStyle,
  } = useEditorStore();

  if (!selectedNodeId) return null;
  const node = nodes.get(selectedNodeId);
  if (!node) return null;

  const isSvgElement = ['svg', 'path', 'circle', 'rect', 'line', 'polygon', 'g'].includes(
    node.tag.toLowerCase()
  );
  if (!isSvgElement) return null;

  const cs = selectedNodeComputedStyles;
  const attr = node.attributes;

  const currentFill = attr.fill || cs['fill'] || 'currentColor';
  const currentStroke = attr.stroke || cs['stroke'] || 'none';
  const currentStrokeWidth = attr['stroke-width'] || cs['stroke-width'] || '2';
  const currentLineCap = attr['stroke-linecap'] || cs['stroke-linecap'] || 'round';
  const currentLineJoin = attr['stroke-linejoin'] || cs['stroke-linejoin'] || 'round';
  const currentViewBox = attr.viewBox || '';

  const setFill = (val: string) => {
    updateNodeAttribute('fill', val);
    updateSelectedNodeStyle('fill', val);
  };

  const setStroke = (val: string) => {
    updateNodeAttribute('stroke', val);
    updateSelectedNodeStyle('stroke', val);
  };

  const setStrokeWidth = (val: string) => {
    updateNodeAttribute('stroke-width', val);
    updateSelectedNodeStyle('stroke-width', val);
  };

  const lineCapOptions = ['round', 'butt', 'square'];
  const lineJoinOptions = ['round', 'miter', 'bevel'];

  return (
    <div className="flex flex-col border-b border-studio-borderSubtle bg-studio-surface/40 p-3 gap-3">
      {/* 标题 */}
      <div className="flex items-center justify-between text-2xs font-semibold uppercase tracking-wider text-studio-textDim">
        <div className="flex items-center gap-1.5">
          <Shapes className="w-3 h-3 text-studio-accent" />
          <span>矢量图形编辑 (SVG / Path)</span>
        </div>
      </div>

      {/* 1. 填充颜色 Fill */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-3xs font-medium text-studio-textMuted">
          <span>填充色 (Fill)</span>
          <div className="flex items-center gap-1 font-mono text-4xs">
            <button
              onClick={() => setFill('none')}
              className={`px-1 rounded border ${
                currentFill === 'none'
                  ? 'bg-studio-accent text-white border-studio-accent'
                  : 'bg-studio-panel border-studio-border text-studio-textDim hover:text-studio-text'
              }`}
            >
              none
            </button>
            <button
              onClick={() => setFill('currentColor')}
              className={`px-1 rounded border ${
                currentFill === 'currentColor'
                  ? 'bg-studio-accent text-white border-studio-accent'
                  : 'bg-studio-panel border-studio-border text-studio-textDim hover:text-studio-text'
              }`}
            >
              current
            </button>
          </div>
        </div>
        {currentFill !== 'none' && currentFill !== 'currentColor' && (
          <ColorInput value={currentFill} onChange={setFill} />
        )}
      </div>

      {/* 2. 描边颜色 Stroke */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-3xs font-medium text-studio-textMuted">
          <span>描边色 (Stroke)</span>
          <div className="flex items-center gap-1 font-mono text-4xs">
            <button
              onClick={() => setStroke('none')}
              className={`px-1 rounded border ${
                currentStroke === 'none'
                  ? 'bg-studio-accent text-white border-studio-accent'
                  : 'bg-studio-panel border-studio-border text-studio-textDim hover:text-studio-text'
              }`}
            >
              none
            </button>
            <button
              onClick={() => setStroke('currentColor')}
              className={`px-1 rounded border ${
                currentStroke === 'currentColor'
                  ? 'bg-studio-accent text-white border-studio-accent'
                  : 'bg-studio-panel border-studio-border text-studio-textDim hover:text-studio-text'
              }`}
            >
              current
            </button>
          </div>
        </div>
        {currentStroke !== 'none' && currentStroke !== 'currentColor' && (
          <ColorInput value={currentStroke} onChange={setStroke} />
        )}
      </div>

      {/* 3. 描边粗细 Stroke Width */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-3xs font-medium text-studio-textMuted">
          <span>描边宽度 (Stroke Width)</span>
          <span className="font-mono text-4xs text-studio-textDim">{currentStrokeWidth}</span>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {['1', '1.5', '2', '2.5', '3'].map((w) => {
            const isActive = currentStrokeWidth === w || currentStrokeWidth === `${w}px`;
            return (
              <button
                key={w}
                onClick={() => setStrokeWidth(w)}
                className={`py-1 rounded text-3xs font-mono font-medium border text-center transition-colors ${
                  isActive
                    ? 'bg-studio-accent text-white border-studio-accent shadow-sm'
                    : 'bg-studio-panel border-studio-border text-studio-textMuted hover:text-studio-text hover:border-studio-hover'
                }`}
              >
                {w}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. 端点与拐角 (LineCap & LineJoin) */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <div className="flex flex-col gap-1">
          <label className="text-3xs font-medium text-studio-textMuted">端点 (LineCap)</label>
          <div className="grid grid-cols-3 gap-0.5 bg-studio-panel p-0.5 rounded border border-studio-border">
            {lineCapOptions.map((cap) => (
              <button
                key={cap}
                onClick={() => updateNodeAttribute('stroke-linecap', cap)}
                className={`py-0.5 rounded text-4xs font-mono transition-colors text-center ${
                  currentLineCap === cap
                    ? 'bg-studio-accent text-white font-medium'
                    : 'text-studio-textDim hover:text-studio-text'
                }`}
              >
                {cap}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-3xs font-medium text-studio-textMuted">拐角 (LineJoin)</label>
          <div className="grid grid-cols-3 gap-0.5 bg-studio-panel p-0.5 rounded border border-studio-border">
            {lineJoinOptions.map((join) => (
              <button
                key={join}
                onClick={() => updateNodeAttribute('stroke-linejoin', join)}
                className={`py-0.5 rounded text-4xs font-mono transition-colors text-center ${
                  currentLineJoin === join
                    ? 'bg-studio-accent text-white font-medium'
                    : 'text-studio-textDim hover:text-studio-text'
                }`}
              >
                {join}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5. ViewBox (仅对 SVG 根节点呈现) */}
      {node.tag.toLowerCase() === 'svg' && (
        <div className="flex flex-col gap-1 pt-1 border-t border-studio-borderSubtle">
          <label className="text-3xs font-medium text-studio-textMuted">视口比例 (ViewBox)</label>
          <input
            type="text"
            value={currentViewBox}
            onChange={(e) => updateNodeAttribute('viewBox', e.target.value)}
            placeholder="0 0 24 24"
            className="w-full bg-studio-panel border border-studio-border rounded px-2 h-6 font-mono text-2xs text-studio-text focus:outline-none focus:border-studio-accent"
          />
        </div>
      )}
    </div>
  );
};
