import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { ChevronRight } from 'lucide-react';

export const BreadcrumbBar: React.FC = () => {
  const { nodes, selectedNodeId, selectNode } = useEditorStore();

  if (!selectedNodeId) {
    return (
      <div className="h-6 border-t border-studio-border bg-studio-panel px-3 flex items-center text-3xs font-mono text-studio-textDim select-none">
        <span>未选择任何元素</span>
      </div>
    );
  }

  // 构造从根节点到当前选中的祖先链路
  const chain: Array<{ id: string; label: string }> = [];
  let currId: string | null = selectedNodeId;

  while (currId) {
    const node = nodes.get(currId);
    if (!node) break;
    const label = node.classes.length > 0 ? `${node.tag}.${node.classes[0]}` : node.tag;
    chain.unshift({ id: currId, label });
    currId = node.parentId;
  }

  return (
    <div className="h-6 border-t border-studio-border bg-studio-panel px-3 flex items-center gap-1 text-3xs font-mono text-studio-textDim overflow-x-auto select-none">
      {chain.map((item, idx) => {
        const isLast = idx === chain.length - 1;
        return (
          <React.Fragment key={item.id}>
            <button
              onClick={() => selectNode(item.id)}
              className={`hover:text-studio-text transition-colors truncate max-w-[140px] ${
                isLast ? 'text-studio-accent font-semibold' : 'text-studio-textMuted'
              }`}
              title={item.id}
            >
              {item.label}
            </button>
            {!isLast && <ChevronRight className="w-2.5 h-2.5 text-studio-textDim shrink-0 opacity-50" />}
          </React.Fragment>
        );
      })}
    </div>
  );
};
