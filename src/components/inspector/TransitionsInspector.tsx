import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { NumberScrubber } from '../common/NumberScrubber';
import { Sparkles, Play, ChevronDown, ChevronRight, Zap } from 'lucide-react';

export const TransitionsInspector: React.FC = () => {
  const {
    selectedNodeId,
    selectedNodeComputedStyles,
    updateSelectedNodeStyle,
  } = useEditorStore();

  const [isOpen, setIsOpen] = useState(false);

  if (!selectedNodeId) return null;

  const cs = selectedNodeComputedStyles;
  const currentTransition = cs['transition'] || '';

  // 解析简写或者单独属性
  const currentProp = cs['transition-property'] || 'all';
  const currentDuration = parseFloat(cs['transition-duration']) ? `${parseFloat(cs['transition-duration']) * 1000}ms` : '200ms';
  const currentTiming = cs['transition-timing-function'] || 'ease';
  const currentDelay = parseFloat(cs['transition-delay']) ? `${parseFloat(cs['transition-delay']) * 1000}ms` : '0ms';

  const timingOptions = [
    { label: 'Ease', value: 'ease' },
    { label: 'Linear', value: 'linear' },
    { label: 'Ease Out', value: 'ease-out' },
    { label: 'Ease In', value: 'ease-in' },
    { label: 'Spring', value: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  ];

  const propertyOptions = [
    'all',
    'transform',
    'opacity',
    'background-color',
    'color',
    'box-shadow',
  ];

  const presets = [
    {
      name: '微交互悬浮',
      desc: '轻微位移与阴影增强',
      style: { prop: 'all', duration: '200ms', timing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    },
    {
      name: '平滑淡入',
      desc: '透明度与柔和变色',
      style: { prop: 'all', duration: '300ms', timing: 'ease-out' },
    },
    {
      name: '弹性缩放',
      desc: '适合按钮按压回弹',
      style: { prop: 'transform', duration: '150ms', timing: 'ease-in-out' },
    },
  ];

  const applyTransition = (prop: string, duration: string, timing: string, delay: string) => {
    updateSelectedNodeStyle('transition', `${prop} ${duration} ${timing} ${delay}`.trim());
  };

  const handleTestAnimation = () => {
    const iframe = document.querySelector('iframe') as HTMLIFrameElement;
    if (iframe?.contentWindow && selectedNodeId) {
      // 临时向沙箱发送晃动/悬浮高亮预览
      iframe.contentWindow.postMessage(
        {
          type: 'TEST_ANIMATION',
          nodeId: selectedNodeId,
        },
        '*'
      );
    }
  };

  return (
    <div className="border-b border-studio-borderSubtle">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 flex items-center justify-between text-2xs font-semibold text-studio-textDim hover:text-studio-text uppercase tracking-wider transition-colors"
      >
        <div className="flex items-center gap-1.5">
          <Zap className="w-3 h-3 text-studio-accent" />
          <span>过渡动效 (Transition)</span>
        </div>
        <div className="flex items-center gap-1.5">
          {currentTransition && currentTransition !== 'none' && (
            <span className="w-1.5 h-1.5 rounded-full bg-studio-accent" title="已配置过渡" />
          )}
          {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </div>
      </button>

      {isOpen && (
        <div className="p-3 pt-0 flex flex-col gap-2.5">
          {/* 预设动效 */}
          <div className="flex flex-col gap-1">
            <span className="text-3xs font-medium text-studio-textDim uppercase">常用动效预设</span>
            <div className="grid grid-cols-3 gap-1">
              {presets.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => applyTransition(preset.style.prop, preset.style.duration, preset.style.timing, '0ms')}
                  className="px-1.5 py-1 bg-studio-surface border border-studio-border hover:border-studio-hover rounded text-3xs font-medium text-studio-textMuted hover:text-studio-text transition-colors text-left"
                  title={preset.desc}
                >
                  <div className="truncate font-medium">{preset.name}</div>
                  <div className="font-mono text-4xs text-studio-textDim truncate">{preset.style.duration}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 属性选择 */}
          <div className="flex flex-col gap-1">
            <label className="text-3xs text-studio-textMuted font-medium">作用属性 (Property)</label>
            <select
              value={currentProp}
              onChange={(e) => applyTransition(e.target.value, currentDuration, currentTiming, currentDelay)}
              className="bg-studio-surface text-studio-text font-mono text-2xs h-6 px-1.5 border border-studio-border rounded hover:border-studio-hover focus:outline-none cursor-pointer"
            >
              {propertyOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* 持续时间与延迟 */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-3xs text-studio-textMuted font-medium">持续时长 (Duration)</label>
              <div className="flex items-center gap-1 bg-studio-surface border border-studio-border rounded px-1.5 h-6">
                <input
                  type="text"
                  value={currentDuration}
                  onChange={(e) => applyTransition(currentProp, e.target.value, currentTiming, currentDelay)}
                  className="w-full bg-transparent font-mono text-2xs text-studio-text focus:outline-none"
                  placeholder="200ms"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-3xs text-studio-textMuted font-medium">延迟启动 (Delay)</label>
              <div className="flex items-center gap-1 bg-studio-surface border border-studio-border rounded px-1.5 h-6">
                <input
                  type="text"
                  value={currentDelay}
                  onChange={(e) => applyTransition(currentProp, currentDuration, currentTiming, e.target.value)}
                  className="w-full bg-transparent font-mono text-2xs text-studio-text focus:outline-none"
                  placeholder="0ms"
                />
              </div>
            </div>
          </div>

          {/* 缓动曲线 */}
          <div className="flex flex-col gap-1">
            <label className="text-3xs text-studio-textMuted font-medium">缓动曲线 (Timing Function)</label>
            <div className="grid grid-cols-5 gap-1">
              {timingOptions.map((timing) => {
                const isActive = currentTiming === timing.value;
                return (
                  <button
                    key={timing.value}
                    onClick={() => applyTransition(currentProp, currentDuration, timing.value, currentDelay)}
                    className={`py-1 rounded text-3xs font-mono font-medium border text-center transition-colors truncate ${
                      isActive
                        ? 'bg-studio-accent text-white border-studio-accent shadow-sm'
                        : 'bg-studio-surface border-studio-border text-studio-textMuted hover:text-studio-text hover:border-studio-hover'
                    }`}
                    title={timing.value}
                  >
                    {timing.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 快速清除 */}
          <div className="flex items-center justify-between pt-1 border-t border-studio-borderSubtle">
            <span className="font-mono text-4xs text-studio-textDim truncate max-w-[170px]">
              {currentTransition || '无过渡配置'}
            </span>
            <button
              onClick={() => updateSelectedNodeStyle('transition', 'none')}
              className="text-3xs text-rose-400/80 hover:text-rose-400 hover:underline"
            >
              清除过渡
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
