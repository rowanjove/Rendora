import React, { useState, useEffect, useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { FileDropHandler } from '../../adapter/fileDropHandler';
import { UploadCloud, FileCode, FolderArchive, Sparkles, CheckCircle2 } from 'lucide-react';

export const DropZoneOverlay: React.FC = () => {
  const { importDroppedFiles } = useEditorStore();
  const [isDragging, setIsDragging] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const dragCounter = useRef(0);
  const toastTimeoutRef = useRef<any>(null);

  useEffect(() => {
    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      dragCounter.current += 1;
      if (e.dataTransfer && e.dataTransfer.types.includes('Files')) {
        setIsDragging(true);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'copy';
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounter.current -= 1;
      if (dragCounter.current <= 0) {
        dragCounter.current = 0;
        setIsDragging(false);
      }
    };

    const handleDrop = async (e: DragEvent) => {
      e.preventDefault();
      dragCounter.current = 0;
      setIsDragging(false);

      if (!e.dataTransfer) return;

      try {
        const result = await FileDropHandler.processDroppedData(e.dataTransfer);
        if (result && result.files.length > 0) {
          importDroppedFiles(result.projectName, result.files, result.rootPath);

          if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
          const htmlCount = result.files.filter((f) => f.path.endsWith('.html') || f.path.endsWith('.htm')).length;
          setToastMessage(
            `已成功导入 ${result.files.length} 个文件${htmlCount > 0 ? ` (包含 ${htmlCount} 个 HTML 页面)` : ''}！`
          );
          toastTimeoutRef.current = setTimeout(() => {
            setToastMessage(null);
          }, 3500);
        }
      } catch (err) {
        console.error('Failed to import dropped files:', err);
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, [importDroppedFiles]);

  return (
    <>
      {/* 拖拽进入高能视效遮罩 */}
      {isDragging && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/75 backdrop-blur-md p-8 pointer-events-none animate-fadeIn select-none">
          <div className="w-full max-w-xl border-2 border-dashed border-studio-accent rounded-3xl p-10 flex flex-col items-center justify-center text-center bg-studio-panel/90 shadow-2xl space-y-4">
            <div className="w-20 h-20 rounded-2xl bg-studio-accent/20 flex items-center justify-center text-studio-accent shadow-inner animate-bounce">
              <UploadCloud className="w-10 h-10" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xl font-bold text-studio-text tracking-wide flex items-center justify-center gap-2">
                <span>松开鼠标立即导入网页文件</span>
                <Sparkles className="w-5 h-5 text-amber-400" />
              </h3>
              <p className="text-xs text-studio-textMuted max-w-md leading-relaxed">
                支持单页 HTML、多页面工程、CSS 样式表、静态素材资源、ZIP 压缩包或完整项目目录
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <span className="px-2.5 py-1 rounded-md bg-studio-surface border border-studio-border text-3xs font-mono text-studio-text flex items-center gap-1">
                <FileCode className="w-3 h-3 text-emerald-400" />
                .html / .htm
              </span>
              <span className="px-2.5 py-1 rounded-md bg-studio-surface border border-studio-border text-3xs font-mono text-studio-text flex items-center gap-1">
                <FileCode className="w-3 h-3 text-sky-400" />
                .css / .js
              </span>
              <span className="px-2.5 py-1 rounded-md bg-studio-surface border border-studio-border text-3xs font-mono text-studio-text flex items-center gap-1">
                <FolderArchive className="w-3 h-3 text-amber-400" />
                .zip / 目录
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 导入成功轻量吐司浮条 */}
      {toastMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-90 px-4 py-2 bg-emerald-600/95 dark:bg-emerald-700/95 text-white rounded-full shadow-xl flex items-center gap-2 text-xs font-medium animate-fadeIn backdrop-blur-sm pointer-events-none">
          <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
};
