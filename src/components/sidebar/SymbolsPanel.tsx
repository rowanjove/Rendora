import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { ComponentDetector, DetectedComponentPattern } from '../../core/parser/ComponentDetector';
import { CrossPageSyncModal } from '../modal/CrossPageSyncModal';
import { Component, RefreshCw, Plus, Check, Layers, CopyCheck } from 'lucide-react';

export const SymbolsPanel: React.FC = () => {
  const { nodes, selectedNodeId, symbols, createSymbol, syncSymbol, selectNode } = useEditorStore();
  const [newSymbolName, setNewSymbolName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isCrossSyncOpen, setIsCrossSyncOpen] = useState(false);
  const [syncedId, setSyncedId] = useState<string | null>(null);

  // 自动探测当前 DOM 树中的重复结构模式
  const detectedPatterns = ComponentDetector.detectPatterns(nodes);
  const symbolList = Array.from(symbols.values());

  const handleCreateFromSelected = () => {
    if (!selectedNodeId) return;
    const node = nodes.get(selectedNodeId);
    const name = newSymbolName.trim() || `${node?.name || 'Component'} Symbol`;
    createSymbol(selectedNodeId, name);
    setNewSymbolName('');
    setIsCreating(false);
  };

  const handleSync = async (symId: string) => {
    await syncSymbol(symId);
    setSyncedId(symId);
    setTimeout(() => setSyncedId(null), 2500);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto font-sans">
      {/* Header */}
      <div className="p-2 border-b border-studio-borderSubtle flex items-center justify-between text-2xs font-semibold text-studio-textDim uppercase tracking-wider">
        <div className="flex items-center gap-1.5">
          <Component className="w-3 h-3 text-studio-accent" />
          <span>组件符号化 (Symbols)</span>
        </div>
        <div className="flex items-center gap-1">
          {selectedNodeId && (
            <button
              onClick={() => setIsCrossSyncOpen(true)}
              className="p-1 text-studio-textDim hover:text-studio-accent rounded hover:bg-studio-hover"
              title="跨页面公共组件批量热同步 (PRD 78 节)"
            >
              <CopyCheck className="w-3.5 h-3.5 text-cyan-400" />
            </button>
          )}
          {selectedNodeId && (
            <button
              onClick={() => setIsCreating(true)}
              className="p-1 text-studio-textDim hover:text-studio-text rounded hover:bg-studio-hover"
              title="将当前选中的元素转为 Symbol 母版"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Create Symbol Form */}
      {isCreating && (
        <div className="p-2 bg-studio-surface border-b border-studio-border flex flex-col gap-1.5">
          <span className="text-3xs font-mono text-studio-textDim uppercase">创建新 Symbol 母版</span>
          <input
            type="text"
            placeholder="组件名称..."
            autoFocus
            value={newSymbolName}
            onChange={(e) => setNewSymbolName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreateFromSelected();
              if (e.key === 'Escape') setIsCreating(false);
            }}
            className="w-full bg-studio-panel border border-studio-border rounded px-2 h-6 font-mono text-2xs text-studio-text focus:outline-none focus:border-studio-accent"
          />
          <div className="flex justify-end gap-1 mt-1">
            <button
              onClick={() => setIsCreating(false)}
              className="px-2 py-0.5 text-3xs text-studio-textDim hover:text-studio-text"
            >
              取消
            </button>
            <button
              onClick={handleCreateFromSelected}
              className="px-2 py-0.5 text-3xs bg-studio-accent text-white rounded font-medium font-mono"
            >
              创建母版
            </button>
          </div>
        </div>
      )}

      <div className="p-2 flex flex-col gap-3">
        {/* Section 1: Active Symbols */}
        <div className="flex flex-col gap-1.5">
          <span className="text-3xs font-mono font-semibold uppercase text-studio-textDim tracking-wider px-1">
            已定义的 Symbols ({symbolList.length})
          </span>

          {symbolList.length === 0 ? (
            <div className="p-3 bg-studio-surface/50 border border-studio-borderSubtle rounded text-center text-3xs text-studio-textDim leading-relaxed">
              尚未创建 Symbol。选中任意元素并点击上方 “+” 即可将其提升为母版组件。
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {symbolList.map((sym) => {
                const isSynced = syncedId === sym.id;
                return (
                  <div
                    key={sym.id}
                    className="p-2 bg-studio-surface border border-studio-borderSubtle rounded flex flex-col gap-1.5 select-none"
                  >
                    <div className="flex items-center justify-between">
                      <div
                        onClick={() => selectNode(sym.masterNodeId)}
                        className="font-mono text-2xs text-studio-text font-semibold hover:text-studio-accent cursor-pointer truncate max-w-[140px]"
                        title="点击选择母版节点"
                      >
                        {sym.name}
                      </div>
                      <span className="text-4xs font-mono bg-studio-panel border border-studio-border px-1.5 py-0.5 rounded text-studio-textDim">
                        {sym.instanceNodeIds.length} 实例
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-studio-borderSubtle/50">
                      <span className="text-4xs text-studio-textDim font-mono">
                        母版: #{sym.masterNodeId.slice(0, 10)}
                      </span>
                      <button
                        onClick={() => handleSync(sym.id)}
                        disabled={isSynced}
                        className="flex items-center gap-1 text-3xs font-mono text-studio-accent hover:text-studio-accentHover"
                      >
                        {isSynced ? (
                          <>
                            <Check className="w-2.5 h-2.5 text-emerald-400" />
                            <span className="text-emerald-400">已同步!</span>
                          </>
                        ) : (
                          <>
                            <RefreshCw className="w-2.5 h-2.5" />
                            <span>同步给全部实例</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Section 2: Detected Patterns */}
        {detectedPatterns.length > 0 && (
          <div className="flex flex-col gap-1.5 pt-2 border-t border-studio-borderSubtle">
            <span className="text-3xs font-mono font-semibold uppercase text-studio-textDim tracking-wider px-1">
              自动探测到的重复模式 ({detectedPatterns.length})
            </span>

            <div className="flex flex-col gap-1">
              {detectedPatterns.map((pat) => (
                <div
                  key={pat.name}
                  className="p-1.5 bg-studio-surface/60 border border-studio-borderSubtle rounded flex items-center justify-between text-2xs"
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <Layers className="w-3 h-3 text-studio-textDim shrink-0" />
                    <span className="font-mono text-3xs text-studio-textMuted truncate">
                      .{pat.primaryClass} ({pat.nodeIds.length} 个结构相同)
                    </span>
                  </div>
                  <button
                    onClick={() => createSymbol(pat.nodeIds[0], `${pat.name} Symbol`, pat.nodeIds)}
                    className="text-3xs font-mono text-studio-accent hover:underline shrink-0 ml-1"
                  >
                    生成 Symbol
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 跨页面组件批量同步弹窗 (PRD 78 节) */}
      <CrossPageSyncModal
        isOpen={isCrossSyncOpen}
        onClose={() => setIsCrossSyncOpen(false)}
      />
    </div>
  );
};
