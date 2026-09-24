import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { History, RotateCcw, Clock, CheckCircle2, CircleDot, ArrowRight } from 'lucide-react';

export const HistoryPanel: React.FC = () => {
  const { historyCommands, jumpToHistory, canUndo, canRedo, undo, redo } = useEditorStore();

  const formatTime = (ts?: number) => {
    if (!ts) return '';
    const d = new Date(ts);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
  };

  const pastCommands = historyCommands.filter((c) => c.isPast);
  const currentStep = pastCommands.length;

  return (
    <div className="flex flex-col h-full overflow-hidden font-sans select-none">
      {/* 标题与统计 */}
      <div className="p-2 border-b border-studio-borderSubtle flex items-center justify-between text-2xs font-semibold text-studio-textDim uppercase tracking-wider">
        <div className="flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-studio-accent" />
          <span>历史时间轴 ({historyCommands.length})</span>
        </div>
        <span className="font-mono text-3xs text-studio-textDim">
          当前步: {currentStep} / {historyCommands.length}
        </span>
      </div>

      {/* 历史记录时间轴列表 */}
      <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
        {/* 初始状态项 */}
        <div
          onClick={() => jumpToHistory(-1)}
          className={`flex items-center gap-2 p-1.5 rounded cursor-pointer transition-colors text-2xs ${
            currentStep === 0
              ? 'bg-studio-accent/20 border border-studio-accent text-studio-text font-medium'
              : 'text-studio-textDim hover:bg-studio-surface hover:text-studio-text'
          }`}
        >
          <div className="w-4 flex justify-center">
            {currentStep === 0 ? (
              <CircleDot className="w-3.5 h-3.5 text-studio-accent animate-pulse" />
            ) : (
              <span className="w-1.5 h-1.5 rounded-full bg-studio-textDim" />
            )}
          </div>
          <div className="flex-1 flex items-center justify-between truncate">
            <span className="truncate">项目加载初始状态</span>
            <span className="font-mono text-4xs text-studio-textDim">Init</span>
          </div>
        </div>

        {/* 各操作历史记录项 */}
        {historyCommands.map((item, idx) => {
          const isCurrent = idx === currentStep - 1;
          const isPast = item.isPast;

          return (
            <div
              key={item.command.id || idx}
              onClick={() => jumpToHistory(idx)}
              className={`flex items-center gap-2 p-1.5 rounded cursor-pointer transition-colors text-2xs group ${
                isCurrent
                  ? 'bg-studio-accent/20 border border-studio-accent text-studio-text font-medium shadow-sm'
                  : isPast
                  ? 'text-studio-text hover:bg-studio-surface'
                  : 'text-studio-textDim/60 hover:text-studio-textDim hover:bg-studio-surface/50 line-through'
              }`}
              title={`点击时空回跳到该状态: ${item.command.name}`}
            >
              <div className="w-4 flex justify-center">
                {isCurrent ? (
                  <CircleDot className="w-3.5 h-3.5 text-studio-accent animate-pulse" />
                ) : isPast ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400/80" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-studio-textDim/40" />
                )}
              </div>

              <div className="flex-1 flex items-center justify-between truncate min-w-0">
                <span className="truncate font-medium">{item.command.name}</span>
                <span className="font-mono text-4xs text-studio-textDim shrink-0 ml-1">
                  {formatTime(item.command.timestamp)}
                </span>
              </div>
            </div>
          );
        })}

        {historyCommands.length === 0 && (
          <div className="p-8 text-center text-xs text-studio-textDim flex flex-col items-center gap-2">
            <Clock className="w-8 h-8 opacity-20" />
            <span>暂无操作历史</span>
            <p className="text-3xs text-studio-textDim max-w-[180px] leading-relaxed">
              在画布中拖拽元素、修改样式、编辑文字后，每一步操作都将记录在此，可随时精准回跳。
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
