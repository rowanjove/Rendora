import { NativeFileItem, NativeAdapter } from './nativeAdapter';
import JSZip from 'jszip';

export class FileDropHandler {
  /**
   * 解析 HTML5 拖拽事件传入的 DataTransfer 数据
   */
  public static async processDroppedData(
    dataTransfer: DataTransfer
  ): Promise<{ projectName: string; rootPath?: string; files: NativeFileItem[] } | null> {
    const items = dataTransfer.items;
    const rawFiles = Array.from(dataTransfer.files || []);

    if (rawFiles.length === 0 && (!items || items.length === 0)) {
      return null;
    }

    // 1. 如果包含 .zip 压缩包，直接解压作为完整工程载入
    const zipFile = rawFiles.find((f) => f.name.toLowerCase().endsWith('.zip'));
    if (zipFile) {
      try {
        const zip = await JSZip.loadAsync(zipFile);
        const files: NativeFileItem[] = [];

        for (const [path, zipEntry] of Object.entries(zip.files)) {
          if (zipEntry.dir) continue;
          if (path.includes('__MACOSX') || path.includes('.DS_Store')) continue;

          const cleanPath = path.replace(/^[/\\]+/, '');
          const fileName = cleanPath.split('/').pop() || cleanPath;
          const isBinary = NativeAdapter.isBinaryFile(fileName);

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

        const projectName = zipFile.name.replace(/\.zip$/i, '');
        return { projectName, files };
      } catch (e) {
        console.error('Failed to parse dropped zip:', e);
      }
    }

    // 2. 尝试通过 FileSystem API 递归解析文件夹结构 (Chrome / WebView2)
    if (items && items.length > 0) {
      const entryPromises: Promise<NativeFileItem[]>[] = [];
      let detectedDirName = '';

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind !== 'file') continue;

        const entry = (item as any).webkitGetAsEntry ? (item as any).webkitGetAsEntry() : null;
        if (entry) {
          if (entry.isDirectory && !detectedDirName) {
            detectedDirName = entry.name;
          }
          entryPromises.push(this.traverseFileSystemEntry(entry));
        }
      }

      if (entryPromises.length > 0) {
        const results = await Promise.all(entryPromises);
        const flattened = results.flat();
        if (flattened.length > 0) {
          const firstHtml = flattened.find((f) => f.name.toLowerCase().endsWith('.html'));
          const projectName =
            detectedDirName || (firstHtml ? firstHtml.name.replace(/\.html?$/i, '') : 'Imported Project');
          return { projectName, files: flattened };
        }
      }
    }

    // 3. 回退为常规文件列表解析 (单张或多张网页文件)
    const files: NativeFileItem[] = [];
    for (const file of rawFiles) {
      const isBinary = NativeAdapter.isBinaryFile(file.name);
      if (isBinary) {
        files.push({
          path: file.name,
          name: file.name,
          isDir: false,
          blob: file,
          size: file.size,
        });
      } else {
        const content = await file.text();
        files.push({
          path: file.name,
          name: file.name,
          isDir: false,
          content,
          size: file.size,
        });
      }
    }

    if (files.length === 0) return null;

    const firstHtml = files.find((f) => f.name.toLowerCase().endsWith('.html') || f.name.toLowerCase().endsWith('.htm'));
    const projectName = firstHtml ? firstHtml.name.replace(/\.html?$/i, '') : files[0].name;

    return { projectName, files };
  }

  /**
   * 递归遍历 FileSystemEntry (支持拖拽整个目录)
   */
  private static async traverseFileSystemEntry(entry: any, basePath = ''): Promise<NativeFileItem[]> {
    if (!entry) return [];

    if (entry.isFile) {
      return new Promise((resolve) => {
        entry.file(async (file: File) => {
          const relativePath = basePath ? `${basePath}/${file.name}` : file.name;
          const isBinary = NativeAdapter.isBinaryFile(file.name);
          if (isBinary) {
            resolve([
              {
                path: relativePath,
                name: file.name,
                isDir: false,
                blob: file,
                size: file.size,
              },
            ]);
          } else {
            const content = await file.text();
            resolve([
              {
                path: relativePath,
                name: file.name,
                isDir: false,
                content,
                size: file.size,
              },
            ]);
          }
        }, () => resolve([]));
      });
    }

    if (entry.isDirectory) {
      const dirReader = entry.createReader();
      const currentDirBase = basePath ? `${basePath}/${entry.name}` : entry.name;

      return new Promise((resolve) => {
        const allEntries: any[] = [];
        const readEntriesRecursively = () => {
          dirReader.readEntries(async (entries: any[]) => {
            if (!entries || entries.length === 0) {
              const filePromises: Promise<NativeFileItem[]>[] = [];
              for (const child of allEntries) {
                filePromises.push(this.traverseFileSystemEntry(child, currentDirBase));
              }
              const childResults = await Promise.all(filePromises);
              resolve(childResults.flat());
            } else {
              allEntries.push(...entries);
              readEntriesRecursively();
            }
          }, () => resolve([]));
        };
        readEntriesRecursively();
      });
    }

    return [];
  }
}
