import React, { useState, useEffect } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { CrossPageSyncEngine, CrossPageMatch } from '../../core/parser/CrossPageSyncEngine';
import { Layers, FileCode, Check, RefreshCw, X, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';

interface CrossPageSyncModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const CrossPageSyncModal: React.FC<CrossPageSyncModalProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
}) => {
  const { vfs, activePage, selectedNodeId, nodes, history, isCrossPageSyncOpen, setCrossPageSyncOpen } = useEditorStore();
  const isOpen = propIsOpen !== undefined ? propIsOpen : isCrossPageSyncOpen;
  const onClose = propOnClose !== undefined ? propOnClose : () => setCrossPageSyncOpen(false);

  const [matches, setMatches] = useState<CrossPageMatch[]>([]);
  const [selectedPaths, setSelectedPaths] = useState<string[]>([]);
  const [syncedNotice, setSyncedNotice] = useState<string | null>(null);

  const selectedNode = selectedNodeId ? nodes.get(selectedNodeId) : null;
  const currentHtmlFile = vfs.getFile(activePage);

  useEffect(() => {
    if (isOpen && selectedNode && activePage) {
      const results = CrossPageSyncEngine.findCrossPageMatches(vfs, activePage, selectedNode);
      setMatches(results);
      // 默认勾选所有匹配到相同选择器的页面
      setSelectedPaths(results.filter((m) => m.hasMatchingSelector).map((m) => m.pagePath));
    }
  }, [isOpen, selectedNode, activePage, vfs]);

  if (!isOpen || !selectedNode) return null;

  const selector = selectedNode.classes.length > 0 ? `.${selectedNode.classes[0]}` : selectedNode.tag;

  const handleTogglePath = (path: string) => {
    setSelectedPaths((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
  };

  const handleSyncToTargetPages = async () => {
    if (!currentHtmlFile || selectedPaths.length === 0) return;

    const sourceHtml = currentHtmlFile.content;
    const rollbackMap = CrossPageSyncEngine.syncNodeToTargetPages(
      vfs,
      sourceHtml,
      selectedNode.id,
      selector,
      selectedPaths
    );

    const affectedCount = Object.keys(rollbackMap).length;

    await history.pushAndExecute({
      id: `cross_sync_${Date.now()}`,
      name: `Sync Component "${selectedNode.name}" to ${affectedCount} pages`,
      timestamp: Date.now(),
      execute: () => {
        for (const [path, versions] of Object.entries(rollbackMap)) {
          vfs.updateContent(path, versions.next);
        }
      },
      undo: () => {
        for (const [path, versions] of Object.entries(rollbackMap)) {
          vfs.updateContent(path, versions.prev);
        }
      },
      redo: () => {
        for (const [path, versions] of Object.entries(rollbackMap)) {
          vfs.updateContent(path, versions.next);
        }
      },
    });

    setSyncedNotice(`已成功将组件结构批量同步至 ${affectedCount} 个页面！`);
    setTimeout(() => {
      setSyncedNotice(null);
      onClose();
    }, 1800);
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none animate-fadeIn font-sans"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#141517] bg-studio-panel border border-studio-border rounded-xl shadow-2xl overflow-hidden flex flex-col relative z-50 text-studio-text"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部标题 */}
        <div className="p-3.5 border-b border-studio-border bg-slate-50 dark:bg-[#18191d] bg-studio-surface flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-studio-accent/20 text-studio-accent flex items-center justify-center">
              <RefreshCw className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold text-studio-text">跨页面组件批量同步 (PRD 78 节)</h2>
              </div>
              <p className="text-4xs text-studio-textDim mt-0.5">
                将当前选中的公共模块结构一键热同步至全站所有包含该结构的 HTML 页面。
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

        {/* 提示通知条 */}
        {syncedNotice && (
          <div className="p-2 bg-emerald-500/15 border-b border-emerald-500/30 text-emerald-400 text-3xs font-mono flex items-center gap-1.5 justify-center">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{syncedNotice}</span>
          </div>
        )}

        {/* 主体内容 */}
        <div className="p-4 space-y-3">
          <div className="p-2.5 rounded-lg border border-studio-borderSubtle bg-studio-surface/50 text-2xs flex items-center justify-between">
            <span className="text-studio-text font-medium flex items-center gap-1.5">
              <span>同步源组件:</span>
              <span className="text-studio-accent font-mono font-semibold">{selector}</span>
              <span className="text-studio-textDim">({selectedNode.name})</span>
            </span>
            <span className="text-4xs font-mono text-studio-textDim">当前页: {activePage}</span>
          </div>

          <div className="space-y-1.5">
            <span className="text-3xs font-semibold text-studio-textDim uppercase tracking-wider">
              目标页面选择 ({selectedPaths.length} / {matches.length})
            </span>

            {matches.length === 0 ? (
              <div className="p-6 border border-dashed border-studio-borderSubtle rounded-lg text-center text-studio-textDim text-2xs">
                当前项目暂无其他 HTML 页面，或未在其他页面中检测到同名选择器。
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[220px] overflow-y-auto">
                {matches.map((item) => {
                  const isChecked = selectedPaths.includes(item.pagePath);

                  return (
                    <div
                      key={item.pagePath}
                      onClick={() => handleTogglePath(item.pagePath)}
                      className={`p-2 rounded border flex items-center justify-between cursor-pointer transition-colors text-2xs ${
                        isChecked
                          ? 'border-studio-accent/50 bg-studio-accent/10 text-studio-text'
                          : 'border-studio-borderSubtle bg-studio-surface/30 text-studio-textMuted hover:border-studio-border'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center border text-3xs transition-colors ${
                            isChecked
                              ? 'bg-studio-accent border-studio-accent text-white'
                              : 'border-studio-border bg-studio-panel'
                          }`}
                        >
                          {isChecked && <Check className="w-2.5 h-2.5" />}
                        </div>
                        <FileCode className="w-3.5 h-3.5 text-studio-textDim" />
                        <span className="font-mono">{item.pageName}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.hasMatchingSelector ? (
                          <span className="text-4xs px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 font-mono">
                            匹配到 {selector}
                          </span>
                        ) : (
                          <span className="text-4xs px-1.5 py-0.2 rounded bg-studio-panel text-studio-textDim font-mono">
                            未找到相同选择器
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 底部功能栏 */}
        <div className="p-3 border-t border-studio-border bg-slate-50 dark:bg-[#18191d] bg-studio-surface flex items-center justify-between shrink-0">
          <span className="text-4xs text-studio-textDim font-mono">
            同步操作将写入 VFS 并支持 Ctrl+Z 撤销
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-md border border-studio-border text-studio-text text-2xs hover:bg-studio-hover transition-colors cursor-pointer"
            >
              取消
            </button>
            <button
              onClick={handleSyncToTargetPages}
              disabled={selectedPaths.length === 0}
              className="px-3.5 py-1.5 rounded-md bg-studio-accent text-white text-2xs font-medium hover:bg-studio-accent/90 disabled:opacity-40 transition-colors flex items-center gap-1 shadow-sm cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>批量同步到 {selectedPaths.length} 个页面</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
