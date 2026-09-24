import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import { FileCode, FileType, FileText, Image, File } from 'lucide-react';

export const FilesPanel: React.FC = () => {
  const { vfs, setActivePage, setCodeDrawerOpen, setCodeTab } = useEditorStore();
  const allFiles = vfs.getAllFiles();

  const getFileIcon = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'html':
      case 'htm':
        return <FileCode className="w-3.5 h-3.5 text-amber-400" />;
      case 'css':
        return <FileType className="w-3.5 h-3.5 text-sky-400" />;
      case 'js':
      case 'ts':
        return <FileText className="w-3.5 h-3.5 text-emerald-400" />;
      case 'svg':
      case 'png':
      case 'jpg':
      case 'webp':
        return <Image className="w-3.5 h-3.5 text-violet-400" />;
      default:
        return <File className="w-3.5 h-3.5 text-studio-textDim" />;
    }
  };

  const handleFileClick = (path: string) => {
    if (path.endsWith('.html')) {
      setActivePage(path);
    } else if (path.endsWith('.css')) {
      setCodeTab('css');
      setCodeDrawerOpen(true);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="p-2 border-b border-studio-borderSubtle flex items-center justify-between text-2xs font-semibold text-studio-textDim uppercase tracking-wider">
        <span>工程文件树 ({allFiles.length})</span>
      </div>

      <div className="flex flex-col py-1">
        {allFiles.map((f) => (
          <div
            key={f.path}
            onClick={() => handleFileClick(f.path)}
            className="flex items-center justify-between px-3 h-7 text-xs text-studio-textMuted hover:text-studio-text hover:bg-studio-surface cursor-pointer select-none transition-colors"
          >
            <div className="flex items-center gap-2 truncate">
              {getFileIcon(f.name)}
              <span className="font-mono text-2xs truncate">{f.path}</span>
            </div>

            {f.isDirty && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" title="已修改" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
