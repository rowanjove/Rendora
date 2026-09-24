import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, Download, RefreshCw, FileCode, CheckCircle2 } from 'lucide-react';
import { useEditorStore } from '../../store/editorStore';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  isExporting: boolean;
  exportSuccess: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    isExporting: false,
    exportSuccess: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in Studio UI:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleEmergencyExport = async () => {
    this.setState({ isExporting: true, exportSuccess: false });
    try {
      const vfs = useEditorStore.getState().vfs;
      const projectName = useEditorStore.getState().projectName || 'recovered-project';
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

      let downloadBlob: Blob;
      let fileName: string;

      try {
        downloadBlob = await vfs.exportZip();
        fileName = `${projectName}-crash-dump-${timestamp}.zip`;
      } catch (zipErr) {
        console.warn('Zip export failed during crash recovery, falling back to JSON dump:', zipErr);
        const dumpData = Array.from(vfs.getAllFiles().values()).map((f) => ({
          path: f.path,
          name: f.name,
          content: f.content,
          isBinary: f.isBinary,
        }));
        downloadBlob = new Blob([JSON.stringify(dumpData, null, 2)], {
          type: 'application/json',
        });
        fileName = `${projectName}-emergency-backup-${timestamp}.json`;
      }

      const url = URL.createObjectURL(downloadBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      this.setState({ isExporting: false, exportSuccess: true });
    } catch (err) {
      console.error('Emergency dump failed:', err);
      alert('紧急数据备份失败，请在控制台 (F12) 中查看错误');
      this.setState({ isExporting: false });
    }
  };

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, exportSuccess: false });
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      const { error, errorInfo, isExporting, exportSuccess } = this.state;

      return (
        <div className="min-h-screen w-screen bg-[#0f1117] text-gray-200 flex items-center justify-center p-6 select-text">
          <div className="max-w-2xl w-full bg-[#181a24] border border-red-500/30 rounded-xl p-8 shadow-2xl space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-red-500/10 text-red-400 rounded-lg shrink-0">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h1 className="text-xl font-bold text-white tracking-wide">
                  工作区运行时异常 (Crash Safeguard)
                </h1>
                <p className="text-sm text-gray-400 leading-relaxed">
                  前端编辑器渲染引擎捕获到未处理的异常。为防止数据丢失，容灾机制已保护当前内存中的工程文件状态。
                </p>
              </div>
            </div>

            <div className="p-4 bg-black/40 border border-gray-800 rounded-lg text-xs font-mono space-y-2 max-h-56 overflow-y-auto">
              <div className="text-red-400 font-semibold">{error?.name}: {error?.message}</div>
              {error?.stack && (
                <div className="text-gray-500 whitespace-pre-wrap leading-tight">{error.stack}</div>
              )}
              {errorInfo?.componentStack && (
                <div className="text-gray-600 border-t border-gray-800 pt-2 whitespace-pre-wrap">
                  {errorInfo.componentStack}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={this.handleEmergencyExport}
                  disabled={isExporting}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    exportSuccess
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-600/20'
                  }`}
                >
                  {exportSuccess ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      工程快照已导出
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      {isExporting ? '正在打包快照...' : '一键导出紧急工程快照 (ZIP)'}
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={this.handleReset}
                  className="flex items-center gap-1.5 px-3 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm rounded-lg transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  尝试恢复
                </button>
                <button
                  onClick={this.handleReload}
                  className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded-lg transition-colors"
                >
                  重新载入应用
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
