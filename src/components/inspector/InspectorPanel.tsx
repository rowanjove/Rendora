import React, { useState, useEffect, useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { UnitInput } from '../common/UnitInput';
import { ColorInput } from '../common/ColorInput';
import { NumberScrubber } from '../common/NumberScrubber';
import { CssEngine } from '../../core/parser/CssEngine';
import { ImageInspector } from './ImageInspector';
import { SvgInspector } from './SvgInspector';
import { TransitionsInspector } from './TransitionsInspector';
import { AttributesInspector } from './AttributesInspector';
import { TransformInspector } from './TransformInspector';
import { LayoutAdvancedInspector } from './LayoutAdvancedInspector';
import { LayoutExplainerModal } from './LayoutExplainerModal';
import {
  Maximize2,
  Layout,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Type,
  Palette,
  Square,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Info,
  Plus,
  X,
  Sliders,
  RotateCw,
  Component,
  HelpCircle,
} from 'lucide-react';

const BoxModelInput: React.FC<{
  value: number;
  colorClass: string;
  onCommit: (val: string) => void;
  className?: string;
}> = ({ value, colorClass, onCommit, className = 'w-10' }) => {
  const [val, setVal] = useState(value.toString());
  const timerRef = useRef<any>(null);

  useEffect(() => {
    setVal(value.toString());
  }, [value]);

  const commit = (next: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const num = parseFloat(next);
    if (!isNaN(num)) {
      onCommit(`${num}px`);
    }
  };

  return (
    <input
      type="text"
      value={val}
      onChange={(e) => {
        const text = e.target.value;
        setVal(text);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          commit(text);
        }, 180);
      }}
      onBlur={() => commit(val)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit(val);
      }}
      className={`${className} text-center font-mono text-2xs font-semibold bg-transparent ${colorClass} focus:outline-none focus:bg-studio-panel rounded py-0.5`}
    />
  );
};

