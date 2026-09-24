import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { ResponsiveAutoFixer, ResponsiveFixItem } from '../../core/responsive/ResponsiveAutoFixer';
import {
  Sparkles,
  Smartphone,
  Wand2,
  CheckCircle2,
  AlertTriangle,
  X,
  ArrowRight,
  Send,
  Layers,
  Palette,
  Check,
  Sliders,
} from 'lucide-react';

interface AiVisualAgentModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const AiVisualAgentModal: React.FC<AiVisualAgentModalProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
}) => {
  const {
    nodes,
    parsedCssRules,
    selectedNodeId,
    vfs,
    history,
    updateSelectedNodeStyle,
    activePage,
    isAiModalOpen,
    setAiModalOpen,
  } = useEditorStore();

  const isOpen = propIsOpen !== undefined ? propIsOpen : isAiModalOpen;
  const onClose = propOnClose !== undefined ? propOnClose : () => setAiModalOpen(false);

  const [activeTab, setActiveTab] = useState<'responsive' | 'styleAgent'>('responsive');
  const [detectedIssues, setDetectedIssues] = useState<ResponsiveFixItem[]>([]);
  const [hasScanned, setHasScanned] = useState(false);
  const [promptText, setPromptText] = useState('');
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedNode = selectedNodeId ? nodes.get(selectedNodeId) : null;
  const cssFiles = vfs.getCssFiles();
  const targetCssFile = cssFiles[0]?.path || 'css/style.css';

  // 1. 扫描移动端响应式隐患
  const handleScanResponsive = () => {
    const issues = ResponsiveAutoFixer.inspectAndDetectIssues(nodes, parsedCssRules);
    setDetectedIssues(issues);
    setHasScanned(true);
  };

  // 2. 一键应用移动端自适应修复
  const handleApplyResponsiveFixes = async () => {
    const file = vfs.getFile(targetCssFile);
    if (!file) return;

    const prevCss = file.content;
    const nextCss = ResponsiveAutoFixer.generatePatchedCss(prevCss, detectedIssues, 'max-width: 768px');

    await history.pushAndExecute({
      id: `responsive_audit_fix_${Date.now()}`,
      name: `Apply Mobile Responsive Fixes (${detectedIssues.length} issues)`,
      timestamp: Date.now(),
      execute: () => {
        vfs.updateContent(targetCssFile, nextCss);
        const iframe = document.querySelector('iframe') as HTMLIFrameElement;
        if (iframe?.contentWindow) {
          iframe.contentWindow.postMessage({ type: 'HOT_PATCH_CSS', css: nextCss }, '*');
          iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
        }
      },
      undo: () => {
        vfs.updateContent(targetCssFile, prevCss);
        const iframe = document.querySelector('iframe') as HTMLIFrameElement;
        if (iframe?.contentWindow) {
          iframe.contentWindow.postMessage({ type: 'HOT_PATCH_CSS', css: prevCss }, '*');
          iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
        }
      },
      redo: () => {
        vfs.updateContent(targetCssFile, nextCss);
        const iframe = document.querySelector('iframe') as HTMLIFrameElement;
        if (iframe?.contentWindow) {
          iframe.contentWindow.postMessage({ type: 'HOT_PATCH_CSS', css: nextCss }, '*');
          iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
        }
      },
    });

    setAppliedNotice(`已自动将 ${detectedIssues.length} 项自适应规则写入 @media (max-width: 768px)！`);
    setTimeout(() => {
      setAppliedNotice(null);
      onClose();
    }, 1800);
  };

  // 3. 经典工业级设计系统预设
  const STYLE_PRESETS = [
    {
      name: '暗黑玻璃拟态 (Glassmorphism)',
      desc: '半透明背景 + 12px 模糊景深 + 细腻内微边框',
      decls: {
        'background-color': 'rgba(255, 255, 255, 0.04)',
        'backdrop-filter': 'blur(12px)',
        'border': '1px solid rgba(255, 255, 255, 0.1)',
        'border-radius': '12px',
        'box-shadow': '0 8px 32px rgba(0, 0, 0, 0.35)',
      },
    },
    {
      name: '科技冷灰微质感 (Clean Slate)',
      desc: '沉稳深蓝灰底色 + 浅微边框 + 高清对比度',
      decls: {
        'background-color': '#0f172a',
        'color': '#f8fafc',
        'border': '1px solid #334155',
        'border-radius': '8px',
        'box-shadow': '0 1px 3px rgba(0, 0, 0, 0.2)',
      },
    },
    {
      name: '极简柔和阴影 (Soft Shadow Card)',
      desc: '柔和双层大扩散阴影，悬浮感出众',
      decls: {
        'background-color': '#18181b',
        'border': '1px solid #27272a',
        'border-radius': '16px',
        'box-shadow': '0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.3)',
      },
    },
    {
      name: '新野兽派极客风 (Neo-Brutalism)',
      desc: '2px 实心边框 + 4px 硬实阴影 + 粗体',
      decls: {
        'background-color': '#fef08a',
        'color': '#000000',
        'border': '2px solid #000000',
        'box-shadow': '4px 4px 0px #000000',
        'border-radius': '4px',
        'font-weight': '700',
      },
    },
  ];

  const handleApplyPreset = async (preset: typeof STYLE_PRESETS[0]) => {
    if (!selectedNodeId) return;
    for (const [k, v] of Object.entries(preset.decls)) {
      await updateSelectedNodeStyle(k, v);
    }
    setAppliedNotice(`已成功应用 "${preset.name}" 样式风格！`);
    setTimeout(() => setAppliedNotice(null), 2000);
  };

  const handleCustomPromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText.trim() || !selectedNodeId) return;

    const lower = promptText.toLowerCase();
    const appliedProps: string[] = [];

    // 解析设计意图并如实应用
    if (lower.includes('圆角') || lower.includes('radius')) {
      await updateSelectedNodeStyle('border-radius', '16px');
      appliedProps.push('border-radius: 16px');
    }
    if (lower.includes('阴影') || lower.includes('shadow')) {
      await updateSelectedNodeStyle('box-shadow', '0 10px 25px rgba(0,0,0,0.3)');
      appliedProps.push('box-shadow');
    }
    if (lower.includes('居中') || lower.includes('center')) {
      await updateSelectedNodeStyle('display', 'flex');
      await updateSelectedNodeStyle('justify-content', 'center');
      await updateSelectedNodeStyle('align-items', 'center');
      appliedProps.push('flex center');
    }
    if (lower.includes('透明') || lower.includes('transparent')) {
      await updateSelectedNodeStyle('background-color', 'transparent');
      appliedProps.push('background-color: transparent');
    }
    if (lower.includes('渐变') || lower.includes('gradient')) {
      await updateSelectedNodeStyle('background', 'linear-gradient(135deg, #3b82f6, #8b5cf6)');
      appliedProps.push('linear-gradient');
    }
    if (lower.includes('加粗') || lower.includes('bold')) {
      await updateSelectedNodeStyle('font-weight', '700');
      appliedProps.push('font-weight: 700');
    }
    if (lower.includes('红色') || lower.includes('red')) {
      await updateSelectedNodeStyle('color', '#ef4444');
      appliedProps.push('color: #ef4444');
    }
    if (lower.includes('大字') || lower.includes('加大') || lower.includes('larger')) {
      await updateSelectedNodeStyle('font-size', '24px');
      appliedProps.push('font-size: 24px');
    }
    if (lower.includes('隐藏') || lower.includes('hide')) {
      await updateSelectedNodeStyle('display', 'none');
      appliedProps.push('display: none');
    }

    if (appliedProps.length > 0) {
      setAppliedNotice(`样式指令执行完成，已配置: ${appliedProps.join(', ')}`);
      setPromptText('');
    } else {
      setAppliedNotice(`未识别到匹配样式，支持关键词：圆角、居中、加粗、渐变、阴影、透明、红色、大字、隐藏，或选用下方预设。`);
    }

    setTimeout(() => setAppliedNotice(null), 3000);
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none animate-fadeIn font-sans"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#141517] bg-studio-panel border border-studio-border rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-studio-text relative z-50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部标题与 Tab */}
        <div className="p-3.5 border-b border-studio-border bg-slate-50 dark:bg-[#18191d] bg-studio-surface flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-sky-600 to-indigo-500 text-white flex items-center justify-center shadow-md">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold text-studio-text">响应式诊断与排版预设 (Responsive Audit & Presets)</h2>
                <span className="text-4xs px-1.5 py-0.2 rounded bg-studio-accent/20 text-studio-accent font-mono font-medium">
                  Audit Engine
                </span>
              </div>
              <p className="text-4xs text-studio-textDim mt-0.5">
                自动巡检移动端排版破版隐患并生成自适应规则，提供工业级设计系统样式预设。
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-studio-textDim hover:text-studio-text hover:bg-studio-hover transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 模式切换 Tab */}
        <div className="px-3 pt-2 bg-white dark:bg-[#141517] bg-studio-panel border-b border-studio-border flex gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('responsive')}
            className={`pb-2 px-2 text-2xs font-medium border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'responsive'
                ? 'border-studio-accent text-studio-accent font-semibold'
                : 'border-transparent text-studio-textDim hover:text-studio-text'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>移动端自适应排版巡检 (Responsive Audit)</span>
          </button>
          <button
            onClick={() => setActiveTab('styleAgent')}
            className={`pb-2 px-2 text-2xs font-medium border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'styleAgent'
                ? 'border-studio-accent text-studio-accent font-semibold'
                : 'border-transparent text-studio-textDim hover:text-studio-text'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>设计系统样式预设 (Design Presets)</span>
          </button>
        </div>

        {/* 提示通知条 */}
        {appliedNotice && (
          <div className="p-2 bg-emerald-500/15 border-b border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-3xs font-mono flex items-center gap-1.5 justify-center">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{appliedNotice}</span>
          </div>
        )}

        {/* 内容面板 */}
        <div className="flex-1 overflow-y-auto p-4 bg-white dark:bg-[#141517] bg-studio-panel text-studio-text">
          {activeTab === 'responsive' ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg border border-studio-border bg-slate-50 dark:bg-[#1a1b1f] bg-studio-surface flex items-center justify-between">
                <div>
                  <h3 className="text-2xs font-semibold text-studio-text">全页面移动端 (390px) 溢出与破版巡检</h3>
                  <p className="text-3xs text-studio-textDim mt-0.5">
                    自动检测当前页面所有节点的固定像素超宽、未折行 Flex 挤压容器、大字号与非自适应图片。
                  </p>
                </div>
                <button
                  onClick={handleScanResponsive}
                  className="px-3.5 py-1.5 rounded-md bg-studio-accent text-white text-2xs font-medium hover:bg-studio-accent/90 transition-colors shadow-sm shrink-0 cursor-pointer"
                >
                  开始巡检
                </button>
              </div>

              {hasScanned && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-2xs">
                    <span className="font-semibold text-studio-text">
                      巡检发现 {detectedIssues.length} 处排版适配隐患
                    </span>
                    {detectedIssues.length > 0 && (
                      <button
                        onClick={handleApplyResponsiveFixes}
                        className="px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-2xs transition-colors flex items-center gap-1 shadow-sm cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>一键自动修复并生成 @media 补丁</span>
                      </button>
                    )}
                  </div>

                  {detectedIssues.length === 0 ? (
                    <div className="p-8 border border-dashed border-emerald-500/40 rounded-lg bg-emerald-500/10 text-center flex flex-col items-center gap-2">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">移动端排版极佳！未检测到破版隐患</span>
                      <span className="text-3xs text-studio-textMuted">所有容器均具有良好弹性与适配能力</span>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[260px] overflow-y-auto">
                      {detectedIssues.map((issue, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg border border-studio-border bg-slate-50 dark:bg-[#1a1b1f] flex flex-col gap-1 text-2xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-studio-text flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                              <span>{issue.nodeName} ({issue.suggestedSelector})</span>
                            </span>
                            <span className="font-mono text-4xs uppercase px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 font-medium">
                              {issue.issueType}
                            </span>
                          </div>
                          <p className="text-3xs text-studio-textMuted">{issue.description}</p>
                          <div className="mt-1 pt-1 border-t border-studio-border/60 flex items-center gap-2 text-4xs font-mono text-studio-accent">
                            <span>拟修补声明:</span>
                            {Object.entries(issue.declarations).map(([k, v]) => (
                              <span key={k} className="bg-white dark:bg-[#141517] px-1 py-0.5 rounded border border-studio-border">
                                {k}: {v}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* 设计系统样式预设与快捷配置 */
            <div className="space-y-4">
              {selectedNode ? (
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#1a1b1f] border border-studio-border flex items-center justify-between text-2xs font-mono">
                  <span className="text-studio-text">
                    目标节点: <span className="text-studio-accent font-semibold">&lt;{selectedNode.tag}&gt;</span> {selectedNode.name}
                  </span>
                  <span className="text-4xs text-studio-textDim">所有改动自动计入操作历史</span>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-2xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>提示：在画布中选中任意元素后，可应用样式预设或快捷速记命令。</span>
                </div>
              )}

              {/* 样式速记命令输入框 */}
              <form onSubmit={handleCustomPromptSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  disabled={!selectedNodeId}
                  placeholder={selectedNodeId ? "输入快捷样式指令，如：圆角、居中、加粗、渐变、阴影、红色..." : "请先在画布中选择页面元素"}
                  className="flex-1 bg-slate-50 dark:bg-[#1a1b1f] border border-studio-border rounded-md px-3 py-1.5 text-2xs text-studio-text placeholder-studio-textDim focus:outline-none focus:border-studio-accent font-sans disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!selectedNodeId || !promptText.trim()}
                  className="px-3.5 py-1.5 rounded-md bg-studio-accent text-white text-2xs font-medium hover:bg-studio-accent/90 disabled:opacity-40 transition-colors flex items-center gap-1 shadow-sm shrink-0 cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                  <span>应用</span>
                </button>
              </form>

              {/* 高频工业级风格预设库 */}
              <div className="space-y-2">
                <span className="text-3xs font-semibold text-studio-textDim uppercase tracking-wider">
                  设计系统样式预设 (Design System Presets)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {STYLE_PRESETS.map((preset) => (
                    <div
                      key={preset.name}
                      onClick={() => handleApplyPreset(preset)}
                      className={`p-2.5 rounded-lg border border-studio-border bg-slate-50 dark:bg-[#1a1b1f] hover:border-studio-accent hover:bg-studio-hover cursor-pointer transition-all flex flex-col justify-between gap-1.5 ${
                        !selectedNodeId ? 'opacity-50 pointer-events-none' : ''
                      }`}
                    >
                      <div>
                        <span className="text-2xs font-semibold text-studio-text block">{preset.name}</span>
                        <span className="text-3xs text-studio-textDim mt-0.5 line-clamp-1">{preset.desc}</span>
                      </div>
                      <div className="flex justify-end">
                        <span className="text-4xs text-studio-accent font-mono flex items-center gap-0.5 font-medium">
                          应用风格 <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 底部 */}
        <div className="p-3 border-t border-studio-border bg-slate-50 dark:bg-[#18191d] bg-studio-surface flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-1.5 rounded-lg bg-studio-accent text-white hover:bg-studio-accent/90 text-xs font-medium transition-colors shadow-sm cursor-pointer"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
