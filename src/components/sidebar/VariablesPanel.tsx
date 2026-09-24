import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { ColorInput } from '../common/ColorInput';
import { TokensPanel } from './TokensPanel';
import { Sliders, Sparkles } from 'lucide-react';

export const VariablesPanel: React.FC = () => {
  const { rootVariables, updateRootVariable, detectedTokens } = useEditorStore();
  const [subTab, setSubTab] = useState<'vars' | 'tokens'>('vars');

  const varEntries = Object.entries(rootVariables);

  // 判断是否为颜色值
  const isColorValue = (val: string) => {
    return (
      val.startsWith('#') ||
      val.startsWith('rgb') ||
      val.startsWith('hsl') ||
      ['black', 'white', 'transparent'].includes(val.toLowerCase())
    );
  };

  const colorVars = varEntries.filter(([, info]) => isColorValue(info.value.trim()));
  const otherVars = varEntries.filter(([, info]) => !isColorValue(info.value.trim()));

  return (
    <div className="flex flex-col h-full overflow-y-auto font-sans">
      {/* Sub Tabs */}
      <div className="p-1 border-b border-studio-border bg-studio-surface/40 flex items-center gap-1">
        <button
          onClick={() => setSubTab('vars')}
          className={`flex-1 py-1 rounded text-3xs font-mono font-medium transition-colors flex items-center justify-center gap-1 ${
            subTab === 'vars'
              ? 'bg-studio-panel text-studio-text shadow-sm border border-white/5 font-semibold'
              : 'text-studio-textDim hover:text-studio-text'
          }`}
        >
          <Sliders className="w-2.5 h-2.5" />
          <span>:root 变量 ({varEntries.length})</span>
        </button>

        <button
          onClick={() => setSubTab('tokens')}
          className={`flex-1 py-1 rounded text-3xs font-mono font-medium transition-colors flex items-center justify-center gap-1 ${
            subTab === 'tokens'
              ? 'bg-studio-panel text-studio-accent shadow-sm border border-white/5 font-semibold'
              : 'text-studio-textDim hover:text-studio-text'
          }`}
        >
          <Sparkles className="w-2.5 h-2.5 text-studio-accent" />
          <span>Token 挖掘 ({detectedTokens.length})</span>
        </button>
      </div>

      {subTab === 'tokens' ? (
        <TokensPanel />
      ) : (
        <div className="flex flex-col flex-1">
          <div className="p-2 border-b border-studio-borderSubtle flex items-center justify-between text-2xs font-semibold text-studio-textDim uppercase tracking-wider">
            <div className="flex items-center gap-1.5">
              <Sliders className="w-3 h-3 text-studio-accent" />
              <span>已声明的变量 ({varEntries.length})</span>
            </div>
          </div>

          {varEntries.length === 0 ? (
        <div className="p-6 text-center text-xs text-studio-textDim">
          项目中未检测到 :root CSS 自定义变量
        </div>
      ) : (
        <div className="p-2 flex flex-col gap-4">
          {/* Colors Section */}
          {colorVars.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-3xs font-mono font-semibold uppercase text-studio-textDim tracking-wider px-1">
                色彩体系 ({colorVars.length})
              </span>
              <div className="flex flex-col gap-1.5">
                {colorVars.map(([varName, info]) => (
                  <div
                    key={varName}
                    className="flex flex-col gap-1 p-1.5 bg-studio-surface border border-studio-borderSubtle rounded"
                  >
                    <div className="flex items-center justify-between font-mono text-3xs">
                      <span className="text-studio-text font-medium truncate max-w-[150px]">
                        {varName}
                      </span>
                      <span className="text-4xs text-studio-textDim truncate">
                        {info.sourceFile.split('/').pop()}
                      </span>
                    </div>
                    <ColorInput
                      value={info.value}
                      onChange={(newColor) => updateRootVariable(varName, newColor)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Other Variables Section (Radius, Fonts, Spacing) */}
          {otherVars.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-3xs font-mono font-semibold uppercase text-studio-textDim tracking-wider px-1">
                排版与间距 ({otherVars.length})
              </span>
              <div className="flex flex-col gap-1.5">
                {otherVars.map(([varName, info]) => (
                  <div
                    key={varName}
                    className="flex flex-col gap-1 p-1.5 bg-studio-surface border border-studio-borderSubtle rounded"
                  >
                    <div className="flex items-center justify-between font-mono text-3xs">
                      <span className="text-studio-text font-medium truncate max-w-[150px]">
                        {varName}
                      </span>
                      <span className="text-4xs text-studio-textDim truncate">
                        {info.sourceFile.split('/').pop()}
                      </span>
                    </div>
                    <input
                      type="text"
                      value={info.value}
                      onChange={(e) => updateRootVariable(varName, e.target.value)}
                      className="w-full bg-studio-panel border border-studio-border rounded px-2 h-6 font-mono text-2xs text-studio-text focus:outline-none focus:border-studio-accent"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
        </div>
      )}
    </div>
  );
};
