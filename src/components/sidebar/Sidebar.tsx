import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { LayersPanel } from './LayersPanel';
import { PagesPanel } from './PagesPanel';
import { FilesPanel } from './FilesPanel';
import { AssetsPanel } from './AssetsPanel';
import { VariablesPanel } from './VariablesPanel';
import { SymbolsPanel } from './SymbolsPanel';
import { HistoryPanel } from './HistoryPanel';
import { GlobalStylesPanel } from './GlobalStylesPanel';
import { Layers, FileCode, FolderGit2, Image, Sliders, Component, History, Globe } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { activeSidebarTab, setActiveSidebarTab } = useEditorStore();

  const tabs = [
    { id: 'layers', name: '图层', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'pages', name: '页面', icon: <FileCode className="w-3.5 h-3.5" /> },
    { id: 'globals', name: '基准', icon: <Globe className="w-3.5 h-3.5" /> },
    { id: 'variables', name: '变量', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'symbols', name: '组件', icon: <Component className="w-3.5 h-3.5" /> },
    { id: 'history', name: '历史', icon: <History className="w-3.5 h-3.5" /> },
    { id: 'assets', name: '资源', icon: <Image className="w-3.5 h-3.5" /> },
    { id: 'files', name: '文件', icon: <FolderGit2 className="w-3.5 h-3.5" /> },
  ] as const;

  return (
    <aside className="w-64 border-r border-studio-border bg-studio-panel flex flex-col shrink-0 select-none z-20 h-full">
      {/* Sidebar Nav Tabs (4x2 高清双排导航) */}
      <div className="grid grid-cols-4 gap-1 border-b border-studio-border bg-studio-panel/90 p-1.5 shrink-0">
        {tabs.map((tab) => {
          const isActive = activeSidebarTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSidebarTab(tab.id)}
              title={tab.name}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-1 rounded text-xs font-medium transition-all select-none ${
                isActive
                  ? 'bg-studio-surface text-studio-accent font-semibold border border-studio-border shadow-sm'
                  : 'text-studio-textMuted hover:text-studio-text hover:bg-studio-hover'
              }`}
            >
              {tab.icon}
              <span className="whitespace-nowrap">{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="flex-1 overflow-hidden">
        {activeSidebarTab === 'layers' && <LayersPanel />}
        {activeSidebarTab === 'pages' && <PagesPanel />}
        {activeSidebarTab === 'globals' && <GlobalStylesPanel />}
        {activeSidebarTab === 'variables' && <VariablesPanel />}
        {activeSidebarTab === 'symbols' && <SymbolsPanel />}
        {activeSidebarTab === 'history' && <HistoryPanel />}
        {activeSidebarTab === 'assets' && <AssetsPanel />}
        {activeSidebarTab === 'files' && <FilesPanel />}
      </div>
    </aside>
  );
};
