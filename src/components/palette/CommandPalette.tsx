import React, { useState, useEffect, useRef } from 'react';
import { useEditorStore, BREAKPOINTS } from '../../store/editorStore';
import {
  Search,
  Monitor,
  Laptop,
  Tablet,
  Smartphone,
  FileCode,
  Download,
  Save,
  Undo,
  Redo,
  Sparkles,
  MousePointer,
  Move,
  Play,
  Eye,
  Box,
  FolderGit2,
  Sun,
  Moon,
  Settings,
  Maximize2,
} from 'lucide-react';

export const CommandPalette: React.FC = () => {
  const {
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    setRecentProjectsOpen,
    vfs,
    setActivePage,
    setActiveBreakpoint,
    setMode,
    saveProject,
    exportZip,
    undo,
    redo,
    loadSampleProject,
    nodes,
    selectNode,
    setTheme,
    isAutoFit,
    setIsAutoFit,
    setSettingsModalOpen,
  } = useEditorStore();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isCommandPaletteOpen]);

  if (!isCommandPaletteOpen) return null;

  // 整理可选命令列表
  const allCommands: Array<{
    id: string;
    title: string;
    category: '页面' | '设备断点' | '编辑模式' | '项目' | 'DOM节点' | '系统外观' | '画布缩放';
    icon: React.ReactNode;
    action: () => void;
  }> = [
    // 页面
    ...vfs.getHtmlFiles().map((f) => ({
      id: `page_${f.path}`,
      title: `跳转页面: ${f.name}`,
      category: '页面' as const,
      icon: <FileCode className="w-3.5 h-3.5 text-amber-400" />,
      action: () => setActivePage(f.path),
    })),

    // 设备断点
    ...BREAKPOINTS.map((bp) => ({
      id: `bp_${bp.id}`,
      title: `切换断点: ${bp.name} (${bp.width}px)`,
      category: '设备断点' as const,
      icon:
        bp.icon === 'monitor' ? (
          <Monitor className="w-3.5 h-3.5" />
        ) : bp.icon === 'laptop' ? (
          <Laptop className="w-3.5 h-3.5" />
        ) : bp.icon === 'tablet' ? (
          <Tablet className="w-3.5 h-3.5" />
        ) : (
          <Smartphone className="w-3.5 h-3.5" />
        ),
      action: () => setActiveBreakpoint(bp),
    })),

    // 编辑模式
    {
      id: 'mode_layout',
      title: '切换模式: 流式布局模式 (Layout)',
      category: '编辑模式',
      icon: <MousePointer className="w-3.5 h-3.5 text-sky-400" />,
      action: () => setMode('layout'),
    },
    {
      id: 'mode_transform',
      title: '切换模式: 自由变换模式 (Transform)',
      category: '编辑模式',
      icon: <Move className="w-3.5 h-3.5 text-violet-400" />,
      action: () => setMode('transform'),
    },
    {
      id: 'mode_interact',
      title: '切换模式: 网页交互模式 (Interact)',
      category: '编辑模式',
      icon: <Play className="w-3.5 h-3.5 text-emerald-400" />,
      action: () => setMode('interact'),
    },
    {
      id: 'mode_preview',
      title: '切换模式: 干净预览模式 (Preview)',
      category: '编辑模式',
      icon: <Eye className="w-3.5 h-3.5 text-studio-textMuted" />,
      action: () => setMode('preview'),
    },

    // 动作
    {
      id: 'act_save',
      title: '保存修改到磁盘 (Ctrl+S)',
      category: '项目',
      icon: <Save className="w-3.5 h-3.5 text-emerald-400" />,
      action: () => saveProject(),
    },
    {
      id: 'act_export',
      title: '导出整站为 ZIP 压缩包',
      category: '项目',
      icon: <Download className="w-3.5 h-3.5 text-sky-400" />,
      action: () => exportZip(),
    },
    {
      id: 'act_undo',
      title: '撤销上一步操作 (Ctrl+Z)',
      category: '项目',
      icon: <Undo className="w-3.5 h-3.5" />,
      action: () => undo(),
    },
    {
      id: 'act_redo',
      title: '重做下一步操作 (Ctrl+Shift+Z)',
      category: '项目',
      icon: <Redo className="w-3.5 h-3.5" />,
      action: () => redo(),
    },
    {
      id: 'proj_recent',
      title: '打开最近工程项目看板 (Recent Projects)',
      category: '项目',
      icon: <FolderGit2 className="w-3.5 h-3.5 text-studio-accent" />,
      action: () => setRecentProjectsOpen(true),
    },
    {
      id: 'act_sample',
      title: '重载官方技术官网样板工程',
      category: '项目',
      icon: <Sparkles className="w-3.5 h-3.5 text-studio-accent" />,
      action: () => loadSampleProject(),
    },

    // 系统外观与偏好
    {
      id: 'theme_light',
      title: '切换外观: 明亮模式 (Light Mode - 默认)',
      category: '系统外观',
      icon: <Sun className="w-3.5 h-3.5 text-amber-500" />,
      action: () => setTheme('light'),
    },
    {
      id: 'theme_dark',
      title: '切换外观: 暗黑模式 (Dark Mode)',
      category: '系统外观',
      icon: <Moon className="w-3.5 h-3.5 text-indigo-400" />,
      action: () => setTheme('dark'),
    },
    {
      id: 'canvas_autofit',
      title: '画布视口: 切换智能自适应比例 (Auto-Fit)',
      category: '画布缩放',
      icon: <Maximize2 className="w-3.5 h-3.5 text-studio-accent" />,
      action: () => setIsAutoFit(!isAutoFit),
    },
    {
      id: 'open_settings',
      title: '打开软件偏好设置 (Settings)',
      category: '系统外观',
      icon: <Settings className="w-3.5 h-3.5 text-studio-textMuted" />,
      action: () => setSettingsModalOpen(true),
    },
  ];

  // 搜索过滤
  const filtered = allCommands.filter((cmd) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return cmd.title.toLowerCase().includes(q) || cmd.category.toLowerCase().includes(q);
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % Math.max(1, filtered.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        filtered[selectedIndex].action();
        setCommandPaletteOpen(false);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setCommandPaletteOpen(false);
    }
  };

  return (
    <div
      onClick={() => setCommandPaletteOpen(false)}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-24 select-none animate-in fade-in duration-100"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[560px] bg-studio-panel border border-studio-border rounded-lg shadow-2xl overflow-hidden flex flex-col font-sans"
      >
        {/* Search Header */}
        <div className="flex items-center px-3 py-2.5 border-b border-studio-border gap-2.5 bg-studio-surface/50">
          <Search className="w-4 h-4 text-studio-textDim shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="搜索命令、页面、断点或执行操作..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-xs text-studio-text placeholder:text-studio-textDim focus:outline-none font-medium"
          />
          <span className="text-3xs font-mono px-1.5 py-0.5 rounded bg-studio-surface border border-studio-border text-studio-textDim uppercase">
            ESC
          </span>
        </div>

        {/* Command List */}
        <div className="max-h-80 overflow-y-auto p-1.5 flex flex-col gap-0.5">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-studio-textDim">
              未找到匹配的命令或项目
            </div>
          ) : (
            filtered.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={cmd.id}
                  onClick={() => {
                    cmd.action();
                    setCommandPaletteOpen(false);
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between px-3 py-2 rounded text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-studio-accent text-white font-medium shadow-sm'
                      : 'text-studio-textMuted hover:bg-studio-surface hover:text-studio-text'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {cmd.icon}
                    <span className="font-mono text-2xs">{cmd.title}</span>
                  </div>

                  <span
                    className={`text-3xs font-mono uppercase px-1.5 py-0.5 rounded ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-studio-surface border border-studio-border text-studio-textDim'
                    }`}
                  >
                    {cmd.category}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
