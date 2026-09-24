import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { Tag, Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react';

export const AttributesInspector: React.FC = () => {
  const { selectedNodeId, nodes, updateNodeAttribute } = useEditorStore();
  const [isOpen, setIsOpen] = useState(true);
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrVal, setNewAttrVal] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  if (!selectedNodeId) return null;
  const node = nodes.get(selectedNodeId);
  if (!node) return null;

  // 排除内部系统属性和已在其他专区编辑的属性
  const attrEntries = Object.entries(node.attributes).filter(
    ([name]) => !['data-vfs-id', 'class', 'style'].includes(name)
  );

  const handleAddAttribute = () => {
    const trimmedName = newAttrName.trim();
    if (!trimmedName) return;
    updateNodeAttribute(trimmedName, newAttrVal);
    setNewAttrName('');
    setNewAttrVal('');
    setIsAdding(false);
  };

  const handleRemoveAttribute = (name: string) => {
    updateNodeAttribute(name, null);
  };

  return (
    <div className="border-b border-studio-borderSubtle">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 flex items-center justify-between text-2xs font-semibold text-studio-textDim hover:text-studio-text uppercase tracking-wider transition-colors"
      >
        <div className="flex items-center gap-1.5">
          <Tag className="w-3 h-3 text-studio-accent" />
          <span>HTML 属性 (Attributes)</span>
        </div>
        <div className="flex items-center gap-1.5">
          {attrEntries.length > 0 && (
            <span className="font-mono text-3xs text-studio-textDim bg-studio-surface px-1.5 py-0.5 rounded">
              {attrEntries.length}
            </span>
          )}
          {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </div>
      </button>

      {isOpen && (
        <div className="p-3 pt-0 flex flex-col gap-2">
          {attrEntries.length === 0 && !isAdding ? (
            <div className="text-3xs text-studio-textDim text-center py-2">
              当前元素无自定义属性
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {attrEntries.map(([name, val]) => (
                <div
                  key={name}
                  className="flex items-center gap-1.5 bg-studio-surface border border-studio-borderSubtle rounded p-1 group"
                >
                  <span className="font-mono text-3xs text-studio-accent font-medium shrink-0 min-w-[50px] max-w-[80px] truncate" title={name}>
                    {name}
                  </span>
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => updateNodeAttribute(name, e.target.value)}
                    className="flex-1 min-w-0 bg-studio-panel border border-studio-border rounded px-1.5 h-5 font-mono text-2xs text-studio-text focus:outline-none focus:border-studio-accent"
                  />
                  <button
                    onClick={() => handleRemoveAttribute(name)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-studio-textDim hover:text-rose-400 transition-opacity"
                    title={`删除属性 ${name}`}
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 添加新属性 */}
          {isAdding ? (
            <div className="flex flex-col gap-1.5 p-2 bg-studio-surface border border-studio-border rounded mt-1">
              <span className="text-3xs font-medium text-studio-textMuted uppercase">新增属性</span>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="属性名 (如 href, id)"
                  value={newAttrName}
                  onChange={(e) => setNewAttrName(e.target.value)}
                  className="bg-studio-panel border border-studio-border rounded px-1.5 h-6 font-mono text-2xs text-studio-text focus:outline-none focus:border-studio-accent"
                />
                <input
                  type="text"
                  placeholder="属性值"
                  value={newAttrVal}
                  onChange={(e) => setNewAttrVal(e.target.value)}
                  className="bg-studio-panel border border-studio-border rounded px-1.5 h-6 font-mono text-2xs text-studio-text focus:outline-none focus:border-studio-accent"
                />
              </div>
              <div className="flex items-center justify-end gap-1.5 mt-1">
                <button
                  onClick={() => setIsAdding(false)}
                  className="px-2 py-0.5 rounded text-3xs text-studio-textDim hover:text-studio-text"
                >
                  取消
                </button>
                <button
                  onClick={handleAddAttribute}
                  disabled={!newAttrName.trim()}
                  className="px-2.5 py-0.5 rounded bg-studio-accent text-white text-3xs font-medium hover:bg-studio-accentHover disabled:opacity-40"
                >
                  添加
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setIsAdding(true)}
              className="flex items-center justify-center gap-1 w-full py-1 border border-dashed border-studio-border rounded text-3xs text-studio-textDim hover:text-studio-text hover:border-studio-borderSubtle transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>添加属性</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
