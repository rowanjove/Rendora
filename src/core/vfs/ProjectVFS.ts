import { VfsFile } from '../types';
import JSZip from 'jszip';

export class ProjectVFS {
  private files: Map<string, VfsFile> = new Map();
  private dirtyChangeListeners: Set<() => void> = new Set();

  constructor() {}

  public setFile(path: string, content: string | Blob, isBinary = false, mimeType = ''): VfsFile {
    const normalizedPath = this.normalizePath(path);
    const existing = this.files.get(normalizedPath);
    const filename = normalizedPath.split('/').pop() || normalizedPath;

    // 如果已存在同路径的旧 Blob URL，及时释放内存防止泄漏
    if (existing && existing.blobUrl) {
      URL.revokeObjectURL(existing.blobUrl);
    }

    let stringContent = '';
    let blobUrl: string | undefined = undefined;

    if (isBinary && content instanceof Blob) {
      blobUrl = URL.createObjectURL(content);
      mimeType = mimeType || content.type || 'application/octet-stream';
    } else if (typeof content === 'string') {
      stringContent = content;
      if (!mimeType) {
        mimeType = this.guessMimeType(normalizedPath);
      }
    }

    const file: VfsFile = {
      path: normalizedPath,
      name: filename,
      content: stringContent,
      originalContent: existing ? existing.originalContent : stringContent,
      isDirty: existing ? existing.originalContent !== stringContent : false,
      isBinary,
      mimeType,
      blobUrl,
    };

    this.files.set(normalizedPath, file);
    this.notifyDirtyChange();
    return file;
  }

  public updateContent(path: string, newContent: string): boolean {
    const normalizedPath = this.normalizePath(path);
    const file = this.files.get(normalizedPath);
    if (!file) return false;

    file.content = newContent;
    file.isDirty = file.content !== file.originalContent;
    this.notifyDirtyChange();
    return true;
  }

  public markClean(): void {
    for (const file of this.files.values()) {
      file.originalContent = file.content;
      file.isDirty = false;
    }
    this.notifyDirtyChange();
  }

  public getFile(path: string): VfsFile | undefined {
    return this.files.get(this.normalizePath(path));
  }

  public getAllFiles(): VfsFile[] {
    return Array.from(this.files.values());
  }

  public getHtmlFiles(): VfsFile[] {
    return this.getAllFiles().filter(
      (f) => f.path.endsWith('.html') || f.path.endsWith('.htm')
    );
  }

  public getAllPages(): string[] {
    return this.getHtmlFiles().map((f) => f.path);
  }

  public getCssFiles(): VfsFile[] {
    return this.getAllFiles().filter((f) => f.path.endsWith('.css'));
  }

  public getAssetFiles(): VfsFile[] {
    return this.getAllFiles().filter((f) => {
      const p = f.path.toLowerCase();
      return (
        p.endsWith('.png') ||
        p.endsWith('.jpg') ||
        p.endsWith('.jpeg') ||
        p.endsWith('.svg') ||
        p.endsWith('.webp') ||
        p.endsWith('.gif') ||
        p.endsWith('.ico') ||
        p.endsWith('.woff') ||
        p.endsWith('.woff2') ||
        p.endsWith('.ttf')
      );
    });
  }

  public hasDirtyFiles(): boolean {
    for (const file of this.files.values()) {
      if (file.isDirty) return true;
    }
    return false;
  }

  public getDirtyFiles(): VfsFile[] {
    return this.getAllFiles().filter((f) => f.isDirty);
  }

  public deleteFile(path: string): boolean {
    const normalizedPath = this.normalizePath(path);
    const file = this.files.get(normalizedPath);
    if (file && file.blobUrl) {
      URL.revokeObjectURL(file.blobUrl);
    }
    const deleted = this.files.delete(normalizedPath);
    if (deleted) this.notifyDirtyChange();
    return deleted;
  }

  public renameFile(oldPath: string, newPath: string): boolean {
    const normOld = this.normalizePath(oldPath);
    const normNew = this.normalizePath(newPath);
    const file = this.files.get(normOld);
    if (!file) return false;

    this.files.delete(normOld);
    file.path = normNew;
    file.name = normNew.split('/').pop() || normNew;
    file.isDirty = true;
    this.files.set(normNew, file);
    this.notifyDirtyChange();
    return true;
  }

  public clear(): void {
    // Revoke all blob URLs to avoid memory leak
    for (const file of this.files.values()) {
      if (file.blobUrl) {
        URL.revokeObjectURL(file.blobUrl);
      }
    }
    this.files.clear();
    this.notifyDirtyChange();
  }

