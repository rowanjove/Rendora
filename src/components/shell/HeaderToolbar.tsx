import React, { useState } from 'react';
import { useEditorStore, BREAKPOINTS } from '../../store/editorStore';
import { NativeAdapter } from '../../adapter/nativeAdapter';
import {
  Monitor,
  Laptop,
  Tablet,
  Smartphone,
  Undo2,
  Redo2,
  Code2,
  FolderOpen,
  Download,
  Save,
  Play,
  MousePointer,
  Move,
  Eye,
  FileCode2,
  Sparkles,
  Search,
  AlertCircle,
  Sun,
  Moon,
  Printer,
  ChevronDown,
  ShieldCheck,
  Settings,
} from 'lucide-react';

export const HeaderToolbar: React.FC = () => {
  const {
    projectName,
    isDirty,
    theme,
    setTheme,
    isAutoFit,
    setIsAutoFit,
    setSettingsModalOpen,
    activeBreakpoint,
    setActiveBreakpoint,
    activeMediaSimulation,
    setActiveMediaSimulation,
    mode,
    setMode,
    zoom,
    setZoom,
    canUndo,
    canRedo,
    undo,
    redo,
    isCodeDrawerOpen,
    setCodeDrawerOpen,
    loadSampleProject,
    loadFiles,
    saveProject,
    exportZip,
    externalChangeNotice,
    setExternalNotice,
    setCommandPaletteOpen,
    isRecentProjectsOpen,
    setRecentProjectsOpen,
    setAiModalOpen,
    setAboutModalOpen,
    setConflictState,
    vfs,
    activePage,
    setActivePage,
    projectRootPath,
  } = useEditorStore();

  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const handleSaveProject = async () => {
    try {
      const ok = await saveProject();
      if (ok) {
        setSaveStatus('保存成功！文件已成功写回磁盘。');
      } else {
        setSaveStatus('保存未完成或已取消。');
      }
    } catch (e: any) {
      setSaveStatus(`保存失败: ${e?.message || e}`);
    }
    setTimeout(() => setSaveStatus(null), 2500);
  };

  const handleResolveExternalChange = async () => {
    if (!externalChangeNotice) return;
    const filePath = externalChangeNotice.file;
    const file = vfs.getFile(filePath);

    if (NativeAdapter.isTauri()) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const fullPath = projectRootPath
          ? `${projectRootPath}/${filePath}`.replace(/\\/g, '/')
          : filePath;
        const diskContent: string = await invoke('read_file_content', { filePath: fullPath });
        if (file && file.isDirty) {
          // 本地有未保存修改，唤出冲突对比抽屉 (PRD 106 节)
          setConflictState({
            isOpen: true,
            filePath,
            diskContent,
            localContent: file.content,
          });
          return;
        } else {
          vfs.setFile(filePath, diskContent);
          setActivePage(activePage);
          setExternalNotice(null);
          return;
        }
      } catch (err) {
        console.error('Failed to read external modified file:', err);
      }
    }

    if (file && file.isDirty) {
      setConflictState({
        isOpen: true,
        filePath,
        diskContent: file.originalContent || '/* External updated version */',
        localContent: file.content,
      });
    } else {
      setExternalNotice(null);
      setActivePage(activePage);
    }
  };

  const handleOpenFolder = async () => {
    const { folderPath, files } = await NativeAdapter.selectAndReadFolder();
    if (files.length > 0) {
      const folderName = folderPath?.split(/[/\\]/).pop() || 'Imported Website';
      loadFiles(folderName, files, folderPath);
    }
  };

  const handleOpenZip = async () => {
    const files = await NativeAdapter.selectAndReadZip();
    if (files.length > 0) {
      loadFiles('Imported ZIP Project', files);
    }
  };

  const getBreakpointIcon = (icon: string) => {
    switch (icon) {
      case 'monitor':
        return <Monitor className="w-3.5 h-3.5" />;
      case 'laptop':
        return <Laptop className="w-3.5 h-3.5" />;
      case 'tablet':
        return <Tablet className="w-3.5 h-3.5" />;
      case 'smartphone':
        return <Smartphone className="w-3.5 h-3.5" />;
      default:
        return <Monitor className="w-3.5 h-3.5" />;
    }
  };

  return (
    <header className="h-11 border-b border-studio-border bg-studio-panel flex items-center justify-between px-2.5 shrink-0 z-30 select-none min-w-0 w-full overflow-hidden">
      {/* Left: App Logo, Project Name, File Actions */}
      <div className="flex items-center gap-1.5 shrink-0 min-w-0">
        <div
          onClick={() => setAboutModalOpen(true)}
          className="flex items-center pr-2.5 border-r border-studio-border cursor-pointer hover:opacity-85 transition-opacity shrink-0"
          title="关于 Rendora 与商业授权"
        >
          <img src="/favicon.png" className="w-6 h-6 rounded-md shadow-xs object-contain" alt="Rendora" />
        </div>

        {/* Project Name & Dirty Dot */}
        <div
          onClick={() => setRecentProjectsOpen(true)}
          className="flex items-center gap-1.5 px-2 py-1 rounded hover:bg-studio-surface cursor-pointer transition-colors group shrink-0"
          title="点击查看最近打开的工程项目看板"
        >
          <span className="text-xs font-medium text-studio-text truncate max-w-[90px] md:max-w-[130px] group-hover:text-studio-accent transition-colors">
            {projectName}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-studio-textDim group-hover:text-studio-text transition-colors" />
          {isDirty && (
            <span
              className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"
              title="有未保存的修改"
            />
          )}
        </div>

        {/* Project IO Action Buttons */}
        <div className="flex items-center gap-0.5 ml-0.5 shrink-0">
          <button
            onClick={handleOpenFolder}
            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-studio-text hover:bg-studio-hover rounded transition-colors whitespace-nowrap shrink-0"
            title="打开本地文件夹 (Tauri / Web)"
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden 2xl:inline">打开文件夹</span>
          </button>

          <button
            onClick={handleOpenZip}
            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-studio-text hover:bg-studio-hover rounded transition-colors whitespace-nowrap shrink-0"
            title="导入 ZIP 网站包"
          >
            <FileCode2 className="w-3.5 h-3.5 text-sky-500" />
            <span className="hidden 2xl:inline">导入 ZIP</span>
          </button>

          <button
            onClick={loadSampleProject}
            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-studio-text hover:bg-studio-hover rounded transition-colors whitespace-nowrap shrink-0"
            title="载入官方技术官网样例"
          >
            <Sparkles className="w-3.5 h-3.5 text-studio-accent" />
            <span className="hidden 2xl:inline">重载样板</span>
          </button>
        </div>
      </div>

      {/* Center: Device Breakpoints & Canvas Zoom */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Breakpoints Group */}
        <div className="flex items-center bg-studio-surface border border-studio-border rounded p-0.5 shrink-0">
          {BREAKPOINTS.map((bp) => {
            const isActive = activeBreakpoint.id === bp.id;
            return (
              <button
                key={bp.id}
                onClick={() => setActiveBreakpoint(bp)}
                className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-studio-panel text-studio-text font-semibold shadow-sm border border-studio-border'
                    : 'text-studio-textMuted hover:text-studio-text'
                }`}
                title={`${bp.name} (${bp.width}px)`}
              >
                {getBreakpointIcon(bp.icon)}
                <span className="hidden xl:inline font-mono text-xs">{bp.width}</span>
              </button>
            );
          })}
        </div>

        {/* Non-width Media Query Simulation */}
        <div className="hidden 2xl:flex items-center bg-studio-surface border border-studio-border rounded p-0.5" title="媒体特性仿真：切换浅色/暗黑/打印媒体环境">
          <button
            onClick={() => setActiveMediaSimulation('none')}
            className={`p-1 rounded transition-colors ${
              activeMediaSimulation === 'none'
                ? 'bg-studio-panel text-amber-500 shadow-sm'
                : 'text-studio-textDim hover:text-studio-text'
            }`}
            title="浅色 / 默认系统环境"
          >
            <Sun className="w-3 h-3" />
          </button>
          <button
            onClick={() => setActiveMediaSimulation('dark')}
            className={`p-1 rounded transition-colors ${
              activeMediaSimulation === 'dark'
                ? 'bg-studio-panel text-indigo-400 shadow-sm'
                : 'text-studio-textDim hover:text-studio-text'
            }`}
            title="仿真暗黑模式 (@media prefers-color-scheme: dark)"
          >
            <Moon className="w-3 h-3" />
          </button>
          <button
            onClick={() => setActiveMediaSimulation('print')}
            className={`p-1 rounded transition-colors ${
              activeMediaSimulation === 'print'
                ? 'bg-studio-panel text-emerald-500 shadow-sm'
                : 'text-studio-textDim hover:text-studio-text'
            }`}
            title="仿真打印模式 (@media print)"
          >
            <Printer className="w-3 h-3" />
          </button>
        </div>

        {/* Zoom Selector with Auto-Fit */}
        <div className="flex items-center gap-1 shrink-0">
          <select
            value={isAutoFit ? 'fit' : zoom}
            onChange={(e) => {
              if (e.target.value === 'fit') {
                setIsAutoFit(true);
              } else {
                setZoom(parseFloat(e.target.value));
              }
            }}
            className="bg-studio-surface text-studio-text font-mono text-2xs h-7 px-2 border border-studio-border rounded hover:border-studio-hover focus:outline-none cursor-pointer"
            title="画布缩放比例 (支持窗口自适应与固定比例)"
          >
            <option value="fit">自适应 (Fit)</option>
            <option value={0.5}>50%</option>
            <option value={0.75}>75%</option>
            <option value={1}>100%</option>
            <option value={1.25}>125%</option>
            <option value={1.5}>150%</option>
          </select>
        </div>

        {/* External File Change Banner */}
        {externalChangeNotice && (
          <div className="hidden lg:flex items-center gap-1 px-2 py-0.5 bg-amber-500/10 border border-amber-500/30 rounded text-amber-500 text-2xs animate-pulse">
            <AlertCircle className="w-3 h-3 text-amber-500 shrink-0" />
            <span className="max-w-[110px] truncate font-mono text-[11px]">
              {externalChangeNotice.file.split(/[/\\]/).pop()} 外部修改
            </span>
            <button
              onClick={handleResolveExternalChange}
              className="underline hover:text-studio-text font-medium ml-0.5 cursor-pointer text-amber-600"
              title="查看外部变动并裁决冲突"
            >
              对比
            </button>
            <button
              onClick={() => setExternalNotice(null)}
              className="text-amber-500/60 hover:text-amber-600 ml-0.5 cursor-pointer"
              title="忽略"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {/* Right: Mode Switch, Command Palette, Undo/Redo, Save & Code Drawer, Settings */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* 响应式巡检 */}
        <button
          onClick={() => setAiModalOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-studio-surface hover:bg-studio-hover text-studio-text border border-studio-border hover:border-studio-accent/50 rounded text-xs font-medium transition-all shadow-sm group whitespace-nowrap shrink-0 cursor-pointer"
          title="打开移动端自适应排版巡检与设计系统预设"
        >
          <Sparkles className="w-3.5 h-3.5 text-studio-accent group-hover:rotate-12 transition-transform" />
          <span className="hidden xl:inline">响应式诊断</span>
        </button>

        {/* Command Palette Trigger */}
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="hidden 2xl:flex items-center gap-2 px-2.5 py-1 bg-studio-surface border border-studio-border hover:border-studio-hover rounded text-xs text-studio-textMuted hover:text-studio-text transition-colors whitespace-nowrap shrink-0"
          title="打开快捷命令面板 (Ctrl+K)"
        >
          <Search className="w-3.5 h-3.5 text-studio-textDim" />
          <span className="text-xs">命令...</span>
          <kbd className="px-1.5 py-0.5 rounded bg-studio-panel border border-studio-border text-[10px] font-mono text-studio-textMuted">
            Ctrl+K
          </kbd>
        </button>

        {/* Editor Mode Control */}
        <div className="flex items-center bg-studio-surface border border-studio-border rounded p-0.5 shrink-0">
          <button
            onClick={() => setMode('layout')}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'layout'
                ? 'bg-studio-panel text-studio-text font-semibold shadow-sm border border-studio-border'
                : 'text-studio-textMuted hover:text-studio-text'
            }`}
            title="流式布局模式：按 DOM/Flex/Grid 规则编辑"
          >
            <MousePointer className="w-3.5 h-3.5" />
            <span className="hidden 2xl:inline">Layout</span>
          </button>

          <button
            onClick={() => setMode('transform')}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'transform'
                ? 'bg-studio-panel text-studio-text font-semibold shadow-sm border border-studio-border'
                : 'text-studio-textMuted hover:text-studio-text'
            }`}
            title="自由变换模式：Figma 风格自由定位与缩放"
          >
            <Move className="w-3.5 h-3.5" />
            <span className="hidden 2xl:inline">Transform</span>
          </button>

          <button
            onClick={() => setMode('interact')}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'interact'
                ? 'bg-studio-panel text-studio-text font-semibold shadow-sm border border-studio-border'
                : 'text-studio-textMuted hover:text-studio-text'
            }`}
            title="网页交互模式：允许正常点击菜单、下拉与触发脚本"
          >
            <Play className="w-3.5 h-3.5 text-emerald-500" />
            <span className="hidden 2xl:inline">Interact</span>
          </button>

          <button
            onClick={() => setMode('preview')}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'preview'
                ? 'bg-studio-panel text-studio-text font-semibold shadow-sm border border-studio-border'
                : 'text-studio-textMuted hover:text-studio-text'
            }`}
            title="干净预览模式：隐藏全部高亮选框与辅助标尺"
          >
            <Eye className="w-3.5 h-3.5 text-sky-500" />
            <span className="hidden 2xl:inline">Preview</span>
          </button>
        </div>

        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5 border-l border-studio-border pl-1.5 shrink-0">
          <button
            onClick={() => undo()}
            disabled={!canUndo}
            className={`p-1.5 rounded transition-colors shrink-0 ${
              canUndo
                ? 'text-studio-text hover:bg-studio-hover cursor-pointer'
                : 'text-studio-textDim cursor-not-allowed opacity-40'
            }`}
            title="撤销 (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => redo()}
            disabled={!canRedo}
            className={`p-1.5 rounded transition-colors shrink-0 ${
              canRedo
                ? 'text-studio-text hover:bg-studio-hover cursor-pointer'
                : 'text-studio-textDim cursor-not-allowed opacity-40'
            }`}
            title="重做 (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Save / Export ZIP / Drawer */}
        <div className="flex items-center gap-1 border-l border-studio-border pl-1.5 relative shrink-0">
          {saveStatus && (
            <div className="absolute right-0 -bottom-8 whitespace-nowrap bg-studio-surface border border-studio-accent text-studio-text px-2.5 py-1 rounded text-xs font-mono shadow-lg animate-fadeIn z-50">
              {saveStatus}
            </div>
          )}

          <button
            onClick={handleSaveProject}
            disabled={!isDirty}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isDirty
                ? 'bg-studio-accent text-white hover:bg-studio-accentHover shadow-sm'
                : 'bg-studio-surface text-studio-textDim border border-studio-border hover:bg-studio-hover'
            }`}
            title="保存修改到本地磁盘 (Ctrl+S)"
          >
            <Save className="w-3.5 h-3.5" />
            <span>保存</span>
          </button>

          <button
            onClick={exportZip}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-studio-surface border border-studio-border hover:border-studio-hover rounded text-xs font-medium text-studio-text transition-colors whitespace-nowrap shrink-0"
            title="导出全部修改为整站 ZIP 压缩包"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">导出 ZIP</span>
          </button>

          <button
            onClick={() => setCodeDrawerOpen(!isCodeDrawerOpen)}
            className={`p-1.5 rounded border transition-colors shrink-0 ${
              isCodeDrawerOpen
                ? 'bg-studio-accent/20 border-studio-accent text-studio-accent'
                : 'bg-studio-surface border-studio-border text-studio-textMuted hover:text-studio-text'
            }`}
            title="切换代码查看器与 Git Diff 抽屉"
          >
            <Code2 className="w-3.5 h-3.5" />
          </button>

          {/* Quick Theme Toggle */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-1.5 rounded border border-studio-border bg-studio-surface text-studio-textMuted hover:text-studio-text hover:border-studio-hover transition-colors shrink-0 cursor-pointer"
            title={`当前为${theme === 'dark' ? '暗黑' : '明亮'}模式，点击快速切换`}
          >
            {theme === 'dark' ? (
              <Moon className="w-3.5 h-3.5 text-indigo-400" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-500" />
            )}
          </button>

          {/* Settings Modal Button */}
          <button
            onClick={() => setSettingsModalOpen(true)}
            className="p-1.5 rounded border border-studio-border bg-studio-surface text-studio-textMuted hover:text-studio-text hover:border-studio-hover transition-colors shrink-0 cursor-pointer"
            title="软件外观与系统偏好设置"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setAboutModalOpen(true)}
            className="p-1.5 rounded border border-studio-border bg-studio-surface text-studio-textMuted hover:text-studio-text hover:border-studio-hover transition-colors shrink-0 cursor-pointer"
            title="关于 Rendora 与商业授权"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
          </button>
        </div>
      </div>
    </header>
  );
};
