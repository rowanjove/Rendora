import React, { useState, useEffect } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { EditorNode } from '../../core/types';
import {
  ChevronRight,
  ChevronDown,
  Layers,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  Box,
  Heading,
  Type,
  Image,
  Square,
  Navigation,
} from 'lucide-react';

export const LayersPanel: React.FC = () => {
  const {
    nodes,
    rootNodeId,
    selectedNodeId,
    selectNode,
    hoverNode,
    deleteSelectedNode,
    duplicateSelectedNode,
    reorderNodes,
  } = useEditorStore();

  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(
    new Set(['body', rootNodeId])
  );

  // 监听 rootNodeId 变更（如切换页面或重置工程），自动展开根节点及其直接子节点
  useEffect(() => {
    if (rootNodeId) {
      setExpandedNodes((prev) => {
        const next = new Set(prev);
        next.add('body');
        next.add(rootNodeId);
        const rootNode = nodes.get(rootNodeId);
        if (rootNode && rootNode.childrenIds) {
          rootNode.childrenIds.forEach((cid) => next.add(cid));
        }
        return next;
      });
    }
  }, [rootNodeId, nodes]);

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(expandedNodes);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setExpandedNodes(next);
  };

  const getNodeIcon = (tag: string) => {
    switch (tag) {
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6':
        return <Heading className="w-3 h-3 text-amber-400 shrink-0" />;
      case 'p':
      case 'span':
      case 'a':
        return <Type className="w-3 h-3 text-emerald-400 shrink-0" />;
      case 'img':
      case 'svg':
        return <Image className="w-3 h-3 text-violet-400 shrink-0" />;
      case 'header':
      case 'nav':
      case 'footer':
        return <Navigation className="w-3 h-3 text-sky-400 shrink-0" />;
      default:
        return <Box className="w-3 h-3 text-studio-textDim shrink-0" />;
    }
  };

  const renderNodeItem = (nodeId: string, depth: number = 0): React.ReactNode => {
    const node = nodes.get(nodeId);
    if (!node) return null;

    const hasChildren = node.childrenIds && node.childrenIds.length > 0;
    const isExpanded = expandedNodes.has(nodeId);
    const isSelected = selectedNodeId === nodeId;

    return (
      <div key={nodeId} className="flex flex-col">
        <div
          onClick={(e) => {
            e.stopPropagation();
            selectNode(nodeId);
          }}
          onMouseEnter={() => hoverNode(nodeId)}
          onMouseLeave={() => hoverNode(null)}
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
          className={`flex items-center justify-between h-7 pr-2 cursor-pointer text-xs transition-colors group select-none ${
            isSelected
              ? 'bg-studio-accent/20 text-studio-text font-medium border-l-2 border-studio-accent'
              : 'text-studio-textMuted hover:text-studio-text hover:bg-studio-surface'
          }`}
        >
          {/* Left: Expand toggle, Icon, Semantic Name & Tag */}
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {hasChildren ? (
              <button
                onClick={(e) => toggleExpand(nodeId, e)}
                className="w-3.5 h-3.5 flex items-center justify-center text-studio-textDim hover:text-studio-text"
              >
                {isExpanded ? (
                  <ChevronDown className="w-3 h-3" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
              </button>
            ) : (
              <span className="w-3.5" />
            )}

            {getNodeIcon(node.tag)}

            <span className="truncate font-mono text-2xs">{node.name}</span>
            <span className="text-3xs text-studio-textDim uppercase font-mono opacity-60">
              &lt;{node.tag}&gt;
            </span>
          </div>

          {/* Right: Actions on Hover / Selected */}
          {isSelected && (
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  duplicateSelectedNode();
                }}
                className="p-1 text-studio-textDim hover:text-studio-text rounded hover:bg-studio-hover"
                title="复制节点"
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteSelectedNode();
                }}
                className="p-1 text-studio-textDim hover:text-rose-400 rounded hover:bg-studio-hover"
                title="删除节点"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Children Render */}
        {hasChildren && isExpanded && (
          <div className="flex flex-col">
            {node.childrenIds.map((childId) => renderNodeItem(childId, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto font-sans">
      <div className="p-2 border-b border-studio-borderSubtle flex items-center justify-between text-2xs font-semibold text-studio-textDim uppercase tracking-wider">
        <div className="flex items-center gap-1.5">
          <Layers className="w-3 h-3" />
          <span>DOM 树结构 ({nodes.size} 节点)</span>
        </div>
      </div>

      <div className="py-1">
        {rootNodeId && renderNodeItem(rootNodeId, 0)}
      </div>
    </div>
  );
};
