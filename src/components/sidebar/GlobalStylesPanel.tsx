import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { CssEngine } from '../../core/parser/CssEngine';
import {
  Globe,
  Type,
  Heading1,
  Heading2,
  Heading3,
  Link,
  AlignLeft,
  Palette,
  ChevronDown,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface TagConfig {
  tag: string;
  name: string;
  icon: React.ReactNode;
  properties: Array<{
    name: string;
    label: string;
    type: 'text' | 'color' | 'select';
    options?: string[];
    placeholder?: string;
  }>;
}

const BASE_TAG_CONFIGS: TagConfig[] = [
  {
    tag: 'body',
    name: '主体 (body)',
    icon: <Globe className="w-3.5 h-3.5 text-blue-400" />,
    properties: [
      {
        name: 'font-family',
        label: '字体系列',
        type: 'select',
        options: [
          'system-ui, -apple-system, sans-serif',
          'Inter, sans-serif',
          'ui-sans-serif, system-ui',
          'Georgia, serif',
          'ui-monospace, SFMono-Regular, monospace',
        ],
      },
      { name: 'background-color', label: '页面背景', type: 'color' },
      { name: 'color', label: '正文颜色', type: 'color' },
      { name: 'line-height', label: '基础行高', type: 'text', placeholder: '1.5' },
    ],
  },
  {
    tag: 'h1',
    name: '一级标题 (h1)',
    icon: <Heading1 className="w-3.5 h-3.5 text-studio-accent" />,
    properties: [
      { name: 'font-size', label: '字号', type: 'text', placeholder: '2.25rem' },
      { name: 'font-weight', label: '字重', type: 'text', placeholder: '700' },
      { name: 'color', label: '标题颜色', type: 'color' },
      { name: 'line-height', label: '行高', type: 'text', placeholder: '1.2' },
      { name: 'margin-bottom', label: '下间距', type: 'text', placeholder: '1rem' },
    ],
  },
  {
    tag: 'h2',
    name: '二级标题 (h2)',
    icon: <Heading2 className="w-3.5 h-3.5 text-emerald-400" />,
    properties: [
      { name: 'font-size', label: '字号', type: 'text', placeholder: '1.75rem' },
      { name: 'font-weight', label: '字重', type: 'text', placeholder: '600' },
      { name: 'color', label: '标题颜色', type: 'color' },
      { name: 'margin-bottom', label: '下间距', type: 'text', placeholder: '0.75rem' },
    ],
  },
  {
    tag: 'h3',
    name: '三级标题 (h3)',
    icon: <Heading3 className="w-3.5 h-3.5 text-violet-400" />,
    properties: [
      { name: 'font-size', label: '字号', type: 'text', placeholder: '1.25rem' },
      { name: 'font-weight', label: '字重', type: 'text', placeholder: '600' },
      { name: 'color', label: '标题颜色', type: 'color' },
      { name: 'margin-bottom', label: '下间距', type: 'text', placeholder: '0.5rem' },
    ],
  },
  {
    tag: 'p',
    name: '段落 (p)',
    icon: <AlignLeft className="w-3.5 h-3.5 text-amber-400" />,
    properties: [
      { name: 'font-size', label: '字号', type: 'text', placeholder: '1rem' },
      { name: 'line-height', label: '行高', type: 'text', placeholder: '1.6' },
      { name: 'color', label: '文本颜色', type: 'color' },
      { name: 'margin-bottom', label: '下间距', type: 'text', placeholder: '1rem' },
    ],
  },
  {
    tag: 'a',
    name: '超链接 (a)',
    icon: <Link className="w-3.5 h-3.5 text-sky-400" />,
    properties: [
      { name: 'color', label: '链接颜色', type: 'color' },
      {
        name: 'text-decoration',
        label: '下划线',
        type: 'select',
        options: ['none', 'underline', 'hover:underline'],
      },
    ],
  },
];

export const GlobalStylesPanel: React.FC = () => {
  const { vfs, parsedCssRules, history, activePage } = useEditorStore();
  const [expandedTags, setExpandedTags] = useState<Record<string, boolean>>({
    body: true,
    h1: true,
    p: true,
  });

  const toggleTag = (tag: string) => {
    setExpandedTags((prev) => ({ ...prev, [tag]: !prev[tag] }));
  };

  // 确定全局样式要写入的 CSS 目标文件（优先选第一个 css 文件）
  const cssFiles = vfs.getCssFiles();
  const targetCssFile = cssFiles[0]?.path || 'css/style.css';

  // 读取某标签在当前 CSS 规则中的声明值
  const getTagPropertyValue = (tag: string, prop: string): string => {
    const matchingRules = parsedCssRules.filter((r) => r.selector.trim().toLowerCase() === tag.toLowerCase());
    for (const rule of matchingRules) {
      if (rule.declarations[prop]) {
        return rule.declarations[prop];
      }
    }
    return '';
  };

  // 修改基础标签的全局声明
  const handleUpdateStyle = async (tag: string, prop: string, value: string) => {
    const file = vfs.getFile(targetCssFile);
    if (!file) return;

    const prevCss = file.content;
    const nextCss = CssEngine.patchDeclaration(prevCss, tag, prop, value);

    await history.pushAndExecute({
      id: `global_${tag}_${prop}_${Date.now()}`,
      name: `Update base style for <${tag}>: ${prop}=${value}`,
      timestamp: Date.now(),
      execute: () => {
        vfs.updateContent(targetCssFile, nextCss);
        const iframe = document.querySelector('iframe') as HTMLIFrameElement;
        if (iframe?.contentWindow) {
          iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
        }
      },
      undo: () => {
        vfs.updateContent(targetCssFile, prevCss);
        const iframe = document.querySelector('iframe') as HTMLIFrameElement;
        if (iframe?.contentWindow) {
          iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
        }
      },
      redo: () => {
        vfs.updateContent(targetCssFile, nextCss);
        const iframe = document.querySelector('iframe') as HTMLIFrameElement;
        if (iframe?.contentWindow) {
          iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
        }
      },
    });
  };

  return (
    <div className="flex flex-col h-full overflow-hidden font-sans select-none">
      {/* 标题栏 */}
      <div className="p-2.5 border-b border-studio-borderSubtle flex items-center justify-between text-2xs font-semibold text-studio-textDim uppercase tracking-wider bg-studio-panel">
        <div className="flex items-center gap-2">
          <Globe className="w-3.5 h-3.5 text-studio-accent" />
          <span>全局基础样式 (Global Base)</span>
        </div>
        <span className="font-mono text-3xs text-studio-textDim truncate max-w-[100px]" title={targetCssFile}>
          {targetCssFile}
        </span>
      </div>

      <div className="p-2 text-3xs text-studio-textDim border-b border-studio-borderSubtle bg-studio-surface/40">
        统一配置 HTML 基础标签排版与颜色基准，修改直接写回源 CSS 样式表。
      </div>

      {/* 标签配置列表 */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {BASE_TAG_CONFIGS.map((tagConf) => {
          const isExpanded = !!expandedTags[tagConf.tag];

          return (
            <div
              key={tagConf.tag}
              className="border border-studio-borderSubtle rounded-md bg-studio-panel/60 overflow-hidden"
            >
              <button
                onClick={() => toggleTag(tagConf.tag)}
                className="w-full px-2.5 py-1.5 flex items-center justify-between text-2xs font-medium text-studio-text hover:bg-studio-surface transition-colors"
              >
                <div className="flex items-center gap-2">
                  {tagConf.icon}
                  <span>{tagConf.name}</span>
                </div>
                {isExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 text-studio-textDim" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-studio-textDim" />
                )}
              </button>

              {isExpanded && (
                <div className="p-2 pt-1 border-t border-studio-borderSubtle/60 space-y-2 bg-studio-bg/30">
                  {tagConf.properties.map((prop) => {
                    const currentVal = getTagPropertyValue(tagConf.tag, prop.name);

                    return (
                      <div key={prop.name} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-3xs text-studio-textDim">
                          <span className="font-medium">{prop.label}</span>
                          <span className="font-mono text-4xs opacity-75">{prop.name}</span>
                        </div>

                        {prop.type === 'color' ? (
                          <div className="flex items-center gap-1.5 bg-studio-surface border border-studio-border rounded px-1.5 py-1">
                            <input
                              type="color"
                              value={currentVal && currentVal.startsWith('#') ? currentVal : '#000000'}
                              onChange={(e) => handleUpdateStyle(tagConf.tag, prop.name, e.target.value)}
                              className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer p-0"
                            />
                            <input
                              type="text"
                              value={currentVal}
                              onChange={(e) => handleUpdateStyle(tagConf.tag, prop.name, e.target.value)}
                              placeholder="#ffffff 或 rgb(...)"
                              className="flex-1 bg-transparent text-2xs text-studio-text font-mono focus:outline-none"
                            />
                          </div>
                        ) : prop.type === 'select' ? (
                          <select
                            value={currentVal || prop.options?.[0]}
                            onChange={(e) => handleUpdateStyle(tagConf.tag, prop.name, e.target.value)}
                            className="w-full bg-studio-surface border border-studio-border rounded px-2 py-1 text-2xs text-studio-text font-mono focus:outline-none focus:border-studio-accent"
                          >
                            {prop.options?.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={currentVal}
                            onChange={(e) => handleUpdateStyle(tagConf.tag, prop.name, e.target.value)}
                            placeholder={prop.placeholder}
                            className="w-full bg-studio-surface border border-studio-border rounded px-2 py-1 text-2xs text-studio-text font-mono focus:outline-none focus:border-studio-accent"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
