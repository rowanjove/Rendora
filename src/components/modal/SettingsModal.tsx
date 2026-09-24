import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { X, Sun, Moon, Maximize2, ShieldCheck, Palette, Laptop } from 'lucide-react';

export const SettingsModal: React.FC = () => {
  const {
    isSettingsModalOpen,
    setSettingsModalOpen,
    theme,
    setTheme,
    isAutoFit,
    setIsAutoFit,
  } = useEditorStore();

  if (!isSettingsModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn select-none p-4 font-sans"
      onClick={() => setSettingsModalOpen(false)}
    >
      <div
        className="w-[520px] max-w-[92vw] bg-white dark:bg-[#141517] bg-studio-panel border border-studio-border rounded-xl shadow-2xl overflow-hidden flex flex-col relative z-50 text-studio-text"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-studio-border flex items-center justify-between bg-slate-50 dark:bg-[#18191d] bg-studio-surface shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-studio-accent/15 border border-studio-accent/30 flex items-center justify-center text-studio-accent">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-studio-text">系统偏好设置</h2>
              <p className="text-2xs text-studio-textDim">个性化定制 Rendora 界面外观与画布适配逻辑</p>
            </div>
          </div>
          <button
            onClick={() => setSettingsModalOpen(false)}
            className="p-1 rounded-lg text-studio-textDim hover:text-studio-text hover:bg-studio-hover transition-colors"
            title="关闭设置 (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-5 overflow-y-auto max-h-[75vh]">
          {/* Section 1: Theme Switch */}
          <div className="flex flex-col gap-2.5">
            <label className="text-xs font-semibold text-studio-text flex items-center justify-between">
              <span>软件外观主题 (Theme)</span>
              <span className="text-3xs px-2 py-0.5 rounded-full bg-studio-surface text-studio-textMuted border border-studio-border">
                不随系统改变
              </span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {/* Light Theme Card */}
              <div
                onClick={() => setTheme('light')}
                className={`p-3.5 rounded-lg border-2 cursor-pointer transition-all flex flex-col gap-2 ${
                  theme === 'light'
                    ? 'border-studio-accent bg-studio-accent/5 shadow-sm'
                    : 'border-studio-border bg-studio-surface hover:border-studio-hover'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sun className={`w-4 h-4 ${theme === 'light' ? 'text-amber-500' : 'text-studio-textDim'}`} />
                    <span className="text-xs font-semibold text-studio-text">明亮模式 (默认)</span>
                  </div>
                  {theme === 'light' && (
                    <span className="w-2 h-2 rounded-full bg-studio-accent animate-pulse" />
                  )}
                </div>
                <p className="text-3xs text-studio-textMuted leading-relaxed">
                  标准现代轻量工作室风格，高对比度中文字阶，清晰锐利无虚化。
                </p>
              </div>

              {/* Dark Theme Card */}
              <div
                onClick={() => setTheme('dark')}
                className={`p-3.5 rounded-lg border-2 cursor-pointer transition-all flex flex-col gap-2 ${
                  theme === 'dark'
                    ? 'border-studio-accent bg-studio-accent/5 shadow-sm'
                    : 'border-studio-border bg-studio-surface hover:border-studio-hover'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Moon className={`w-4 h-4 ${theme === 'dark' ? 'text-indigo-400' : 'text-studio-textDim'}`} />
                    <span className="text-xs font-semibold text-studio-text">暗黑模式</span>
                  </div>
                  {theme === 'dark' && (
                    <span className="w-2 h-2 rounded-full bg-studio-accent animate-pulse" />
                  )}
                </div>
                <p className="text-3xs text-studio-textMuted leading-relaxed">
                  沉浸式深色工程工作台，针对微弱光线环境优化，专业极简。
                </p>
              </div>
            </div>
            <div className="text-3xs text-studio-textDim bg-studio-surface/50 border border-studio-borderSubtle rounded-md p-2 flex items-start gap-1.5 leading-relaxed">
              <ShieldCheck className="w-3.5 h-3.5 text-studio-accent shrink-0 mt-0.5" />
              <span>
                系统已锁定主动配置：无论您的操作系统处于浅色或深色，Rendora 将始终保持您在此处选定的外观，绝不会自动跟随系统漂移。
              </span>
            </div>
          </div>

          {/* Section 2: Viewport Proportion & Canvas Fitting */}
          <div className="flex flex-col gap-2.5 pt-3 border-t border-studio-borderSubtle">
            <label className="text-xs font-semibold text-studio-text">
              画布比例与缩放行为 (Canvas Viewport)
            </label>
            <div
              onClick={() => setIsAutoFit(!isAutoFit)}
              className="flex items-center justify-between p-3 rounded-lg border border-studio-border bg-studio-surface hover:border-studio-hover cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Maximize2 className="w-4 h-4 text-studio-accent" />
                <div>
                  <div className="text-xs font-medium text-studio-text">
                    智能自适应视口比例 (Auto-Fit)
                  </div>
                  <div className="text-3xs text-studio-textMuted">
                    非全屏或小窗口使用时，自动根据可用区域等比缩放设备预览框架，杜绝内容裁切。
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isAutoFit}
                onChange={(e) => setIsAutoFit(e.target.checked)}
                className="w-4 h-4 rounded text-studio-accent focus:ring-0 cursor-pointer"
              />
            </div>
          </div>

          {/* Section 3: App Info */}
          <div className="pt-3 border-t border-studio-borderSubtle flex items-center justify-between text-2xs text-studio-textDim">
            <div className="flex items-center gap-1.5">
              <Laptop className="w-3.5 h-3.5 text-studio-textMuted" />
              <span>Rendora Desktop IDE v1.0.0</span>
            </div>
            <span>免安装 / 安装版双轨运行</span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-studio-border bg-studio-surface/50 flex justify-end">
          <button
            onClick={() => setSettingsModalOpen(false)}
            className="px-4 py-1.5 rounded-lg bg-studio-accent hover:bg-studio-accentHover text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
