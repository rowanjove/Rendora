import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { HelpCircle, X, Layers, FileCode, CheckCircle2, ArrowRight, Sparkles, Box } from 'lucide-react';

interface LayoutExplainerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LayoutExplainerModal: React.FC<LayoutExplainerModalProps> = ({ isOpen, onClose }) => {
  const { selectedNodeId, nodes, parsedCssRules, selectedNodeComputedStyles } = useEditorStore();

  if (!isOpen || !selectedNodeId) return null;

  const node = nodes.get(selectedNodeId);
  if (!node) return null;

  const parentNode = node.parentId ? nodes.get(node.parentId) : null;
  const cs = selectedNodeComputedStyles;

  // 1. 寻找直接命中该元素的最高优先级 CSS 规则
  const matchedRules = parsedCssRules.filter((r) => {
    const sel = r.selector.trim();
    if (sel.startsWith('.')) {
      return node.classes.includes(sel.slice(1));
    }
    if (sel.startsWith('#')) {
      return node.attributes['id'] === sel.slice(1);
    }
    if (sel.toLowerCase() === node.tag.toLowerCase()) {
      return true;
    }
    return false;
  });

  // 分析尺寸成因
  const widthVal = cs['width'] || 'auto';
  const heightVal = cs['height'] || 'auto';
  const widthRule = matchedRules.find((r) => r.declarations['width']);
  const heightRule = matchedRules.find((r) => r.declarations['height']);

  // 分析父级容器对该元素位置的影响
  const parentDisplay = parentNode?.computedStyles?.['display'] || 'block';
  const parentDirection = parentNode?.computedStyles?.['flex-direction'] || 'row';
  const isParentFlex = parentDisplay.includes('flex');
  const isParentGrid = parentDisplay.includes('grid');

  // 分析色彩来源
  const colorRule = matchedRules.find((r) => r.declarations['color']);
  const bgRule = matchedRules.find((r) => r.declarations['background'] || r.declarations['background-color']);

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-studio-panel border border-studio-border rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部标题栏 */}
        <div className="p-3.5 border-b border-studio-borderSubtle bg-studio-surface flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-studio-accent/20 text-studio-accent flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold text-studio-text">排版成因透视 (Why is this here?)</h2>
                <span className="text-3xs px-1.5 py-0.2 rounded bg-studio-accent/20 text-studio-accent font-mono font-semibold">
                  &lt;{node.tag}&gt;
                </span>
                {node.classes.length > 0 && (
                  <span className="text-3xs text-studio-textDim font-mono">
                    .{node.classes.join('.')}
                  </span>
                )}
              </div>
              <p className="text-4xs text-studio-textDim mt-0.5">
                严谨依据 DOM 父子层级与 CSS 规则树，透明还原该元素的尺寸、位置与样式成因 (PRD 114 节)。
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-studio-textDim hover:text-studio-text hover:bg-studio-hover transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 成因诊断报告内容 */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-2xs">
          {/* 1. 尺寸成因 */}
          <div className="border border-studio-borderSubtle rounded-lg p-3 bg-studio-surface/40">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-studio-text flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-amber-400" />
                <span>尺寸决定成因 (Size Genesis)</span>
              </span>
              <span className="font-mono text-3xs text-studio-textDim">
                计算值: {Math.round(parseFloat(widthVal) || 0)} × {Math.round(parseFloat(heightVal) || 0)} px
              </span>
            </div>

            <div className="space-y-1.5 text-studio-textMuted font-mono text-3xs">
              <div className="flex items-start gap-2 bg-studio-panel p-2 rounded border border-studio-borderSubtle">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-studio-text font-sans">
                    宽度 ({widthVal}):{' '}
                    {widthRule ? (
                      <>
                        明确声明于{' '}
                        <span className="text-studio-accent font-mono font-semibold">{widthRule.selector}</span> (
                        <span className="text-studio-textDim">{widthRule.sourceFile}</span>)
                      </>
                    ) : isParentFlex ? (
                      '未显式声明，受父级 Flexbox 容器的主轴分配与内容撑开'
                    ) : (
                      '块级元素默认 100% 撑满父容器'
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 bg-studio-panel p-2 rounded border border-studio-borderSubtle">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-studio-text font-sans">
                    高度 ({heightVal}):{' '}
                    {heightRule ? (
                      <>
                        明确声明于{' '}
                        <span className="text-studio-accent font-mono font-semibold">{heightRule.selector}</span> (
                        <span className="text-studio-textDim">{heightRule.sourceFile}</span>)
                      </>
                    ) : (
                      '由内部文本与子元素盒模型天然撑开 (Content-driven auto height)'
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 2. 排版流向与父级关系 */}
          <div className="border border-studio-borderSubtle rounded-lg p-3 bg-studio-surface/40">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-studio-text flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                <span>位置与父容器约束 (Position & Parent Context)</span>
              </span>
              <span className="font-mono text-3xs text-studio-textDim">
                父节点: &lt;{parentNode?.tag || 'body'}&gt;
              </span>
            </div>

            <div className="bg-studio-panel p-2.5 rounded border border-studio-borderSubtle space-y-1.5">
              {isParentFlex ? (
                <p className="text-studio-text">
                  父级容器被定义为 <span className="text-studio-accent font-mono font-bold">display: flex</span>，方向为{' '}
                  <span className="text-studio-text font-mono font-bold">{parentDirection}</span>。当前元素作为 Flex Item
                  横向流式排列，受父级的 <span className="font-mono text-studio-text">gap</span> 与对齐规则影响。
                </p>
              ) : isParentGrid ? (
                <p className="text-studio-text">
                  父级容器被定义为 <span className="text-studio-accent font-mono font-bold">display: grid</span>。当前元素占据网格的单一单元格或轨道。
                </p>
              ) : (
                <p className="text-studio-text">
                  当前处于标准文档流 (Normal Document Flow)。受上文兄弟节点的 Margin 与内联排版规则流式堆叠。
                </p>
              )}
            </div>
          </div>

          {/* 3. 色彩与外观追溯 */}
          <div className="border border-studio-borderSubtle rounded-lg p-3 bg-studio-surface/40">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-studio-text flex items-center gap-1.5">
                <FileCode className="w-3.5 h-3.5 text-violet-400" />
                <span>色彩与字体样式追溯 (Style Source Trace)</span>
              </span>
            </div>

            <div className="space-y-1 text-3xs font-mono">
              <div className="flex items-center justify-between p-1.5 rounded bg-studio-panel">
                <span className="text-studio-textDim">文字颜色 (color):</span>
                <span className="text-studio-text font-medium">
                  {cs['color']} {colorRule ? `(来自 ${colorRule.selector})` : '(继承自父级)'}
                </span>
              </div>
              <div className="flex items-center justify-between p-1.5 rounded bg-studio-panel">
                <span className="text-studio-textDim">背景样式 (background):</span>
                <span className="text-studio-text font-medium">
                  {cs['background-color']} {bgRule ? `(来自 ${bgRule.selector})` : '(默认透明)'}
                </span>
              </div>
              <div className="flex items-center justify-between p-1.5 rounded bg-studio-panel">
                <span className="text-studio-textDim">字体系列 (font-family):</span>
                <span className="text-studio-text font-medium truncate max-w-[280px]">
                  {cs['font-family']}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 底部关闭 */}
        <div className="p-3 border-t border-studio-borderSubtle bg-studio-surface/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-studio-surface border border-studio-borderSubtle hover:border-studio-border text-studio-text text-2xs font-medium hover:bg-studio-hover transition-colors"
          >
            关闭透视报告
          </button>
        </div>
      </div>
    </div>
  );
};
