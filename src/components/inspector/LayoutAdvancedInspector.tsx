import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import {
  ArrowRight,
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  LayoutGrid,
  Columns,
  WrapText,
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
  Maximize,
} from 'lucide-react';

export const LayoutAdvancedInspector: React.FC = () => {
  const { selectedNodeComputedStyles, updateSelectedNodeStyle } = useEditorStore();

  const display = selectedNodeComputedStyles['display'] || 'block';
  const isFlex = display === 'flex' || display === 'inline-flex';
  const isGrid = display === 'grid' || display === 'inline-grid';

  if (!isFlex && !isGrid) return null;

  // Flex 属性
  const flexDirection = selectedNodeComputedStyles['flex-direction'] || 'row';
  const flexWrap = selectedNodeComputedStyles['flex-wrap'] || 'nowrap';
  const justifyContent = selectedNodeComputedStyles['justify-content'] || 'normal';
  const alignItems = selectedNodeComputedStyles['align-items'] || 'normal';
  const gap = selectedNodeComputedStyles['gap'] || '0px';

  // Grid 属性
  const gridTemplateColumns = selectedNodeComputedStyles['grid-template-columns'] || 'none';

  return (
    <div className="p-3 bg-studio-surface/50 border border-studio-borderSubtle rounded-md flex flex-col gap-3 my-2 animate-fadeIn">
      {/* 标题 */}
      <div className="flex items-center justify-between text-2xs font-semibold text-studio-accent uppercase tracking-wider">
        <div className="flex items-center gap-1.5">
          {isFlex ? <WrapText className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
          <span>{isFlex ? 'Flex 弹性容器排版 (PRD 25 节)' : 'Grid 网格容器排版 (PRD 26 节)'}</span>
        </div>
      </div>

      {isFlex && (
        <div className="space-y-2.5">
          {/* Flex Direction */}
          <div className="flex flex-col gap-1">
            <span className="text-xs text-studio-textMuted font-medium">主轴方向 (Direction)</span>
            <div className="grid grid-cols-4 gap-1">
              {[
                { val: 'row', label: '行 (→)', icon: <ArrowRight className="w-3.5 h-3.5" /> },
                { val: 'row-reverse', label: '逆行 (←)', icon: <ArrowLeft className="w-3.5 h-3.5" /> },
                { val: 'column', label: '列 (↓)', icon: <ArrowDown className="w-3.5 h-3.5" /> },
                { val: 'column-reverse', label: '逆列 (↑)', icon: <ArrowUp className="w-3.5 h-3.5" /> },
              ].map((item) => (
                <button
                  key={item.val}
                  onClick={() => updateSelectedNodeStyle('flex-direction', item.val)}
                  className={`flex items-center justify-center gap-1 py-1 rounded text-xs font-mono transition-colors ${
                    flexDirection === item.val
                      ? 'bg-studio-accent text-white font-semibold shadow-sm'
                      : 'bg-studio-surface border border-studio-border text-studio-textMuted hover:text-studio-text hover:border-studio-hover'
                  }`}
                  title={item.label}
                >
                  {item.icon}
                </button>
              ))}
            </div>
          </div>

          {/* Flex Wrap */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-studio-textMuted font-medium">自动折行 (Wrap)</span>
            <div className="flex gap-1">
              {['nowrap', 'wrap'].map((val) => (
                <button
                  key={val}
                  onClick={() => updateSelectedNodeStyle('flex-wrap', val)}
                  className={`px-2.5 py-0.5 rounded text-xs font-mono transition-colors ${
                    flexWrap === val
                      ? 'bg-studio-accent text-white font-semibold shadow-sm'
                      : 'bg-studio-surface border border-studio-border text-studio-textMuted hover:text-studio-text hover:border-studio-hover'
                  }`}
                >
                  {val === 'nowrap' ? '不折行' : '折行'}
                </button>
              ))}
            </div>
          </div>

          {/* Justify Content */}
          <div className="flex flex-col gap-1">
            <span className="text-xs text-studio-textMuted font-medium">主轴分布 (Justify Content)</span>
            <div className="grid grid-cols-5 gap-1 text-3xs font-mono">
              {[
                { val: 'flex-start', label: 'Start' },
                { val: 'center', label: 'Center' },
                { val: 'flex-end', label: 'End' },
                { val: 'space-between', label: 'Between' },
                { val: 'space-around', label: 'Around' },
              ].map((item) => (
                <button
                  key={item.val}
                  onClick={() => updateSelectedNodeStyle('justify-content', item.val)}
                  className={`py-1 rounded text-center truncate px-0.5 transition-colors ${
                    justifyContent.includes(item.val)
                      ? 'bg-studio-accent text-white font-semibold shadow-sm'
                      : 'bg-studio-surface border border-studio-border text-studio-textMuted hover:text-studio-text hover:border-studio-hover'
                  }`}
                  title={item.val}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Align Items */}
          <div className="flex flex-col gap-1">
            <span className="text-xs text-studio-textMuted font-medium">交叉轴对齐 (Align Items)</span>
            <div className="grid grid-cols-4 gap-1 text-3xs font-mono">
              {[
                { val: 'stretch', label: 'Stretch' },
                { val: 'flex-start', label: 'Start' },
                { val: 'center', label: 'Center' },
                { val: 'flex-end', label: 'End' },
              ].map((item) => (
                <button
                  key={item.val}
                  onClick={() => updateSelectedNodeStyle('align-items', item.val)}
                  className={`py-1 rounded text-center truncate px-0.5 transition-colors ${
                    alignItems.includes(item.val)
                      ? 'bg-studio-accent text-white font-semibold shadow-sm'
                      : 'bg-studio-surface border border-studio-border text-studio-textMuted hover:text-studio-text hover:border-studio-hover'
                  }`}
                  title={item.val}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Gap */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-studio-textMuted font-medium">元素间距 (Gap)</span>
            <input
              type="text"
              value={gap}
              onChange={(e) => updateSelectedNodeStyle('gap', e.target.value)}
              placeholder="16px 或 1rem"
              className="w-24 bg-studio-bg border border-studio-border rounded px-2 py-0.5 text-xs text-studio-text font-mono text-right"
            />
          </div>
        </div>
      )}

      {isGrid && (
        <div className="space-y-2.5">
          {/* Grid Columns Presets */}
          <div className="flex flex-col gap-1">
            <span className="text-xs text-studio-textMuted font-medium">列模板预设 (Columns Template)</span>
            <div className="grid grid-cols-3 gap-1 text-xs font-mono">
              {[
                { label: '双列等宽', val: 'repeat(2, minmax(0, 1fr))' },
                { label: '三列等宽', val: 'repeat(3, minmax(0, 1fr))' },
                { label: '四列等宽', val: 'repeat(4, minmax(0, 1fr))' },
                { label: '自适应卡片', val: 'repeat(auto-fit, minmax(240px, 1fr))' },
                { label: '左侧固定', val: '240px 1fr' },
                { label: '右侧固定', val: '1fr 240px' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => updateSelectedNodeStyle('grid-template-columns', preset.val)}
                  className="py-1 px-1 rounded bg-studio-surface border border-studio-border text-studio-textMuted hover:text-studio-text hover:border-studio-hover text-center transition-colors truncate text-xs"
                  title={preset.val}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={gridTemplateColumns}
              onChange={(e) => updateSelectedNodeStyle('grid-template-columns', e.target.value)}
              placeholder="自定义 grid-template-columns"
              className="w-full bg-studio-bg border border-studio-border rounded px-2 py-1 text-xs text-studio-text font-mono mt-1"
            />
          </div>

          {/* Grid Gap */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-studio-textMuted font-medium">网格间距 (Gap)</span>
            <input
              type="text"
              value={gap}
              onChange={(e) => updateSelectedNodeStyle('gap', e.target.value)}
              placeholder="20px 或 1.5rem"
              className="w-24 bg-studio-bg border border-studio-border rounded px-2 py-0.5 text-xs text-studio-text font-mono text-right"
            />
          </div>
        </div>
      )}
    </div>
  );
};
