import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { Search, ChevronUp, ChevronDown, X } from 'lucide-react';

export const CanvasSearch: React.FC = () => {
  const { isSearchOpen, setSearchOpen, nodes, selectNode, selectedNodeId } = useEditorStore();
  const [query, setQuery] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // 每次打开时自动聚焦输入框
  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
    }
  }, [isSearchOpen]);

  // 根据 query 模糊检索当前页面的所有匹配节点
  const matchedNodeIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const matches: string[] = [];
    for (const [id, node] of nodes.entries()) {
      if (node.tag === 'html' || node.tag === 'head') continue;

      const tagMatch = node.tag.toLowerCase().includes(q);
      const nameMatch = node.name.toLowerCase().includes(q);
      const textMatch = node.textContent?.toLowerCase().includes(q);
      const classMatch = node.classes.some((c) => c.toLowerCase().includes(q));
      const idAttrMatch = node.attributes.id?.toLowerCase().includes(q);

      if (tagMatch || nameMatch || textMatch || classMatch || idAttrMatch) {
        matches.push(id);
      }
    }

    return matches;
  }, [query, nodes]);

  // 当搜索结果变化时，重置当前索引并选中首个
  useEffect(() => {
    if (matchedNodeIds.length > 0) {
      setCurrentIndex(0);
      selectNode(matchedNodeIds[0]);
    }
  }, [matchedNodeIds, selectNode]);

  const handleNext = () => {
    if (matchedNodeIds.length === 0) return;
    const nextIdx = (currentIndex + 1) % matchedNodeIds.length;
    setCurrentIndex(nextIdx);
    selectNode(matchedNodeIds[nextIdx]);
  };

  const handlePrev = () => {
    if (matchedNodeIds.length === 0) return;
    const prevIdx = (currentIndex - 1 + matchedNodeIds.length) % matchedNodeIds.length;
    setCurrentIndex(prevIdx);
    selectNode(matchedNodeIds[prevIdx]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setSearchOpen(false);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) {
        handlePrev();
      } else {
        handleNext();
      }
    }
  };

  if (!isSearchOpen) return null;

  return (
    <div className="absolute top-4 right-4 z-40 bg-studio-panel border border-studio-border rounded-lg shadow-2xl flex items-center p-1.5 gap-2 font-sans select-none backdrop-blur-md bg-opacity-95">
      <div className="flex items-center gap-1.5 pl-1.5">
        <Search className="w-3.5 h-3.5 text-studio-textDim shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="检索 DOM、文本、类名、ID..."
          className="bg-transparent text-xs text-studio-text placeholder-studio-textDim focus:outline-none w-52 font-mono"
        />
      </div>

      {/* 结果统计 */}
      <span className="font-mono text-3xs text-studio-textDim shrink-0 px-1 border-l border-studio-borderSubtle">
        {matchedNodeIds.length > 0
          ? `${currentIndex + 1}/${matchedNodeIds.length}`
          : query
          ? '0 结果'
          : ''}
      </span>

      {/* 上一个 / 下一个 按钮 */}
      <div className="flex items-center gap-0.5">
        <button
          onClick={handlePrev}
          disabled={matchedNodeIds.length <= 1}
          className="p-1 rounded text-studio-textMuted hover:text-studio-text hover:bg-studio-hover disabled:opacity-30 disabled:hover:bg-transparent"
          title="上一个 (Shift+Enter)"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleNext}
          disabled={matchedNodeIds.length <= 1}
          className="p-1 rounded text-studio-textMuted hover:text-studio-text hover:bg-studio-hover disabled:opacity-30 disabled:hover:bg-transparent"
          title="下一个 (Enter)"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 关闭按钮 */}
      <button
        onClick={() => setSearchOpen(false)}
        className="p-1 rounded text-studio-textDim hover:text-studio-text hover:bg-studio-hover"
        title="关闭搜索 (Esc)"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
