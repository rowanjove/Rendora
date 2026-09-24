import { VfsFile } from '../core/types';
import JSZip from 'jszip';

export interface NativeFileItem {
  path: string;
  name: string;
  isDir: boolean;
  content?: string;
  blob?: Blob;
  size?: number;
}

export class NativeAdapter {
  /**
   * 判断当前是否运行在 Tauri 桌面原生环境中
   */
  public static isTauri(): boolean {
    return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  }

  /**
   * 打开系统文件夹选择器并递归读取所有文件
   */
  public static async selectAndReadFolder(): Promise<{ folderPath?: string; files: NativeFileItem[] }> {
    if (this.isTauri()) {
      try {
        const { open } = await import('@tauri-apps/plugin-dialog');
        const selected = await open({
          directory: true,
          multiple: false,
          title: '选择网站工程文件夹',
        });

        if (!selected || typeof selected !== 'string') {
          return { files: [] };
        }

        const files = await this.readDirectoryFiles(selected);
        return { folderPath: selected, files };
      } catch (err) {
        console.warn('Tauri open directory failed, falling back to Web Input:', err);
      }
    }

    // Web Fallback: 使用 HTML5 input webkitdirectory
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.webkitdirectory = true;
      (input as any).directory = true;

      input.onchange = async () => {
        const fileList = input.files;
        if (!fileList || fileList.length === 0) {
          resolve({ files: [] });
          return;
        }

        const files: NativeFileItem[] = [];
        for (let i = 0; i < fileList.length; i++) {
          const file = fileList[i];
          const relativePath = file.webkitRelativePath.replace(/^[^/]+\//, '');
          const isBinary = this.isBinaryFile(file.name);

          if (isBinary) {
            files.push({
              path: relativePath,
              name: file.name,
              isDir: false,
              blob: file,
              size: file.size,
            });
          } else {
            const content = await file.text();
            files.push({
              path: relativePath,
              name: file.name,
              isDir: false,
              content,
              size: file.size,
            });
          }
        }

        resolve({ files });
      };

      input.click();
    });
  }

  /**
   * 递归读取指定系统文件夹下的所有文件列表（Tauri 原生环境下供打开与最近工程统一复用）
   */
  public static async readDirectoryFiles(folderPath: string): Promise<NativeFileItem[]> {
    if (!this.isTauri()) return [];

    const { invoke } = await import('@tauri-apps/api/core');
    const entries: Array<{
      path: string;
      relative_path: string;
      name: string;
      is_dir: boolean;
      size: number;
    }> = await invoke('read_directory_recursive', { dirPath: folderPath });

    const files: NativeFileItem[] = [];
    for (const entry of entries) {
      if (entry.is_dir) continue;
      try {
        const isBinary = this.isBinaryFile(entry.name);
        if (isBinary) {
          const base64: string = await invoke('read_file_binary_base64', { filePath: entry.path });
          const byteCharacters = atob(base64);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray]);
          files.push({
            path: entry.relative_path,
            name: entry.name,
            isDir: false,
            blob,
            size: entry.size,
          });
        } else {
          const content: string = await invoke('read_file_content', { filePath: entry.path });
          files.push({
            path: entry.relative_path,
            name: entry.name,
            isDir: false,
            content,
            size: entry.size,
          });
        }
      } catch (e) {
        console.error(`Failed to read file ${entry.path}:`, e);
      }
    }

    return files;
  }

  /**
   * 打开文件夹选择器供用户另存为目标目录
   */
  public static async selectSaveDirectory(): Promise<string | undefined> {
    if (this.isTauri()) {
      try {
        const { open } = await import('@tauri-apps/plugin-dialog');
        const selected = await open({
          directory: true,
          multiple: false,
          title: '选择要保存工程的目标文件夹',
        });
        if (selected && typeof selected === 'string') {
          return selected;
        }
      } catch (e) {
        console.warn('Failed to open directory dialog for save:', e);
      }
    }
    return undefined;
  }

  /**
   * 打开系统文件选择器并读取 ZIP 包
   */
  public static async selectAndReadZip(): Promise<NativeFileItem[]> {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.zip';

      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) {
          resolve([]);
          return;
        }

        try {
          const zip = await JSZip.loadAsync(file);
          const files: NativeFileItem[] = [];

          for (const [path, zipEntry] of Object.entries(zip.files)) {
            if (zipEntry.dir) continue;
            // 忽略 macOS 压缩包隐藏文件
            if (path.includes('__MACOSX') || path.includes('.DS_Store')) continue;

            const cleanPath = path.replace(/^[/\\]+/, '');
            const fileName = cleanPath.split('/').pop() || cleanPath;
            const isBinary = this.isBinaryFile(fileName);

            if (isBinary) {
              const blob = await zipEntry.async('blob');
              files.push({
                path: cleanPath,
                name: fileName,
                isDir: false,
                blob,
              });
            } else {
              const content = await zipEntry.async('string');
              files.push({
                path: cleanPath,
                name: fileName,
                isDir: false,
                content,
              });
            }
          }

          resolve(files);
        } catch (e) {
          console.error('Failed to parse zip file:', e);
          resolve([]);
        }
      };

      input.click();
    });
  }

  /**
   * 将修改写回本地源目录（Desktop 原生模式）
   * 会在写回前自动进行 HTML 脱敏，剥除内部 data-vfs-id 和注入脚本
   */
  public static async saveFilesToDisk(
    rootPath: string | undefined,
    files: VfsFile[],
    cleanHtmlFn?: (content: string) => string
  ): Promise<boolean> {
    if (this.isTauri() && rootPath) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        for (const file of files) {
          const fullPath = `${rootPath}/${file.path}`.replace(/\\/g, '/');
          this.recordLocalSave(fullPath);
          this.recordLocalSave(file.path);
          if (file.isBinary) {
            if (file.blobUrl) {
              const res = await fetch(file.blobUrl);
              const blob = await res.blob();
              const base64 = await this.blobToBase64(blob);
              await invoke('write_file_binary_base64', {
                filePath: fullPath,
                base64Content: base64,
              });
            }
          } else {
            let contentToWrite = file.content;
            if (cleanHtmlFn && (file.path.endsWith('.html') || file.path.endsWith('.htm'))) {
              contentToWrite = cleanHtmlFn(file.content);
            }
            await invoke('write_file_content', {
              filePath: fullPath,
              content: contentToWrite,
            });
          }
          this.recordLocalSave(fullPath);
          this.recordLocalSave(file.path);
        }
        return true;
      } catch (e) {
        console.error('Failed to write back to disk via Tauri:', e);
        return false;
      }
    }
    return false;
  }

  private static recentLocalSaves = new Map<string, number>();

  public static recordLocalSave(filePathOrFullPath: string): void {
    const normalized = filePathOrFullPath.replace(/\\/g, '/');
    this.recentLocalSaves.set(normalized, Date.now());
  }

  public static isRecentlySaved(filePathOrFullPath: string): boolean {
    const normalized = filePathOrFullPath.replace(/\\/g, '/');
    const savedTime = this.recentLocalSaves.get(normalized);
    if (!savedTime) return false;
    const isRecent = Date.now() - savedTime < 2500;
    if (!isRecent) {
      this.recentLocalSaves.delete(normalized);
    }
    return isRecent;
  }

  /**
   * 启动本地目录外部变动监听 (Tauri 环境)
   */
  public static async startWatchDirectory(dirPath: string): Promise<boolean> {
    if (!this.isTauri() || !dirPath) return false;
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('start_watch_directory', { dirPath });
      return true;
    } catch (e) {
      console.warn('Failed to start file watcher:', e);
      return false;
    }
  }

  /**
   * 停止本地目录外部变动监听
   */
  public static async stopWatchDirectory(): Promise<boolean> {
    if (!this.isTauri()) return false;
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('stop_watch_directory');
      return true;
    } catch (e) {
      console.warn('Failed to stop file watcher:', e);
      return false;
    }
  }

  /**
   * 监听本地磁盘外部文件修改事件
   */
  public static async onExternalFileChanged(
    callback: (data: { path: string; fullPath: string; timestamp: number }) => void
  ): Promise<() => void> {
    if (!this.isTauri()) {
      return () => {};
    }
    try {
      const { listen } = await import('@tauri-apps/api/event');
      const unlisten = await listen<{ path: string; fullPath: string; timestamp: number }>(
        'external-file-changed',
        (event) => {
          callback(event.payload);
        }
      );
      return unlisten;
    } catch (e) {
      console.warn('Failed to listen to external-file-changed:', e);
      return () => {};
    }
  }

  /**
   * 使用高效的原生 FileReader 将 Blob 转换为 Base64
   */
  public static async blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = reader.result as string;
        const base64 = res.split(',')[1] || '';
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  /**
   * 下载 ZIP 导出
   */
  public static triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  public static isBinaryFile(filename: string): boolean {
    const ext = filename.split('.').pop()?.toLowerCase();
    return [
      'png',
      'jpg',
      'jpeg',
      'gif',
      'webp',
      'ico',
      'woff',
      'woff2',
      'ttf',
      'eot',
      'otf',
      'mp4',
      'webm',
      'pdf',
    ].includes(ext || '');
  }
}
