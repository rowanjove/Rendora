import { ProjectVFS } from '../vfs/ProjectVFS';
import { CssEngine } from './CssEngine';

export interface DetectedToken {
  value: string;
  count: number;
  suggestedName: string;
}

export class TokenAnalyzer {
  /**
   * 扫描 VFS 中的所有 CSS 样式表，分析高频出现的颜色硬编码值并聚类统计
   */
  public static scanForColorTokens(vfs: ProjectVFS): DetectedToken[] {
    const counts: Map<string, number> = new Map();
    const cssFiles = vfs.getCssFiles();

    // 匹配严格合法的 HEX 颜色 (3, 4, 6, 8 位) 与 rgb/rgba 颜色
    const hexRegex = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b/g;
    const rgbRegex = /rgba?\([^)]+\)/g;

    for (const file of cssFiles) {
      const content = file.content;

      // 提取花括号声明块 { ... } 内部的属性值，排除选择器区域中的 #id 选择器
      const declBlockRegex = /\{([^}]+)\}/g;
      let blockMatch: RegExpExecArray | null;

      while ((blockMatch = declBlockRegex.exec(content)) !== null) {
        const declText = blockMatch[1];

        // 提取 HEX 颜色
        let match: RegExpExecArray | null;
        while ((match = hexRegex.exec(declText)) !== null) {
          const val = match[0].toLowerCase();
          counts.set(val, (counts.get(val) || 0) + 1);
        }

        // 提取 RGB 颜色
        while ((match = rgbRegex.exec(declText)) !== null) {
          const val = match[0].toLowerCase();
          counts.set(val, (counts.get(val) || 0) + 1);
        }
      }
    }

    // 过滤并按频次排序
    const sorted = Array.from(counts.entries())
      .map(([value, count], index) => {
        let suggestedName = `--token-color-${index + 1}`;
        if (value.includes('3e63dd') || value.includes('5373e7')) suggestedName = '--color-primary';
        else if (value === '#ffffff' || value === '#fff') suggestedName = '--color-white';
        else if (value === '#000000' || value === '#000') suggestedName = '--color-black';
        else if (value.includes('090a0c') || value.includes('0c0d0e') || value.includes('131418')) suggestedName = '--color-dark-bg';
        else if (value.includes('8b8e99') || value.includes('95979d')) suggestedName = '--color-muted';

        return {
          value,
          count,
          suggestedName,
        };
      })
      .sort((a, b) => b.count - a.count);

    return sorted;
  }

  /**
   * 一键将指定硬编码颜色值收敛提取为 CSS 变量并更新源文件
   */
  public static extractTokenAndReplace(
    vfs: ProjectVFS,
    targetValue: string,
    tokenName: string
  ): string[] {
    const affectedFiles: string[] = [];
    const cssFiles = vfs.getCssFiles();
    if (cssFiles.length === 0) return affectedFiles;

    const mainCssFile = cssFiles[0];
    // 1. 在主 CSS 的 :root 中声明该变量
    let mainContent = CssEngine.patchRootVariable(mainCssFile.content, tokenName, targetValue);
    vfs.updateContent(mainCssFile.path, mainContent);

    // 2. 将所有 CSS 文件中的硬编码数值替换为 var(--token-name)
    const escaped = targetValue.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
    const isHex = targetValue.startsWith('#');
    const pattern = isHex
      ? `(^|[^a-zA-Z0-9_-])${escaped}(?![0-9a-fA-F])`
      : `(^|[^a-zA-Z0-9_-])${escaped}(?![a-zA-Z0-9_-])`;
    const regex = new RegExp(pattern, 'gi');

    for (const file of cssFiles) {
      if (regex.test(file.content)) {
        regex.lastIndex = 0;
        const lines = file.content.split('\n');
        let inRoot = false;
        const updatedLines = lines.map((line) => {
          if (line.includes(':root')) inRoot = true;
          if (inRoot && line.includes('}')) inRoot = false;

          // 如果处于 :root 中正在定义这个变量本身，跳过替换
          if (inRoot && line.includes(tokenName)) {
            return line;
          }

          // 仅在 CSS 声明行（含有冒号且不是选择器声明行）中执行替换，防止误伤以 # 开头的选择器行
          const trimmed = line.trim();
          if (trimmed.includes(':') && !trimmed.endsWith('{')) {
            const colonIdx = line.indexOf(':');
            const propPart = line.slice(0, colonIdx + 1);
            const valPart = line.slice(colonIdx + 1);
            return propPart + valPart.replace(regex, `$1var(${tokenName})`);
          }

          return line;
        });

        const newContent = updatedLines.join('\n');
        vfs.updateContent(file.path, newContent);
        affectedFiles.push(file.path);
      }
    }

    return affectedFiles;
  }
}