export const InspectorPanel: React.FC = () => {
  const {
    selectedNodeId,
    nodes,
    selectedNodeComputedStyles,
    selectedNodeBoxModel,
    activeBreakpoint,
    parsedCssRules,
    activePseudoState,
    setActivePseudoState,
    updateSelectedNodeStyle,
    updateSelectedNodeText,
    resetPropertyOverride,
    symbols,
    detachSymbolInstance,
  } = useEditorStore();

  const [isExplainerOpen, setIsExplainerOpen] = useState(false);

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    size: true,
    layout: true,
    spacing: true,
    typography: true,
    appearance: true,
    effects: true,
    border: true,
    source: true,
  });

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!selectedNodeId) {
    return (
      <aside className="w-80 border-l border-studio-border bg-studio-panel flex flex-col shrink-0 select-none z-20 h-full p-6 text-center text-studio-textMuted justify-center items-center gap-2.5">
        <Sliders className="w-10 h-10 opacity-30 text-studio-textMuted" />
        <span className="text-sm font-semibold text-studio-text">未选中元素</span>
        <p className="text-xs text-studio-textMuted leading-relaxed max-w-[210px]">
          在左侧图层树或画布中点击任意 HTML 元素以检查并修改样式属性。
        </p>
      </aside>
    );
  }

  const node = nodes.get(selectedNodeId);
  const cs = selectedNodeComputedStyles;
  const bm = selectedNodeBoxModel;

  // 辅助快捷修改 style 的包装器
  const setStyle = (prop: string, val: string) => {
    updateSelectedNodeStyle(prop, val);
  };

  // 计算样式来源追溯列表
  const getStyleTrace = (prop: string) => {
    if (!node) return null;
    return CssEngine.tracePropertySource(
      prop,
      cs[prop] || '',
      node.classes,
      node.tag,
      node.attributes.id || '',
      node.attributes.style || '',
      parsedCssRules,
      activeBreakpoint.mediaQuery
    );
  };

  const currentDisplay = cs['display'] || 'block';
  const isFlex = currentDisplay.includes('flex');
  const isGrid = currentDisplay.includes('grid');

  return (
    <aside className="w-80 border-l border-studio-border bg-studio-panel flex flex-col shrink-0 select-none z-20 h-full overflow-y-auto font-sans">
      {/* 1. Header: Element Identity */}
      <div className="p-3 border-b border-studio-border flex flex-col gap-1.5 bg-studio-surface/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 rounded bg-studio-accent/20 border border-studio-accent/40 font-mono text-2xs text-studio-accent font-semibold uppercase">
              {node?.tag}
            </span>
            <span className="font-semibold text-xs text-studio-text truncate max-w-[130px]">
              {node?.name}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsExplainerOpen(true)}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-studio-surface border border-studio-border hover:border-studio-accent text-3xs text-studio-textMuted hover:text-studio-accent transition-colors cursor-pointer"
              title="排版与样式成因透视分析 (PRD 114 节 Why is this here?)"
            >
              <Sparkles className="w-2.5 h-2.5 text-studio-accent" />
              <span>成因透视</span>
            </button>
            <span className="text-3xs font-mono text-studio-textDim">
              {activeBreakpoint.name}
            </span>
          </div>
        </div>

        {/* Symbol Association & Detach (PRD 65 节) */}
        {(() => {
          const currentSymbol = Array.from(symbols.values()).find(
            (s) => s.masterNodeId === selectedNodeId || s.instanceNodeIds.includes(selectedNodeId)
          );
          if (!currentSymbol) return null;
          const isMaster = currentSymbol.masterNodeId === selectedNodeId;

          return (
            <div className="flex items-center justify-between px-2 py-1 bg-violet-500/10 border border-violet-500/30 rounded text-3xs font-mono">
              <span className="flex items-center gap-1 text-violet-300">
                <Component className="w-3 h-3 text-violet-400" />
                <span>{isMaster ? `母版: ${currentSymbol.name}` : `实例: ${currentSymbol.name}`}</span>
              </span>
              <button
                onClick={() => detachSymbolInstance(selectedNodeId)}
                className="text-studio-textDim hover:text-rose-400 underline cursor-pointer"
                title="解绑此组件实例 (PRD 65 节 Detach Instance)"
              >
                解绑 (Detach)
              </button>
            </div>
          );
        })()}

        {/* Classes Tags */}
        <div className="flex flex-wrap gap-1 items-center mt-1">
          {node?.classes.map((c) => (
            <span
              key={c}
              className="font-mono text-3xs bg-studio-panel border border-studio-border text-studio-textMuted px-1.5 py-0.5 rounded flex items-center gap-1"
            >
              .{c}
            </span>
          ))}
        </div>

        {/* Interactive Pseudo States & Pseudo Elements (PRD 66 & 67 节) */}
        <div className="flex flex-col gap-1 mt-1.5 pt-1.5 border-t border-studio-borderSubtle">
          <div className="flex items-center justify-between text-3xs font-mono">
            <span className="text-studio-textDim font-medium">交互状态 / 伪元素:</span>
            <span className="text-studio-accent font-semibold">{activePseudoState === 'default' ? 'Base' : activePseudoState}</span>
          </div>
          <div className="grid grid-cols-6 gap-1 bg-studio-surface border border-studio-border rounded-md p-1 text-3xs font-mono">
            {(['default', ':hover', ':active', ':focus', '::before', '::after'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setActivePseudoState(st)}
                className={`py-1 rounded text-center transition-colors font-medium ${
                  activePseudoState === st
                    ? 'bg-studio-accent text-white shadow-sm'
                    : 'text-studio-textMuted hover:text-studio-text hover:bg-studio-hover'
                }`}
                title={st === 'default' ? '默认基础样式' : `切换 ${st} 伪类/伪元素样式`}
              >
                {st === 'default' ? 'Base' : st.replace(/^:+/, '')}
              </button>
            ))}
          </div>
        </div>

        {/* Pseudo-Element Content Inspector (PRD 67 节) */}
        {(activePseudoState === '::before' || activePseudoState === '::after') && (
          <div className="mt-2 p-2 bg-studio-panel/80 border border-studio-accent/40 rounded flex flex-col gap-1.5 animate-fadeIn">
            <div className="flex items-center justify-between text-3xs text-studio-accent font-semibold">
              <span className="font-mono">{activePseudoState} 属性配置</span>
              <span className="text-4xs text-studio-textDim font-normal">需配置 content 才能在视口生效</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-3xs text-studio-textDim font-mono w-14">content:</span>
              <input
                type="text"
                value={selectedNodeComputedStyles['content'] || '""'}
                onChange={(e) => updateSelectedNodeStyle('content', e.target.value)}
                placeholder='"" 或 "★" 或 attr(data-text)'
                className="flex-1 bg-studio-bg border border-studio-border rounded px-2 py-1 text-2xs text-studio-text font-mono focus:outline-none focus:border-studio-accent"
              />
            </div>
          </div>
        )}
      </div>

      {/* 文本内容实时编辑 (Text Content) */}
      {node && (node.textContent !== undefined || (node.childrenIds && node.childrenIds.length === 0) || ['h1','h2','h3','h4','h5','h6','p','span','a','button','label','li','b','strong','i','em','small'].includes(node.tag)) && (
        <div className="p-3 border-b border-studio-borderSubtle flex flex-col gap-1.5 bg-studio-surface/30">
          <div className="flex items-center justify-between text-2xs font-semibold text-studio-textDim uppercase tracking-wider">
            <div className="flex items-center gap-1.5">
              <Type className="w-3 h-3 text-studio-accent" />
              <span>文本内容 (Text Content)</span>
            </div>
            <span className="text-4xs text-emerald-500 font-mono">实时同步</span>
          </div>
          <textarea
            value={node.textContent || ''}
            rows={2}
            onChange={(e) => updateSelectedNodeText(e.target.value)}
            className="w-full bg-studio-panel border border-studio-border hover:border-studio-hover focus:border-studio-accent rounded p-2 text-xs font-sans text-studio-text resize-y focus:outline-none transition-colors"
            placeholder="编辑此元素的文本内容，画布将实时呈现..."
          />
        </div>
      )}

      {/* Image Specific Inspector (PRD 37 节) */}
      <ImageInspector />

      {/* SVG Specific Inspector (PRD 38 节) */}
      <SvgInspector />

      {/* 2. Size & Position */}
      <div className="border-b border-studio-borderSubtle">
        <button
          onClick={() => toggleSection('size')}
          className="w-full px-3 py-2 flex items-center justify-between text-2xs font-semibold text-studio-textDim hover:text-studio-text uppercase tracking-wider"
        >
          <div className="flex items-center gap-1.5">
            <Maximize2 className="w-3 h-3" />
            <span>尺寸 (Size & Position)</span>
          </div>
          {expandedSections.size ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>

        {expandedSections.size && (
          <div className="p-3 pt-0 grid grid-cols-2 gap-2">
            <UnitInput
              label="W"
              value={cs['width'] || 'auto'}
              onChange={(v) => setStyle('width', v)}
            />
            <UnitInput
              label="H"
              value={cs['height'] || 'auto'}
              onChange={(v) => setStyle('height', v)}
            />
            <UnitInput
              label="Min"
              placeholder="none"
              value={cs['min-width'] || 'none'}
              onChange={(v) => setStyle('min-width', v)}
            />
            <UnitInput
              label="Max"
              placeholder="none"
              value={cs['max-width'] || 'none'}
              onChange={(v) => setStyle('max-width', v)}
            />
          </div>
        )}
      </div>

      {/* 3. Layout: Display & Flexbox/Grid */}
      <div className="border-b border-studio-borderSubtle">
        <button
          onClick={() => toggleSection('layout')}
          className="w-full px-3 py-2 flex items-center justify-between text-2xs font-semibold text-studio-textDim hover:text-studio-text uppercase tracking-wider"
        >
          <div className="flex items-center gap-1.5">
            <Layout className="w-3 h-3" />
            <span>布局 (Display & Flow)</span>
          </div>
          {expandedSections.layout ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>

        {expandedSections.layout && (
          <div className="p-3 pt-0 flex flex-col gap-2">
            {/* Display Segmented Control */}
            <div className="flex items-center bg-studio-surface border border-studio-border rounded-md p-0.5 text-xs">
              {(['block', 'flex', 'grid', 'inline-block', 'none'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setStyle('display', d)}
                  className={`flex-1 py-1 rounded capitalize font-mono text-2xs transition-colors ${
                    currentDisplay === d
                      ? 'bg-studio-panel text-studio-text font-semibold shadow-sm border border-studio-border'
                      : 'text-studio-textMuted hover:text-studio-text'
                  }`}
                >
                  {d === 'inline-block' ? 'Inline' : d.charAt(0).toUpperCase() + d.slice(1)}
                </button>
              ))}
            </div>

            {/* Flexbox & Grid Advanced Controls (PRD 25 & 26 节) */}
            <LayoutAdvancedInspector />
          </div>
        )}
      </div>

      {/* Transform: 自由变换 (PRD 34 节) */}
      <TransformInspector />

      {/* 4. Spacing: Box Model */}
      <div className="border-b border-studio-borderSubtle">
        <button
          onClick={() => toggleSection('spacing')}
          className="w-full px-3 py-2 flex items-center justify-between text-2xs font-semibold text-studio-textDim hover:text-studio-text uppercase tracking-wider"
        >
          <div className="flex items-center gap-1.5">
            <Square className="w-3 h-3" />
            <span>间距与盒模型 (Box Model)</span>
          </div>
          {expandedSections.spacing ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>

        {expandedSections.spacing && (
          <div className="p-3 pt-0 flex flex-col gap-2">
            {/* Nested Box Model UI */}
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5 text-center relative select-none">
              <span className="absolute top-1 left-2 text-4xs font-mono text-amber-600 dark:text-amber-400 uppercase font-bold tracking-wider">
                MARGIN
              </span>

              {/* Top Margin Input */}
              <BoxModelInput
                value={bm ? Math.round(bm.marginTop) : 0}
                colorClass="text-amber-600 dark:text-amber-300"
                onCommit={(v) => setStyle('margin-top', v)}
              />

              <div className="flex items-center justify-between my-1">
                {/* Left Margin Input */}
                <BoxModelInput
                  value={bm ? Math.round(bm.marginLeft) : 0}
                  colorClass="text-amber-600 dark:text-amber-300"
                  onCommit={(v) => setStyle('margin-left', v)}
                  className="w-9"
                />

                {/* Inner Padding Box (Green) */}
                <div className="flex-1 mx-2 bg-emerald-500/10 border border-emerald-500/30 rounded-md p-2 text-center relative">
                  <span className="absolute top-1 left-2 text-4xs font-mono text-emerald-600 dark:text-emerald-400 uppercase font-bold tracking-wider">
                    PADDING
                  </span>

                  {/* Top Padding */}
                  <BoxModelInput
                    value={bm ? Math.round(bm.paddingTop) : 0}
                    colorClass="text-emerald-600 dark:text-emerald-300"
                    onCommit={(v) => setStyle('padding-top', v)}
                  />

                  <div className="flex items-center justify-between my-1">
                    {/* Left Padding */}
                    <BoxModelInput
                      value={bm ? Math.round(bm.paddingLeft) : 0}
                      colorClass="text-emerald-600 dark:text-emerald-300"
                      onCommit={(v) => setStyle('padding-left', v)}
                      className="w-9"
                    />

                    {/* Content Box (Blue) */}
                    <div className="bg-sky-500/15 border border-sky-500/30 rounded px-2.5 py-1 font-mono text-3xs text-sky-700 dark:text-sky-300 font-semibold truncate max-w-[100px]">
                      {bm ? `${Math.round(bm.width)} × ${Math.round(bm.height)}` : 'auto'}
                    </div>

                    {/* Right Padding */}
                    <BoxModelInput
                      value={bm ? Math.round(bm.paddingRight) : 0}
                      colorClass="text-emerald-600 dark:text-emerald-300"
                      onCommit={(v) => setStyle('padding-right', v)}
                      className="w-9"
                    />
                  </div>

                  {/* Bottom Padding */}
                  <BoxModelInput
                    value={bm ? Math.round(bm.paddingBottom) : 0}
                    colorClass="text-emerald-600 dark:text-emerald-300"
                    onCommit={(v) => setStyle('padding-bottom', v)}
                  />
                </div>

                {/* Right Margin Input */}
                <BoxModelInput
                  value={bm ? Math.round(bm.marginRight) : 0}
                  colorClass="text-amber-600 dark:text-amber-300"
                  onCommit={(v) => setStyle('margin-right', v)}
                  className="w-9"
                />
              </div>

              {/* Bottom Margin Input */}
              <BoxModelInput
                value={bm ? Math.round(bm.marginBottom) : 0}
                colorClass="text-amber-600 dark:text-amber-300"
                onCommit={(v) => setStyle('margin-bottom', v)}
              />
            </div>
          </div>
        )}
      </div>

      {/* 5. Typography */}
      <div className="border-b border-studio-borderSubtle">
        <button
          onClick={() => toggleSection('typography')}
          className="w-full px-3 py-2 flex items-center justify-between text-2xs font-semibold text-studio-textDim hover:text-studio-text uppercase tracking-wider"
        >
          <div className="flex items-center gap-1.5">
            <Type className="w-3 h-3" />
            <span>文字排版 (Typography)</span>
          </div>
          {expandedSections.typography ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>

        {expandedSections.typography && (
          <div className="p-3 pt-0 flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              <UnitInput
                label="Size"
                value={cs['font-size'] || '16px'}
                onChange={(v) => setStyle('font-size', v)}
              />
              <UnitInput
                label="Line H"
                value={cs['line-height'] || '1.5'}
                onChange={(v) => setStyle('line-height', v)}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={cs['font-weight'] || '400'}
                onChange={(e) => setStyle('font-weight', e.target.value)}
                className="bg-studio-surface border border-studio-border rounded h-7 px-2 font-mono text-2xs text-studio-text focus:outline-none"
              >
                <option value="400">Regular (400)</option>
                <option value="500">Medium (500)</option>
                <option value="600">Semibold (600)</option>
                <option value="700">Bold (700)</option>
                <option value="800">Extrabold (800)</option>
              </select>

              <ColorInput
                label="Color"
                value={cs['color'] || '#ffffff'}
                onChange={(v) => setStyle('color', v)}
              />
            </div>

            {/* Text Alignment */}
            <div className="flex items-center bg-studio-surface border border-studio-border rounded p-0.5">
              {(['left', 'center', 'right', 'justify'] as const).map((align) => (
                <button
                  key={align}
                  onClick={() => setStyle('text-align', align)}
                  className={`flex-1 py-1 flex items-center justify-center rounded transition-colors ${
                    cs['text-align'] === align
                      ? 'bg-studio-panel text-studio-text shadow-sm'
                      : 'text-studio-textMuted hover:text-studio-text'
                  }`}
                >
                  {align === 'left' && <AlignLeft className="w-3 h-3" />}
                  {align === 'center' && <AlignCenter className="w-3 h-3" />}
                  {align === 'right' && <AlignRight className="w-3 h-3" />}
                  {align === 'justify' && <AlignJustify className="w-3 h-3" />}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 6. Appearance & Background */}
      <div className="border-b border-studio-borderSubtle">
        <button
          onClick={() => toggleSection('appearance')}
          className="w-full px-3 py-2 flex items-center justify-between text-2xs font-semibold text-studio-textDim hover:text-studio-text uppercase tracking-wider"
        >
          <div className="flex items-center gap-1.5">
            <Palette className="w-3 h-3" />
            <span>外观与背景 (Appearance)</span>
          </div>
          {expandedSections.appearance ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>

        {expandedSections.appearance && (
          <div className="p-3 pt-0 flex flex-col gap-2">
            <ColorInput
              label="BG Color"
              value={cs['background-color'] || 'transparent'}
              onChange={(v) => setStyle('background-color', v)}
            />

            {/* Linear Gradient Quick Presets */}
            <div className="flex flex-col gap-1">
              <span className="text-3xs font-mono text-studio-textDim uppercase">渐变预设</span>
              <div className="grid grid-cols-3 gap-1 text-3xs font-mono">
                <button
                  onClick={() => setStyle('background', 'linear-gradient(135deg, #1b1d22 0%, #090a0c 100%)')}
                  className="py-1 px-1 bg-studio-surface border border-studio-border rounded text-studio-textMuted hover:text-studio-text truncate text-center"
                >
                  Dark Slate
                </button>
                <button
                  onClick={() => setStyle('background', 'linear-gradient(135deg, #3e63dd 0%, #171f40 100%)')}
                  className="py-1 px-1 bg-studio-surface border border-studio-border rounded text-studio-textMuted hover:text-studio-text truncate text-center"
                >
                  Blue Glow
                </button>
                <button
                  onClick={() => setStyle('background', 'linear-gradient(135deg, #7c3aed 0%, #2e1065 100%)')}
                  className="py-1 px-1 bg-studio-surface border border-studio-border rounded text-studio-textMuted hover:text-studio-text truncate text-center"
                >
                  Purple Fade
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <UnitInput
                label="Radius"
                value={cs['border-radius'] || '0px'}
                onChange={(v) => setStyle('border-radius', v)}
              />
              <UnitInput
                label="Opacity"
                value={cs['opacity'] || '1'}
                units={['', '%']}
                onChange={(v) => setStyle('opacity', v)}
              />
            </div>
          </div>
        )}
      </div>

      {/* 7. Effects & Shadow (PRD 33 节) */}
      <div className="border-b border-studio-borderSubtle">
        <button
          onClick={() => toggleSection('effects')}
          className="w-full px-3 py-2 flex items-center justify-between text-2xs font-semibold text-studio-textDim hover:text-studio-text uppercase tracking-wider"
        >
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-studio-accent" />
            <span>特效与阴影 (Effects & Shadow)</span>
          </div>
          {expandedSections.effects ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>

        {expandedSections.effects && (
          <div className="p-3 pt-0 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-3xs font-mono text-studio-textDim uppercase">Box Shadow 预设</span>
              <button
                onClick={() => setStyle('box-shadow', 'none')}
                className="text-3xs font-mono text-studio-textDim hover:text-rose-400"
              >
                清除
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1 text-3xs font-mono">
              <button
                onClick={() => setStyle('box-shadow', '0 4px 12px rgba(0, 0, 0, 0.2)')}
                className="py-1 px-1 bg-studio-surface border border-studio-border rounded text-studio-textMuted hover:text-studio-text text-center truncate"
              >
                Subtle
              </button>
              <button
                onClick={() => setStyle('box-shadow', '0 8px 24px rgba(0, 0, 0, 0.4)')}
                className="py-1 px-1 bg-studio-surface border border-studio-border rounded text-studio-textMuted hover:text-studio-text text-center truncate"
              >
                Medium
              </button>
              <button
                onClick={() => setStyle('box-shadow', '0 0 20px rgba(62, 99, 221, 0.35)')}
                className="py-1 px-1 bg-studio-surface border border-studio-border rounded text-studio-textMuted hover:text-studio-text text-center truncate"
              >
                Accent Glow
              </button>
            </div>
            <UnitInput
              label="Shadow"
              value={cs['box-shadow'] || 'none'}
              units={['none']}
              onChange={(v) => setStyle('box-shadow', v)}
            />
          </div>
        )}
      </div>

      {/* 8. Transitions & Animations (PRD 109 节) */}
      <TransitionsInspector />

      {/* 9. HTML Attributes (PRD 22 & 40 节) */}
      <AttributesInspector />

      {/* 10. Style Source Trace (PRD 核心特色：样式来源追溯) */}
      <div className="border-b border-studio-borderSubtle">
        <button
          onClick={() => toggleSection('source')}
          className="w-full px-3 py-2 flex items-center justify-between text-2xs font-semibold text-studio-textDim hover:text-studio-text uppercase tracking-wider"
        >
          <div className="flex items-center gap-1.5">
            <Info className="w-3 h-3 text-studio-accent" />
            <span>样式来源追溯 (CSS Source Trace)</span>
          </div>
          {expandedSections.source ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>

        {expandedSections.source && (
          <div className="p-3 pt-0 flex flex-col gap-1.5 text-2xs">
            {['font-size', 'color', 'background-color', 'padding-top'].map((prop) => {
              const trace = getStyleTrace(prop);
              if (!trace) return null;

              return (
                <div
                  key={prop}
                  className="flex flex-col bg-studio-surface border border-studio-borderSubtle rounded p-1.5 gap-0.5"
                >
                  <div className="flex items-center justify-between font-mono text-3xs">
                    <span className="text-studio-textDim font-medium">{prop}</span>
                    <span className="text-studio-text font-bold truncate max-w-[120px]">{trace.value}</span>
                  </div>
                  <div className="flex items-center justify-between text-3xs text-studio-textMuted font-mono">
                    <span className="text-studio-accent truncate max-w-[120px]">{trace.selector}</span>
                    <span className="text-studio-textDim truncate">{trace.sourceFile}{trace.line ? `:${trace.line}` : ''}</span>
                  </div>
                  {trace.mediaQuery && (
                    <div className="flex items-center justify-between text-4xs font-mono text-amber-400/90 pt-0.5 border-t border-white/5">
                      <span className="truncate">@media ({trace.mediaQuery})</span>
                      <button
                        onClick={() => resetPropertyOverride(prop)}
                        className="text-amber-300 hover:text-white underline ml-1 cursor-pointer font-medium"
                        title="重置覆盖，恢复继承 Base 样式 (PRD 42 节)"
                      >
                        重置继承
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 排版成因深度透视模态窗 (PRD 114 节) */}
      <LayoutExplainerModal
        isOpen={isExplainerOpen}
        onClose={() => setIsExplainerOpen(false)}
      />
    </aside>
  );
};