  /**
   * 将 HTML 中的相对资源引用解析为当前 VFS 内存中的资源，
   * 确保在 iframe 沙箱中无需后端服务器即可高保真完整渲染。
   */
  public prepareHtmlForPreview(htmlPath: string, bridgeScript: string = ''): string {
    const htmlFile = this.getFile(htmlPath);
    if (!htmlFile) return '';

    let content = htmlFile.content;
    const currentDir = htmlPath.includes('/') ? htmlPath.substring(0, htmlPath.lastIndexOf('/')) : '';

    // 解析与内嵌/替换引用的 CSS (兼容 href 与 rel 的任意属性顺序)
    content = content.replace(/<link\s+[^>]*\/?>/gi, (match) => {
      if (!/rel=["']stylesheet["']/i.test(match)) return match;
      const hrefMatch = match.match(/href=["']([^"']+)["']/i);
      if (!hrefMatch) return match;
      const href = hrefMatch[1];
      const resolvedPath = this.resolveRelativePath(currentDir, href);
      const cssFile = this.getFile(resolvedPath);
      if (cssFile) {
        return `<style data-vfs-source="${resolvedPath}">${cssFile.content}</style>`;
      }
      return match;
    });

    // 替换本地引用的图片与资产
    content = content.replace(/(<img\s+[^>]*src=["'])([^"']+)(["'][^>]*>)/gi, (match, prefix, src, suffix) => {
      if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) {
        return match;
      }
      const resolvedPath = this.resolveRelativePath(currentDir, src);
      const assetFile = this.getFile(resolvedPath);
      if (assetFile && assetFile.blobUrl) {
        return `${prefix}${assetFile.blobUrl}${suffix}`;
      }
      if (assetFile && assetFile.content && assetFile.mimeType.includes('svg')) {
        const svgDataUri = `data:image/svg+xml;utf8,${encodeURIComponent(assetFile.content)}`;
        return `${prefix}${svgDataUri}${suffix}`;
      }
      return match;
    });

    // 注入 RuntimeBridge 脚本用于编辑器通信与选择框高亮
    if (bridgeScript) {
      if (content.includes('</body>')) {
        content = content.replace('</body>', `<script id="__vfs_bridge_script__">${bridgeScript}</script></body>`);
      } else {
        content += `<script id="__vfs_bridge_script__">${bridgeScript}</script>`;
      }
    }

    return content;
  }

  /**
   * 将 HTML 内容进行脱敏清洗：剥除内部 data-vfs-id 属性、Bridge 注入脚本和媒体仿真样式
   */
  public static exportCleanHtml(content: string): string {
    if (!content) return '';
    return content
      // 1. 移除内部 data-vfs-id 属性
      .replace(/\s*data-vfs-id=(["'])[^"']*\1/gi, '')
      .replace(/\s*data-vfs-id=[^\s>]+/gi, '')
      // 2. 移除注入的 Bridge 脚本
      .replace(/<script\s+id=["']__vfs_bridge_script__["'][^>]*>[\s\S]*?<\/script>/gi, '')
      // 3. 移除媒体仿真等注入样式
      .replace(/<style\s+id=["']__vfs_media_simulation__["'][^>]*>[\s\S]*?<\/style>/gi, '')
      // 4. 移除热补丁样式
      .replace(/<style\s+id=["']__vfs_hot_patch__["'][^>]*>[\s\S]*?<\/style>/gi, '');
  }

  /**
   * 导出当前整个 VFS 虚拟文件系统为标准的 ZIP Blob
   */
  public async exportZip(): Promise<Blob> {
    const zip = new JSZip();
    for (const file of this.files.values()) {
      if (file.isBinary && file.blobUrl) {
        const response = await fetch(file.blobUrl);
        const buffer = await response.arrayBuffer();
        zip.file(file.path, buffer);
      } else {
        const isHtml = file.path.endsWith('.html') || file.path.endsWith('.htm');
        const contentToWrite = isHtml ? ProjectVFS.exportCleanHtml(file.content) : file.content;
        zip.file(file.path, contentToWrite);
      }
    }
    return await zip.generateAsync({ type: 'blob' });
  }

  public onDirtyChange(listener: () => void): () => void {
    this.dirtyChangeListeners.add(listener);
    return () => this.dirtyChangeListeners.delete(listener);
  }

  private notifyDirtyChange(): void {
    for (const listener of this.dirtyChangeListeners) {
      try {
        listener();
      } catch (err) {
        console.error('Error in dirty change listener:', err);
      }
    }
  }

  private normalizePath(path: string): string {
    return path.replace(/\\/g, '/').replace(/^\/+/, '');
  }

  private resolveRelativePath(baseDir: string, relativePath: string): string {
    if (!baseDir || relativePath.startsWith('/')) {
      return this.normalizePath(relativePath);
    }
    const stack = baseDir.split('/');
    const parts = relativePath.split('/');
    for (const part of parts) {
      if (part === '.' || part === '') continue;
      if (part === '..') {
        stack.pop();
      } else {
        stack.push(part);
      }
    }
    return stack.join('/');
  }

  private guessMimeType(path: string): string {
    const ext = path.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'html':
      case 'htm':
        return 'text/html';
      case 'css':
        return 'text/css';
      case 'js':
        return 'application/javascript';
      case 'json':
        return 'application/json';
      case 'svg':
        return 'image/svg+xml';
      case 'png':
        return 'image/png';
      case 'jpg':
      case 'jpeg':
        return 'image/jpeg';
      case 'gif':
        return 'image/gif';
      case 'webp':
        return 'image/webp';
      default:
        return 'text/plain';
    }
  }
}
