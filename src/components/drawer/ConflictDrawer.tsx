import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { DiffEditor } from '@monaco-editor/react';
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  X,
  ArrowRightLeft,
  HardDrive,
  Monitor,
} from 'lucide-react';

export const ConflictDrawer: React.FC = () => {
  const { conflictState, setConflictState, resolveConflict } = useEditorStore();

  if (!conflictState || !conflictState.isOpen) return null;

  const getLanguage = (path: string) => {
    if (path.endsWith('.html') || path.endsWith('.htm')) return 'html';
    if (path.endsWith('.css')) return 'css';
    if (path.endsWith('.js') || path.endsWith('.ts')) return 'javascript';
    if (path.endsWith('.json')) return 'json';
    return 'plaintext';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center animate-fadeIn select-none">
      <div className="w-full max-w-6xl h-[540px] bg-studio-panel border-t border-x border-studio-border rounded-t-xl shadow-2xl flex flex-col overflow-hidden">
        {/* 顶部标题与操作栏 */}
        <div className="h-12 border-b border-studio-borderSubtle bg-studio-surface px-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <FileWarning className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-studio-text">
                  文件变更冲突 (External Modification Conflict)
                </span>
                <span className="font-mono text-3xs px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30">
                  {conflictState.filePath}
                </span>
              </div>
              <p className="text-4xs text-studio-textDim">
                磁盘上的文件已被外部工具修改，而当前工作区存在未保存的脏改动。请裁决如何合并。
              </p>
            </div>
          </div>

          {/* 决策操作按钮 */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => resolveConflict('acceptDisk')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-studio-surface border border-studio-borderSubtle hover:border-amber-500/50 text-studio-text hover:text-amber-300 transition-colors text-2xs font-medium shadow-sm"
              title="放弃当前编辑器中的改动，完全以磁盘最新内容为准"
            >
              <HardDrive className="w-3.5 h-3.5 text-amber-400" />
              <span>采用外部磁盘版本 (Accept Disk)</span>
            </button>

            <button
              onClick={() => resolveConflict('keepLocal')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-studio-accent text-white hover:bg-studio-accent/90 transition-colors text-2xs font-medium shadow-sm"
              title="保留当前编辑器内存中的改动，下次保存时将覆盖磁盘"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>保留当前工作区 (Keep Local)</span>
            </button>

            <button
              onClick={() => setConflictState(null)}
              className="p-1 rounded text-studio-textDim hover:text-studio-text hover:bg-studio-hover transition-colors ml-1"
              title="关闭 (稍后裁决)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 差异栏提示标签 */}
        <div className="h-7 border-b border-studio-borderSubtle bg-studio-panel/80 px-4 flex items-center justify-between text-3xs font-mono text-studio-textDim shrink-0">
          <div className="flex items-center gap-1.5">
            <HardDrive className="w-3 h-3 text-amber-400" />
            <span className="font-semibold text-studio-textMuted">外部磁盘最新版本 (Original / Disk)</span>
          </div>
          <ArrowRightLeft className="w-3 h-3 opacity-40" />
          <div className="flex items-center gap-1.5">
            <Monitor className="w-3 h-3 text-studio-accent" />
            <span className="font-semibold text-studio-textMuted">当前编辑器内存版本 (Modified / Workspace)</span>
          </div>
        </div>

        {/* Monaco Diff 编辑器 */}
        <div className="flex-1 bg-[#1e1e1e] overflow-hidden">
          <DiffEditor
            original={conflictState.diskContent}
            modified={conflictState.localContent}
            language={getLanguage(conflictState.filePath)}
            theme="vs-dark"
            options={{
              readOnly: true,
              fontSize: 12,
              minimap: { enabled: false },
              renderSideBySide: true,
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </div>
      </div>
    </div>
  );
};
