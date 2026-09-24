import React, { useEffect } from 'react';
import { useEditorStore } from './store/editorStore';
import { HeaderToolbar } from './components/shell/HeaderToolbar';
import { Sidebar } from './components/sidebar/Sidebar';
import { CanvasViewport } from './components/canvas/CanvasViewport';
import { InspectorPanel } from './components/inspector/InspectorPanel';
import { CodePanel } from './components/code/CodePanel';
import { CommandPalette } from './components/palette/CommandPalette';
import { ConflictDrawer } from './components/drawer/ConflictDrawer';
import { NativeAdapter } from './adapter/nativeAdapter';

import { SettingsModal } from './components/modal/SettingsModal';
import { RecentProjectsModal } from './components/modal/RecentProjectsModal';
import { AiVisualAgentModal } from './components/modal/AiVisualAgentModal';
import { AboutLicenseModal } from './components/modal/AboutLicenseModal';
import { CrossPageSyncModal } from './components/modal/CrossPageSyncModal';
import { DropZoneOverlay } from './components/common/DropZoneOverlay';

export const App: React.FC = () => {
  const {
    init,
    undo,
    redo,
    saveProject,
    mode,
    setMode,
    selectedNodeId,
    nodes,
    selectNode,
    deleteSelectedNode,
    duplicateSelectedNode,
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    isSearchOpen,
    setSearchOpen,
    setExternalNotice,
  } = useEditorStore();

  useEffect(() => {
    init();
  }, [init]);

  // 全局屏蔽系统默认右键上下文菜单 (屏蔽 WebView2 原生浏览器右键)
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    window.addEventListener('contextmenu', handleContextMenu);
    return () => window.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  // 监听本地文件系统外部修改变动并防回环
  useEffect(() => {
    let unlistenFn: (() => void) | null = null;
    NativeAdapter.onExternalFileChanged((payload) => {
      if (
        NativeAdapter.isRecentlySaved(payload.fullPath) ||
        NativeAdapter.isRecentlySaved(payload.path)
      ) {
        return;
      }
      setExternalNotice({
        file: payload.path,
        timestamp: payload.timestamp,
      });
    }).then((unlisten) => {
      unlistenFn = unlisten;
    });

    return () => {
      if (unlistenFn) unlistenFn();
    };
  }, [setExternalNotice]);

  // 全局键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const activeTag = activeEl?.tagName;
      const isInputActive =
        activeTag === 'INPUT' ||
        activeTag === 'TEXTAREA' ||
        Boolean(activeEl?.isContentEditable) ||
        Boolean(activeEl?.closest('.monaco-editor'));

      // Ctrl + F: 唤出画布 DOM 搜索 (PRD 77 节)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setSearchOpen(!isSearchOpen);
        return;
      }

      // Ctrl + K: 唤出全局命令面板
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!isCommandPaletteOpen);
        return;
      }

      // Ctrl + Z / Ctrl + Shift + Z
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }

      // Ctrl + S: 保存
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveProject();
      }

      // Ctrl + D: 复制节点
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && !isInputActive && selectedNodeId) {
        e.preventDefault();
        duplicateSelectedNode();
      }

      // Delete / Backspace: 删除节点
      if ((e.key === 'Delete' || e.key === 'Backspace') && !isInputActive && selectedNodeId) {
        e.preventDefault();
        deleteSelectedNode();
      }

      // P: 切换 Preview 模式
      if (e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey && !isInputActive) {
        e.preventDefault();
        setMode(mode === 'preview' ? 'layout' : 'preview');
      }

      // Esc: 选择父级节点
      if (e.key === 'Escape' && !isInputActive && selectedNodeId) {
        e.preventDefault();
        const currentNode = nodes.get(selectedNodeId);
        if (currentNode && currentNode.parentId) {
          selectNode(currentNode.parentId);
        } else {
          selectNode(null);
        }
      }

      // Enter: 进入第一个子节点 (PRD 17 节)
      if (e.key === 'Enter' && !isInputActive && selectedNodeId) {
        e.preventDefault();
        const currentNode = nodes.get(selectedNodeId);
        if (currentNode && currentNode.childrenIds.length > 0) {
          selectNode(currentNode.childrenIds[0]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, saveProject, mode, setMode, selectedNodeId, nodes, selectNode, deleteSelectedNode, duplicateSelectedNode, isCommandPaletteOpen, setCommandPaletteOpen, isSearchOpen, setSearchOpen]);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-studio-bg text-studio-text select-none font-sans">
      {/* 顶部专业控制栏 */}
      <HeaderToolbar />

      {/* 中部三栏主工作区 */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* 左侧栏：图层 / 页面 / 文件 / 资产 */}
        <Sidebar />

        {/* 中间核心画布与高精度 Overlay */}
        <CanvasViewport />

        {/* 右侧属性检查面板与样式来源追溯 */}
        <InspectorPanel />
      </div>

      {/* 底部代码实时双向同步与 Git 风格 Diff 抽屉 */}
      <CodePanel />

      {/* 全局命令面板 (Ctrl + K) */}
      <CommandPalette />

      {/* 外部修改冲突对比合并抽屉 (PRD 106 节) */}
      <ConflictDrawer />

      {/* 系统外观与画布设置模态框 */}
      <SettingsModal />

      {/* 最近项目管理看板 */}
      <RecentProjectsModal />

      {/* 响应式排版诊断与设计系统预设模态窗 */}
      <AiVisualAgentModal />

      {/* 商业授权与产品关于 */}
      <AboutLicenseModal />

      {/* 跨页面组件批量同步模态框 */}
      <CrossPageSyncModal />

      {/* 网页文件与工程拖拽导入层 */}
      <DropZoneOverlay />
    </div>
  );
};

export default App;
