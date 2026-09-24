import React, { useState, useEffect } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { ProjectStorage, RecentProjectItem } from '../../adapter/projectStorage';
import { NativeAdapter } from '../../adapter/nativeAdapter';
import {
  FolderGit2,
  Clock,
  Trash2,
  FolderOpen,
  FileArchive,
  Search,
  X,
  ExternalLink,
  Sparkles,
  FileCode,
  Files,
} from 'lucide-react';

interface RecentProjectsModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const RecentProjectsModal: React.FC<RecentProjectsModalProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
}) => {
  const { loadSampleProject, loadFiles, isRecentProjectsOpen, setRecentProjectsOpen } = useEditorStore();
  const isOpen = propIsOpen !== undefined ? propIsOpen : isRecentProjectsOpen;
  const onClose = propOnClose !== undefined ? propOnClose : () => setRecentProjectsOpen(false);

  const [projects, setProjects] = useState<RecentProjectItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isOpen) {
      setProjects(ProjectStorage.getRecentProjects());
      setSearchQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.path && p.path.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const formatRelativeTime = (timestamp: number) => {
    const diffSec = Math.floor((Date.now() - timestamp) / 1000);
    if (diffSec < 60) return '刚刚';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} 分钟前`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} 小时前`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 30) return `${diffDay} 天前`;
    return new Date(timestamp).toLocaleDateString();
  };

  const handleOpenProject = async (proj: RecentProjectItem) => {
    if (proj.isNativeDirectory && proj.path && NativeAdapter.isTauri()) {
      try {
        const files = await NativeAdapter.readDirectoryFiles(proj.path);
        if (files.length > 0) {
          loadFiles(proj.name, files, proj.path);
          ProjectStorage.recordProject(proj);
          onClose();
          return;
        }
      } catch (err) {
        console.error('Failed to open native project:', err);
      }
    }

    // 若为默认样例或非 Tauri 环境，重置/切换
    if (proj.name.includes('Sample') || !proj.path) {
      loadSampleProject();
      onClose();
    }
  };

  const handleRemove = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    ProjectStorage.removeProject(id);
    setProjects(ProjectStorage.getRecentProjects());
  };

  const handleClearAll = () => {
    ProjectStorage.clearAll();
    setProjects([]);
  };

  const handleOpenFolderClick = async () => {
    const result = await NativeAdapter.selectAndReadFolder();
    if (result.files.length > 0) {
      const folderName = result.folderPath ? result.folderPath.split(/[\\/]/).pop() || 'Workspace' : 'Workspace';
      loadFiles(folderName, result.files, result.folderPath);
      ProjectStorage.recordProject({
        name: folderName,
        path: result.folderPath,
        fileCount: result.files.length,
        pageCount: result.files.filter((f) => f.name.endsWith('.html')).length,
        isNativeDirectory: true,
      });
      onClose();
    }
  };

  const handleImportZipClick = async () => {
    const files = await NativeAdapter.selectAndReadZip();
    if (files.length > 0) {
      loadFiles('Imported ZIP Project', files);
      ProjectStorage.recordProject({
        name: 'Imported ZIP Project',
        fileCount: files.length,
        pageCount: files.filter((f) => f.name.endsWith('.html')).length,
        isNativeDirectory: false,
      });
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-[#141517] bg-studio-panel border border-studio-border rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] relative z-50 text-studio-text"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部标题栏与搜索 */}
        <div className="p-4 border-b border-studio-border bg-slate-50 dark:bg-[#18191d] bg-studio-surface flex flex-col gap-3 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-studio-accent" />
              <h2 className="text-xs font-semibold text-studio-text tracking-wide">最近工程项目</h2>
              <span className="text-3xs px-1.5 py-0.5 rounded bg-studio-accent/20 text-studio-accent font-mono">
                {projects.length}
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded text-studio-textMuted hover:text-studio-text hover:bg-studio-hover transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 搜索框 */}
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 absolute left-2.5 text-studio-textDim pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索项目名称或路径..."
              className="w-full bg-white dark:bg-[#141517] border border-studio-border rounded-md pl-8 pr-3 py-1.5 text-xs text-studio-text placeholder-studio-textDim focus:outline-none focus:border-studio-accent font-mono transition-colors"
              autoFocus
            />
          </div>
        </div>

        {/* 项目列表 */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 min-h-[220px] bg-white dark:bg-[#141517] bg-studio-panel text-studio-text">
          {filteredProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-studio-textDim gap-2">
              <FolderGit2 className="w-8 h-8 opacity-30" />
              <p className="text-xs">暂无匹配的历史工程记录</p>
              <span className="text-3xs opacity-60">打开本地文件夹或导入 ZIP 工程后将自动记录</span>
            </div>
          ) : (
            filteredProjects.map((proj) => (
              <div
                key={proj.id}
                onClick={() => handleOpenProject(proj)}
                className="group flex items-center justify-between p-2.5 rounded-lg border border-transparent hover:border-studio-borderSubtle hover:bg-studio-surface/80 cursor-pointer transition-all"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-8 h-8 rounded-md bg-studio-surface border border-studio-borderSubtle flex items-center justify-center text-studio-textMuted group-hover:text-studio-accent group-hover:border-studio-accent/40 transition-colors shrink-0">
                    <FolderGit2 className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-studio-text truncate group-hover:text-studio-accent transition-colors">
                        {proj.name}
                      </span>
                      {proj.isNativeDirectory && (
                        <span className="text-4xs px-1 py-0.2 rounded bg-cyan-500/15 text-cyan-400 font-mono">
                          Local Disk
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-3xs text-studio-textDim mt-0.5 truncate font-mono">
                      {proj.path && (
                        <span className="truncate max-w-[280px]" title={proj.path}>
                          {proj.path}
                        </span>
                      )}
                      <span className="flex items-center gap-1 shrink-0">
                        <FileCode className="w-2.5 h-2.5" />
                        {proj.pageCount} 页
                      </span>
                      <span className="flex items-center gap-1 shrink-0">
                        <Files className="w-2.5 h-2.5" />
                        {proj.fileCount} 文件
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-3">
                  <span className="text-3xs text-studio-textDim flex items-center gap-1 font-mono">
                    <Clock className="w-2.5 h-2.5" />
                    {formatRelativeTime(proj.lastOpenedAt)}
                  </span>
                  <button
                    onClick={(e) => handleRemove(e, proj.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-500/20 hover:text-rose-400 text-studio-textDim transition-all"
                    title="从历史记录移除"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 底部功能栏 */}
        <div className="p-3 border-t border-studio-border bg-slate-50 dark:bg-[#18191d] bg-studio-surface flex items-center justify-between text-2xs shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenFolderClick}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-[#202126] border border-studio-border hover:border-studio-accent text-studio-text hover:bg-studio-hover transition-colors font-medium cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
              <span>打开本地目录</span>
            </button>
            <button
              onClick={handleImportZipClick}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-[#202126] border border-studio-border hover:border-studio-accent text-studio-text hover:bg-studio-hover transition-colors font-medium cursor-pointer"
            >
              <FileArchive className="w-3.5 h-3.5 text-blue-500" />
              <span>导入 ZIP 包</span>
            </button>
          </div>

          {projects.length > 0 && (
            <button
              onClick={handleClearAll}
              className="text-3xs text-studio-textDim hover:text-rose-400 transition-colors"
            >
              清空历史记录
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
