import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import {
  X,
  BookOpen,
  Command,
} from 'lucide-react';

interface AboutModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
}) => {
  const { isAboutModalOpen, setAboutModalOpen } = useEditorStore();
  const isOpen = propIsOpen !== undefined ? propIsOpen : isAboutModalOpen;
  const onClose = propOnClose !== undefined ? propOnClose : () => setAboutModalOpen(false);

  const [activeTab, setActiveTab] = useState<'about' | 'shortcuts'>('about');

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 select-none animate-fadeIn font-sans"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#141517] bg-studio-panel border border-studio-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-studio-text relative z-50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部标题栏 */}
        <div className="px-6 py-4 border-b border-studio-border flex items-center justify-between bg-slate-50 dark:bg-[#18191d] bg-studio-surface shrink-0">
          <div className="flex items-center gap-3">
            <img src="/favicon.png" className="w-8 h-8 rounded-lg shadow-sm" alt="Rendora" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-studio-text tracking-wide">
                  Rendora
                </h2>
                <span className="text-4xs px-2 py-0.5 rounded-full bg-studio-accent/15 text-studio-accent font-semibold font-mono">
                  v1.0.1
                </span>
              </div>
              <p className="text-xs text-studio-textDim">
                面向源码的本地优先可视化前端编辑器 · 产品信息与快捷键
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-studio-textDim hover:text-studio-text hover:bg-studio-hover rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 选项卡切换 */}
        <div className="flex border-b border-studio-border bg-white dark:bg-[#141517] bg-studio-panel px-6 gap-6 text-xs font-medium shrink-0">
          <button
            onClick={() => setActiveTab('about')}
            className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'about'
                ? 'border-studio-accent text-studio-accent font-semibold'
                : 'border-transparent text-studio-textMuted hover:text-studio-text'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            架构与版本信息
          </button>
          <button
            onClick={() => setActiveTab('shortcuts')}
            className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'shortcuts'
                ? 'border-studio-accent text-studio-accent font-semibold'
                : 'border-transparent text-studio-textMuted hover:text-studio-text'
            }`}
          >
            <Command className="w-3.5 h-3.5" />
            高效快捷键速查
          </button>
        </div>

        {/* 内容主体 */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm flex-1 bg-white dark:bg-[#141517] bg-studio-panel text-studio-text">
          {activeTab === 'about' && (
            <div className="space-y-4 text-xs text-studio-text leading-relaxed">
              <div className="p-4 bg-slate-50 dark:bg-[#1a1b1f] border border-studio-border rounded-xl space-y-2">
                <div className="text-studio-text font-bold text-sm">Rendora v1.0.1</div>
                <div className="text-studio-textMuted">
                  面向专业开发者的工业级桌面端前端可视化 IDE，完全免费开源（MIT License）。
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-studio-text">核心架构内核：</div>
                <ul className="list-disc pl-5 space-y-1.5 text-studio-textMuted">
                  <li><strong className="text-studio-text font-medium">沙箱双轨渲染引擎：</strong>采用 CSS/Text 热补丁通道，微调样式与文本彻底告别白屏重载。</li>
                  <li><strong className="text-studio-text font-medium">纯净脱敏导出：</strong>自动剔除内部 <code className="text-studio-accent bg-studio-accent/10 px-1 py-0.2 rounded font-mono">data-vfs-id</code> 节点与仿真脚本，写回磁盘保持原始代码整洁。</li>
                  <li><strong className="text-studio-text font-medium">双向原子命令模式：</strong>全操作均具备 Undo/Redo 能力，状态变更绝对安全。</li>
                  <li><strong className="text-studio-text font-medium">全离线 Monaco 内核：</strong>去除外部 CDN 依赖，在局域网与无网环境下均可稳定编码。</li>
                  <li><strong className="text-studio-text font-medium">系统级外部文件监听：</strong>底层集成 Rust Notify 事件系统，外部变动冲突实时提示并自动防护回环。</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'shortcuts' && (
            <div className="space-y-3">
              <div className="text-xs text-studio-textMuted">
                支持全键盘高效盲操，各快捷键已与主工作区无缝集成：
              </div>
              <div className="grid grid-cols-1 gap-2 text-xs">
                {[
                  { key: 'Ctrl + S', desc: '保存工程到物理磁盘 (自动脱敏)' },
                  { key: 'Ctrl + K', desc: '全局命令面板 (快速搜命令/页面)' },
                  { key: 'Ctrl + F', desc: '画布 DOM 元素高速实时搜索' },
                  { key: 'Ctrl + Z / Y', desc: '撤销 / 重做 (命令模式历史栈)' },
                  { key: 'Ctrl + D', desc: '快捷复制当前选中节点' },
                  { key: 'Del / Backspace', desc: '删除图层 (带二次确认与撤销)' },
                  { key: 'P', desc: '一键切换设计与可交互预览模式' },
                  { key: 'Esc', desc: '选中当前图层的上一级父容器' },
                  { key: 'Enter', desc: '深入选中第一个子节点图层' },
                  { key: '拖拽 Scrubber', desc: '实时热补丁 (释放后原子记历史)' },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="px-3.5 py-2.5 bg-slate-50 dark:bg-[#1a1b1f] border border-studio-border rounded-lg flex items-center justify-between gap-4 hover:border-studio-accent/40 transition-colors"
                  >
                    <span className="text-studio-text whitespace-nowrap">{item.desc}</span>
                    <kbd className="px-2.5 py-1 bg-slate-100 dark:bg-[#25272e] border border-studio-border text-studio-accent rounded-md font-mono text-3xs font-semibold whitespace-nowrap shrink-0">
                      {item.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 底部关闭 */}
        <div className="px-6 py-3 border-t border-studio-border bg-slate-50 dark:bg-[#18191d] bg-studio-surface flex items-center justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-1.5 bg-studio-accent hover:bg-studio-accentHover text-white text-xs font-medium rounded-lg transition-colors shadow-sm cursor-pointer"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
