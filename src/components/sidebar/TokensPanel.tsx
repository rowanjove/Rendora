import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { Sparkles, ArrowRight, Check, Hash } from 'lucide-react';

export const TokensPanel: React.FC = () => {
  const { detectedTokens, extractToken } = useEditorStore();
  const [editingTokenVal, setEditingTokenVal] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [justExtracted, setJustExtracted] = useState<string | null>(null);

  const handleStartExtract = (val: string, defaultName: string) => {
    setEditingTokenVal(val);
    setCustomName(defaultName);
  };

  const handleConfirmExtract = async (val: string) => {
    if (!customName.trim()) return;
    let finalName = customName.trim();
    if (!finalName.startsWith('--')) {
      finalName = `--${finalName}`;
    }

    await extractToken(val, finalName);
    setJustExtracted(val);
    setEditingTokenVal(null);
    setTimeout(() => setJustExtracted(null), 2500);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto font-sans">
      {/* Header */}
      <div className="p-2 border-b border-studio-borderSubtle flex items-center justify-between text-2xs font-semibold text-studio-textDim uppercase tracking-wider">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-studio-accent" />
          <span>Design Tokens 挖掘 ({detectedTokens.length})</span>
        </div>
      </div>

      <div className="p-2 text-3xs text-studio-textDim leading-relaxed">
        系统已自动分析全项目 CSS 中的硬编码色值，您可以一键收敛为标准的 CSS 变量。
      </div>

      {detectedTokens.length === 0 ? (
        <div className="p-6 text-center text-xs text-studio-textDim">
          项目中未发现重复硬编码的颜色模式
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 p-2 pt-0">
          {detectedTokens.map((tok) => {
            const isEditing = editingTokenVal === tok.value;
            const isSuccess = justExtracted === tok.value;

            return (
              <div
                key={tok.value}
                className="flex flex-col p-2 bg-studio-surface border border-studio-borderSubtle hover:border-studio-hover rounded gap-2 transition-colors select-none"
              >
                {/* Top Info */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded border border-white/20 shadow-inner shrink-0"
                      style={{ backgroundColor: tok.value }}
                    />
                    <span className="font-mono text-2xs text-studio-text font-medium">
                      {tok.value}
                    </span>
                  </div>

                  <span className="font-mono text-3xs text-studio-accent bg-studio-accent/15 px-1.5 py-0.5 rounded font-semibold">
                    × {tok.count} 次使用
                  </span>
                </div>

                {/* Bottom Action / Form */}
                {isEditing ? (
                  <div className="flex items-center gap-1 mt-1">
                    <input
                      type="text"
                      value={customName}
                      autoFocus
                      onChange={(e) => setCustomName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleConfirmExtract(tok.value);
                        if (e.key === 'Escape') setEditingTokenVal(null);
                      }}
                      placeholder="--token-name"
                      className="flex-1 bg-studio-panel border border-studio-border rounded px-2 h-6 font-mono text-2xs text-studio-text focus:outline-none focus:border-studio-accent"
                    />
                    <button
                      onClick={() => handleConfirmExtract(tok.value)}
                      className="px-2 h-6 bg-studio-accent hover:bg-studio-accentHover text-white rounded text-2xs font-medium font-mono"
                    >
                      确认
                    </button>
                    <button
                      onClick={() => setEditingTokenVal(null)}
                      className="px-1.5 h-6 text-2xs text-studio-textDim hover:text-studio-text"
                    >
                      取消
                    </button>
                  </div>
                ) : isSuccess ? (
                  <div className="flex items-center gap-1 text-emerald-400 font-mono text-3xs py-0.5">
                    <Check className="w-3 h-3" />
                    <span>已成功收敛替换为 CSS 变量！</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between mt-0.5 pt-1 border-t border-studio-borderSubtle/50">
                    <span className="text-4xs font-mono text-studio-textDim truncate">
                      建议: {tok.suggestedName}
                    </span>
                    <button
                      onClick={() => handleStartExtract(tok.value, tok.suggestedName)}
                      className="flex items-center gap-1 text-2xs text-studio-accent hover:text-studio-accentHover font-medium"
                    >
                      <span>提取 Token</span>
                      <ArrowRight className="w-2.5 h-2.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
