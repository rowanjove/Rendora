import React, { useState, useEffect, useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { ProjectVFS } from '../../core/vfs/ProjectVFS';
import Editor, { DiffEditor } from '@monaco-editor/react';
import { X, Maximize2, Minimize2, FileCode, FileType, GitCompare } from 'lucide-react';

export const CodePanel: React.FC = () => {
  const {
    isCodeDrawerOpen,
    setCodeDrawerOpen,
    codeTab,
    setCodeTab,
    vfs,
    activePage,
    updateFileDirectly,
    theme,
  } = useEditorStore();

  const [isMaximized, setIsMaximized] = useState(false);
  const debounceTimerRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const handleEditorChange = (path: string, val: string | undefined) => {
    if (val === undefined) return;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      updateFileDirectly(path, val);
    }, 200);
  };

  const [selectedCssPath, setSelectedCssPath] = useState<string>('');

  if (!isCodeDrawerOpen) return null;

  const currentHtmlFile = vfs.getFile(activePage);
  const currentCssFiles = vfs.getCssFiles();
  const effectiveCssPath = selectedCssPath || currentCssFiles[0]?.path || 'css/style.css';
  const currentCssFile = vfs.getFile(effectiveCssPath);

  // 针对 Diff 视图与源码视图：清洗剥除内部注入的 data-vfs-id 属性，展示纯净源码
  const currentActiveFile = codeTab === 'html' ? currentHtmlFile : currentCssFile;
  const isHtml = currentActiveFile?.path.endsWith('.html') || currentActiveFile?.path.endsWith('.htm');
  const originalCode = isHtml
    ? (currentActiveFile?.originalContent ? ProjectVFS.exportCleanHtml(currentActiveFile.originalContent) : '')
    : (currentActiveFile?.originalContent || '');
  const currentCode = isHtml
    ? (currentActiveFile?.content ? ProjectVFS.exportCleanHtml(currentActiveFile.content) : '')
    : (currentActiveFile?.content || '');

  return (
    <div
      className={`border-t border-studio-border bg-studio-panel flex flex-col z-30 transition-all duration-150 ${
        isMaximized ? 'h-3/4' : 'h-64'
      }`}
    >
      {/* Code Drawer Top Toolbar */}
      <div className="h-8 border-b border-studio-border bg-studio-panel/70 px-3 flex items-center justify-between select-none shrink-0">
        {/* Left: Tab Selectors */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCodeTab('html')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono transition-colors ${
              codeTab === 'html'
                ? 'bg-studio-surface text-white font-semibold border border-white/10 shadow-sm'
                : 'text-studio-textMuted hover:text-white'
            }`}
          >
            <FileCode className="w-3.5 h-3.5 text-amber-400" />
            <span>{currentHtmlFile?.name || 'HTML'}</span>
          </button>

          <button
            onClick={() => setCodeTab('css')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono transition-colors ${
              codeTab === 'css'
                ? 'bg-studio-surface text-white font-semibold border border-white/10 shadow-sm'
                : 'text-studio-textMuted hover:text-white'
            }`}
          >
            <FileType className="w-3.5 h-3.5 text-sky-400" />
            <span>CSS 规则</span>
          </button>

          <button
            onClick={() => setCodeTab('diff')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono transition-colors ${
              codeTab === 'diff'
                ? 'bg-studio-surface text-studio-accent font-semibold border border-white/10 shadow-sm'
                : 'text-studio-textMuted hover:text-white'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5 text-emerald-400" />
            <span>变更 Diff ({vfs.getDirtyFiles().length})</span>
          </button>

          {/* CSS 文件多选下拉 */}
          {codeTab === 'css' && currentCssFiles.length > 1 && (
            <select
              value={effectiveCssPath}
              onChange={(e) => setSelectedCssPath(e.target.value)}
              className="bg-studio-surface border border-studio-border text-studio-text font-mono text-3xs h-6 px-1.5 rounded ml-2 focus:outline-none"
            >
              {currentCssFiles.map((css) => (
                <option key={css.path} value={css.path}>
                  {css.path}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Right: Window Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMaximized(!isMaximized)}
            className="p-1 text-studio-textDim hover:text-studio-text rounded hover:bg-studio-hover"
            title={isMaximized ? '还原' : '最大化'}
          >
            {isMaximized ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            onClick={() => setCodeDrawerOpen(false)}
            className="p-1 text-studio-textDim hover:text-studio-text rounded hover:bg-studio-hover"
            title="收起代码面板"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editor Main Body */}
      <div className="flex-1 overflow-hidden bg-studio-panel">
        {codeTab === 'diff' ? (
          <DiffEditor
            original={originalCode}
            modified={currentCode}
            language={currentActiveFile?.path.endsWith('.css') ? 'css' : 'html'}
            theme={theme === 'dark' ? 'vs-dark' : 'light'}
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 12,
              fontFamily: 'JetBrains Mono, Menlo, monospace',
              scrollBeyondLastLine: false,
              lineNumbers: 'on',
              renderSideBySide: true,
            }}
          />
        ) : codeTab === 'html' ? (
          <Editor
            value={currentHtmlFile?.content ? ProjectVFS.exportCleanHtml(currentHtmlFile.content) : ''}
            language="html"
            theme={theme === 'dark' ? 'vs-dark' : 'light'}
            onChange={(val) => handleEditorChange(activePage, val)}
            options={{
              minimap: { enabled: false },
              fontSize: 12,
              fontFamily: 'JetBrains Mono, Menlo, monospace',
              scrollBeyondLastLine: false,
              lineNumbers: 'on',
              automaticLayout: true,
              tabSize: 2,
            }}
          />
        ) : (
          <Editor
            value={currentCssFile?.content || ''}
            language="css"
            theme={theme === 'dark' ? 'vs-dark' : 'light'}
            onChange={(val) => handleEditorChange(selectedCssPath, val)}
            options={{
              minimap: { enabled: false },
              fontSize: 12,
              fontFamily: 'JetBrains Mono, Menlo, monospace',
              scrollBeyondLastLine: false,
              lineNumbers: 'on',
              automaticLayout: true,
              tabSize: 2,
            }}
          />
        )}
      </div>
    </div>
  );
};
