import React, { useState, useMemo } from 'react';
import { useEditorStore } from '../../store/editorStore';
import {
  Image,
  Upload,
  Globe,
  FileCode,
  ExternalLink,
  Copy,
  Check,
  Code2,
  Type,
  FileText,
} from 'lucide-react';

export interface ExternalResourceItem {
  id: string;
  type: 'font' | 'script' | 'style' | 'image';
  url: string;
  domain: string;
  sourceFile: string;
}

export const AssetsPanel: React.FC = () => {
  const { vfs } = useEditorStore();
  const [activeTab, setActiveTab] = useState<'local' | 'external'>('local');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const assetFiles = vfs.getAssetFiles();

  // 扫描项目中引用的外部 CDN / 字体 / 样式等网络资源 (PRD 59 节 External Resource)
  const externalResources = useMemo(() => {
    const list: ExternalResourceItem[] = [];
    const seen = new Set<string>();

    const htmlFiles = vfs.getHtmlFiles();
    const cssFiles = vfs.getCssFiles();

    // 1. 扫描 HTML 文件中的 link / script / img
    for (const hf of htmlFiles) {
      const content = hf.content;

      // Link tags (Fonts / CSS)
      const linkRegex = /<link[^>]+href=["'](https?:\/\/[^"']+)["'][^>]*>/gi;
      let m;
      while ((m = linkRegex.exec(content)) !== null) {
        const url = m[1];
        if (!seen.has(url)) {
          seen.add(url);
          try {
            const domain = new URL(url).hostname;
            const isFont = url.includes('fonts.') || url.includes('font') || url.includes('typekit');
            list.push({
              id: url,
              type: isFont ? 'font' : 'style',
              url,
              domain,
              sourceFile: hf.path,
            });
          } catch {}
        }
      }

      // Script tags (CDN JS)
      const scriptRegex = /<script[^>]+src=["'](https?:\/\/[^"']+)["'][^>]*>/gi;
      while ((m = scriptRegex.exec(content)) !== null) {
        const url = m[1];
        if (!seen.has(url)) {
          seen.add(url);
          try {
            const domain = new URL(url).hostname;
            list.push({
              id: url,
              type: 'script',
              url,
              domain,
              sourceFile: hf.path,
            });
          } catch {}
        }
      }

      // Img tags (External Images)
      const imgRegex = /<img[^>]+src=["'](https?:\/\/[^"']+)["'][^>]*>/gi;
      while ((m = imgRegex.exec(content)) !== null) {
        const url = m[1];
        if (!seen.has(url)) {
          seen.add(url);
          try {
            const domain = new URL(url).hostname;
            list.push({
              id: url,
              type: 'image',
              url,
              domain,
              sourceFile: hf.path,
            });
          } catch {}
        }
      }
    }

    // 2. 扫描 CSS 文件中的 @import 与 url()
    for (const cf of cssFiles) {
      const importRegex = /@import\s+(?:url\()?["']?(https?:\/\/[^"')]+)["']?\)?/gi;
      let m;
      while ((m = importRegex.exec(cf.content)) !== null) {
        const url = m[1];
        if (!seen.has(url)) {
          seen.add(url);
          try {
            const domain = new URL(url).hostname;
            const isFont = url.includes('fonts.') || url.includes('font');
            list.push({
              id: url,
              type: isFont ? 'font' : 'style',
              url,
              domain,
              sourceFile: cf.path,
            });
          } catch {}
        }
      }
    }

    return list;
  }, [vfs, vfs.getHtmlFiles().length, vfs.getCssFiles().length]);

  const handleUploadAsset = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,font/*,.svg';
    input.multiple = true;

    input.onchange = async () => {
      if (!input.files) return;
      for (let i = 0; i < input.files.length; i++) {
        const file = input.files[i];
        const isSvg = file.type.includes('svg');
        if (isSvg) {
          const text = await file.text();
          vfs.setFile(`assets/${file.name}`, text);
        } else {
          vfs.setFile(`assets/${file.name}`, file, true, file.type);
        }
      }
    };

    input.click();
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  const getBadgeColor = (type: ExternalResourceItem['type']) => {
    switch (type) {
      case 'font':
        return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
      case 'script':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'style':
        return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
      case 'image':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden select-none font-sans">
      {/* 顶部分栏 Tab 切换 */}
      <div className="p-1.5 border-b border-studio-borderSubtle bg-studio-panel flex gap-1">
        <button
          onClick={() => setActiveTab('local')}
          className={`flex-1 py-1 rounded text-2xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
            activeTab === 'local'
              ? 'bg-studio-surface text-studio-text font-semibold shadow-sm'
              : 'text-studio-textMuted hover:text-studio-text'
          }`}
        >
          <Image className="w-3 h-3" />
          <span>本地资产 ({assetFiles.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('external')}
          className={`flex-1 py-1 rounded text-2xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
            activeTab === 'external'
              ? 'bg-studio-surface text-studio-text font-semibold shadow-sm'
              : 'text-studio-textMuted hover:text-studio-text'
          }`}
        >
          <Globe className="w-3 h-3 text-cyan-400" />
          <span>外部依赖 ({externalResources.length})</span>
        </button>
      </div>

      {activeTab === 'local' ? (
        <div className="flex-1 flex flex-col overflow-y-auto">
          <div className="p-2 border-b border-studio-borderSubtle flex items-center justify-between text-2xs font-semibold text-studio-textDim uppercase tracking-wider">
            <span>本地静态文件</span>
            <button
              onClick={handleUploadAsset}
              className="p-1 hover:text-studio-text text-studio-textDim rounded hover:bg-studio-hover"
              title="上传本地图片或字体"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
          </div>

          {assetFiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-6 text-center text-studio-textDim gap-2">
              <Image className="w-8 h-8 opacity-30" />
              <span className="text-2xs">暂无静态图片或字体资产</span>
              <button
                onClick={handleUploadAsset}
                className="text-2xs text-studio-accent hover:underline cursor-pointer"
              >
                上传文件
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 p-2">
              {assetFiles.map((file) => (
                <div
                  key={file.path}
                  className="group relative border border-studio-borderSubtle rounded bg-studio-surface p-1.5 flex flex-col items-center gap-1 hover:border-studio-accent transition-colors"
                >
                  <div className="w-full h-16 bg-studio-panel rounded flex items-center justify-center overflow-hidden">
                    {file.isBinary || file.name.endsWith('.svg') ? (
                      <img
                        src={file.blobUrl || (file.isBinary ? '' : `data:image/svg+xml;utf8,${encodeURIComponent(file.content)}`)}
                        alt={file.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <FileText className="w-6 h-6 text-studio-textDim" />
                    )}
                  </div>
                  <span className="text-3xs text-studio-textMuted truncate w-full text-center font-mono">
                    {file.name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* 外部网络资源依赖检测 (PRD 59 节) */
        <div className="flex-1 flex flex-col overflow-y-auto">
          <div className="p-2 border-b border-studio-borderSubtle text-3xs text-studio-textDim bg-studio-surface/30">
            自动扫描页面引用的外部 CDN JS、Google Fonts、远程样式与图床链接。
          </div>

          {externalResources.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center text-studio-textDim gap-2">
              <Globe className="w-8 h-8 opacity-30" />
              <span className="text-2xs">未检测到外部网络依赖</span>
              <span className="text-3xs opacity-60">项目所有资源均为本地静态加载</span>
            </div>
          ) : (
            <div className="p-2 space-y-1.5">
              {externalResources.map((res) => (
                <div
                  key={res.id}
                  className="p-2 rounded border border-studio-borderSubtle bg-studio-panel hover:border-studio-border transition-colors flex flex-col gap-1.5 group"
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-4xs px-1.5 py-0.2 rounded border font-mono uppercase ${getBadgeColor(res.type)}`}>
                      {res.type}
                    </span>
                    <span className="text-4xs font-mono text-studio-textDim truncate max-w-[120px]">
                      {res.domain}
                    </span>
                  </div>

                  <span className="text-3xs font-mono text-studio-text truncate" title={res.url}>
                    {res.url}
                  </span>

                  <div className="flex items-center justify-between pt-1 border-t border-studio-borderSubtle/60 text-3xs">
                    <span className="text-studio-textDim font-mono text-4xs">来源: {res.sourceFile}</span>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => copyUrl(res.url)}
                        className="p-1 rounded hover:bg-studio-surface text-studio-textDim hover:text-studio-text"
                        title="复制外部链接"
                      >
                        {copiedUrl === res.url ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 rounded hover:bg-studio-surface text-studio-textDim hover:text-studio-text"
                        title="在浏览器中打开链接"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
