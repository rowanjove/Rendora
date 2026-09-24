import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { FileText, Plus, Home, Trash2, Copy, Edit2, Check, X } from 'lucide-react';

export const PagesPanel: React.FC = () => {
  const { vfs, activePage, setActivePage, deletePage, clonePage, renamePage } = useEditorStore();
  const [newPageName, setNewPageName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingPath, setEditingPath] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeletePath, setConfirmDeletePath] = useState<string | null>(null);

  const htmlFiles = vfs.getHtmlFiles();

  const handleCreatePage = () => {
    if (!newPageName.trim()) return;
    let filename = newPageName.trim();
    if (!filename.endsWith('.html') && !filename.endsWith('.htm')) {
      filename += '.html';
    }

    const template = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${filename}</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div class="container" style="padding: 80px 24px; text-align: center; font-family: sans-serif;">
    <h1 style="font-size: 32px; font-weight: 700; margin-bottom: 12px;">${filename}</h1>
    <p style="color: #888; font-size: 16px;">This is a newly created visual page in Rendora.</p>
  </div>
</body>
</html>`;

    vfs.setFile(filename, template);
    setActivePage(filename);
    setNewPageName('');
    setIsCreating(false);
  };

  const startRename = (file: { path: string; name: string }) => {
    setEditingPath(file.path);
    setEditingName(file.name);
  };

  const submitRename = () => {
    if (!editingPath || !editingName.trim()) {
      setEditingPath(null);
      return;
    }

    let finalName = editingName.trim();
    if (!finalName.endsWith('.html') && !finalName.endsWith('.htm')) {
      finalName += '.html';
    }

    if (finalName !== editingPath) {
      renamePage(editingPath, finalName);
    }
    setEditingPath(null);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto font-sans">
      {/* 头部标题与新建按钮 */}
      <div className="p-2 border-b border-studio-borderSubtle flex items-center justify-between text-2xs font-semibold text-studio-textDim uppercase tracking-wider">
        <span>页面列表 ({htmlFiles.length})</span>
        <button
          onClick={() => setIsCreating(true)}
          className="p-1 hover:text-studio-text text-studio-textDim rounded hover:bg-studio-hover"
          title="新建 HTML 页面"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 新建页面表单 */}
      {isCreating && (
        <div className="p-2 border-b border-studio-border bg-studio-surface flex flex-col gap-2">
          <input
            type="text"
            placeholder="page-name.html"
            autoFocus
            value={newPageName}
            onChange={(e) => setNewPageName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreatePage();
              if (e.key === 'Escape') setIsCreating(false);
            }}
            className="w-full bg-studio-panel border border-studio-border rounded px-2 py-1 text-xs text-studio-text focus:outline-none focus:border-studio-accent font-mono"
          />
          <div className="flex justify-end gap-1.5">
            <button
              onClick={() => setIsCreating(false)}
              className="px-2 py-0.5 text-2xs text-studio-textMuted hover:text-studio-text"
            >
              取消
            </button>
            <button
              onClick={handleCreatePage}
              className="px-2 py-0.5 text-2xs bg-studio-accent text-white rounded font-medium hover:bg-studio-accentHover"
            >
              创建
            </button>
          </div>
        </div>
      )}

      {/* 页面列表 */}
      <div className="flex flex-col py-1">
        {htmlFiles.map((file) => {
          const isActive = activePage === file.path;
          const isHome = file.name === 'index.html';
          const isEditing = editingPath === file.path;

          if (isEditing) {
            return (
              <div
                key={file.path}
                className="flex items-center gap-1 px-2 h-8 bg-studio-surface border-y border-studio-border"
              >
                <input
                  type="text"
                  autoFocus
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitRename();
                    if (e.key === 'Escape') setEditingPath(null);
                  }}
                  className="flex-1 bg-studio-panel border border-studio-accent rounded px-1.5 h-5 font-mono text-2xs text-studio-text focus:outline-none"
                />
                <button
                  onClick={submitRename}
                  className="p-1 text-emerald-400 hover:bg-studio-hover rounded"
                  title="确认重命名"
                >
                  <Check className="w-3 h-3" />
                </button>
                <button
                  onClick={() => setEditingPath(null)}
                  className="p-1 text-studio-textDim hover:text-studio-text hover:bg-studio-hover rounded"
                  title="取消"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          }

          return (
            <div
              key={file.path}
              onClick={() => setActivePage(file.path)}
              className={`flex items-center justify-between px-2.5 h-8 text-xs cursor-pointer select-none transition-colors group ${
                isActive
                  ? 'bg-studio-accent/20 text-studio-text font-medium border-l-2 border-studio-accent'
                  : 'text-studio-textMuted hover:text-studio-text hover:bg-studio-surface'
              }`}
            >
              <div className="flex items-center gap-2 truncate min-w-0 flex-1">
                {isHome ? (
                  <Home className="w-3.5 h-3.5 text-studio-accent shrink-0" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-studio-textDim shrink-0" />
                )}
                <span className="font-mono text-2xs truncate">{file.name}</span>
              </div>

              {/* 动作区：Home 徽章或操作按钮组 */}
              <div className="flex items-center gap-0.5 shrink-0">
                {isHome && (
                  <span className="text-4xs text-studio-textDim font-mono uppercase bg-studio-surface px-1 py-0.2 rounded border border-studio-border group-hover:hidden">
                    HOME
                  </span>
                )}

                {/* 悬浮操作菜单 (PRD 44 节) */}
                <div className="hidden group-hover:flex items-center gap-0.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      clonePage(file.path);
                    }}
                    className="p-1 text-studio-textDim hover:text-studio-text hover:bg-studio-hover rounded"
                    title="复制页面副本 (Clone Page)"
                  >
                    <Copy className="w-3 h-3" />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      startRename(file);
                    }}
                    className="p-1 text-studio-textDim hover:text-studio-text hover:bg-studio-hover rounded"
                    title="重命名 (Rename Page)"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>

                  {!isHome && (
                    confirmDeletePath === file.path ? (
                      <div className="flex items-center gap-1 bg-rose-500/20 px-1.5 py-0.5 rounded border border-rose-500/40">
                        <span className="text-4xs text-rose-300">删?</span>
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            await deletePage(file.path);
                            setConfirmDeletePath(null);
                          }}
                          className="text-4xs text-rose-400 font-bold hover:underline"
                        >
                          是
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeletePath(null);
                          }}
                          className="text-4xs text-studio-textDim hover:text-white"
                        >
                          否
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeletePath(file.path);
                        }}
                        className="p-1 text-studio-textDim hover:text-rose-400 hover:bg-studio-hover rounded"
                        title="删除页面 (Delete Page)"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
