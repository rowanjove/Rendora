import { CSSRuleInfo, StyleSourceTrace } from '../types';

export class CssEngine {
  /**
   * 解析 CSS 文本并提取规则列表
   */
  public static parseCss(cssText: string, sourceFile: string): CSSRuleInfo[] {
    const rules: CSSRuleInfo[] = [];
    const lines = cssText.split('\n');

    // 简易且鲁棒的 CSS 规则解析器（支持 @media 嵌套）
    let currentMedia: string | undefined = undefined;
    let inComment = false;

    // 清洗掉注释但保持行数一致
    const cleanLines = lines.map((line) => {
      let l = line;
      if (inComment) {
        const endIdx = l.indexOf('*/');
        if (endIdx !== -1) {
          l = ' '.repeat(endIdx + 2) + l.slice(endIdx + 2);
          inComment = false;
        } else {
          return ' '.repeat(l.length);
        }
      }
      while (l.includes('/*')) {
        const startIdx = l.indexOf('/*');
        const endIdx = l.indexOf('*/', startIdx + 2);
        if (endIdx !== -1) {
          l = l.slice(0, startIdx) + ' '.repeat(endIdx - startIdx + 2) + l.slice(endIdx + 2);
        } else {
          l = l.slice(0, startIdx) + ' '.repeat(l.length - startIdx);
          inComment = true;
          break;
        }
      }
      return l;
    });

    const fullCleanText = cleanLines.join('\n');

    // 匹配常规样式规则与媒体查询规则
    const ruleRegex = /([^{}]+)\{([^{}]+)\}/g;
    let match: RegExpExecArray | null;

    // 先检测是否处于 @media 内
    const mediaBlockRegex = /@media\s*([^{]+)\{([\s\S]*?\}\s*)\}/g;
    let mediaMatch: RegExpExecArray | null;

    while ((mediaMatch = mediaBlockRegex.exec(fullCleanText)) !== null) {
      const mediaQuery = mediaMatch[1].trim();
      const innerContent = mediaMatch[2];
      const mediaStartIndex = mediaMatch.index;

      let innerRuleMatch: RegExpExecArray | null;
      const innerRuleRegex = /([^{}]+)\{([^{}]+)\}/g;

      while ((innerRuleMatch = innerRuleRegex.exec(innerContent)) !== null) {
        const selector = innerRuleMatch[1].trim();
        const declsText = innerRuleMatch[2].trim();
        const absoluteIndex = mediaStartIndex + innerRuleMatch.index;
        const lineNumber = fullCleanText.slice(0, absoluteIndex).split('\n').length;

        const declarations = this.parseDeclarations(declsText);

        rules.push({
          id: `${sourceFile}__${mediaQuery}__${selector}__${lineNumber}`,
          selector,
          sourceFile,
          declarations,
          mediaQuery,
          line: lineNumber,
        });
      }
    }

    // 匹配顶级常规规则（排除 @media 声明）
    // 将已匹配的 media 块占位替换后匹配顶级规则
    let topLevelText = fullCleanText.replace(/@media[^{]+\{[\s\S]*?\}\s*\}/g, (m) => ' '.repeat(m.length));

    while ((match = ruleRegex.exec(topLevelText)) !== null) {
      const rawSelector = match[1].trim();
      if (rawSelector.startsWith('@')) continue; // 忽略 @keyframes 等

      const declsText = match[2].trim();
      const lineNumber = topLevelText.slice(0, match.index).split('\n').length;
      const declarations = this.parseDeclarations(declsText);

      rules.push({
        id: `${sourceFile}__${rawSelector}__${lineNumber}`,
        selector: rawSelector,
        sourceFile,
        declarations,
        line: lineNumber,
      });
    }

    return rules;
  }

  public static parseDeclarations(declBlock: string): Record<string, string> {
    const decls: Record<string, string> = {};
    const parts = declBlock.split(';');

    for (const part of parts) {
      const colonIdx = part.indexOf(':');
      if (colonIdx === -1) continue;

      const prop = part.slice(0, colonIdx).trim().toLowerCase();
      const val = part.slice(colonIdx + 1).trim();

      if (prop && val) {
        decls[prop] = val;
      }
    }

    return decls;
  }

  /**
   * 样式来源追溯：查找指定元素上某个 CSS 属性的真实来源
   */
  public static tracePropertySource(
    property: string,
    computedValue: string,
    classes: string[],
    elementTag: string,
    elementId: string,
    inlineStyle: string,
    allRules: CSSRuleInfo[],
    activeMediaQuery?: string
  ): StyleSourceTrace {
    // 1. 检查 Inline Style
    if (inlineStyle) {
      const inlineDecls = this.parseDeclarations(inlineStyle);
      if (inlineDecls[property]) {
        return {
          property,
          value: inlineDecls[property],
          sourceFile: 'Inline Style',
          selector: 'style attribute',
          isInline: true,
          isInherited: false,
        };
      }
    }

    // 2. 检查媒体查询覆盖规则
    if (activeMediaQuery) {
      for (let i = allRules.length - 1; i >= 0; i--) {
        const rule = allRules[i];
        if (rule.mediaQuery && rule.declarations[property]) {
          if (this.matchesElement(rule.selector, elementTag, elementId, classes)) {
            return {
              property,
              value: rule.declarations[property],
              sourceFile: rule.sourceFile,
              selector: rule.selector,
              line: rule.line,
              isInline: false,
              isInherited: false,
              mediaQuery: rule.mediaQuery,
            };
          }
        }
      }
    }

    // 3. 检查常规类与标签规则（从后往前，模拟层叠顺序）
    for (let i = allRules.length - 1; i >= 0; i--) {
      const rule = allRules[i];
      if (!rule.mediaQuery && rule.declarations[property]) {
        if (this.matchesElement(rule.selector, elementTag, elementId, classes)) {
          return {
            property,
            value: rule.declarations[property],
            sourceFile: rule.sourceFile,
            selector: rule.selector,
            line: rule.line,
            isInline: false,
            isInherited: false,
          };
        }
      }
    }

    // 4. 计算值（默认或浏览器原生）
    return {
      property,
      value: computedValue,
      sourceFile: 'Browser Default',
      selector: 'user agent stylesheet',
      isInline: false,
      isInherited: true,
    };
  }

  /**
   * 简单判断规则选择器是否与当前元素匹配
   */
  private static matchesElement(
    selectorStr: string,
    tag: string,
    id: string,
    classes: string[]
  ): boolean {
    const subSelectors = selectorStr.split(',').map((s) => s.trim());

    for (const sel of subSelectors) {
      // 匹配类名，如 .btn, .btn-primary
      if (sel.startsWith('.')) {
        const cls = sel.slice(1);
        if (classes.includes(cls)) return true;
      }
      // 匹配 ID
      if (sel.startsWith('#')) {
        const idName = sel.slice(1);
        if (id && id === idName) return true;
      }
      // 匹配标签，如 h1, button, p
      if (sel.toLowerCase() === tag.toLowerCase()) {
        return true;
      }
      // 复合匹配，如 button.primary
      if (sel.startsWith(tag.toLowerCase() + '.')) {
        const cls = sel.slice(tag.length + 1);
        if (classes.includes(cls)) return true;
      }
    }

    return false;
  }

  /**
   * 精确修改/追加 CSS 声明（Non-destructive Patch）
   */
  public static patchDeclaration(
    originalCss: string,
    rawSelector: string,
    property: string,
    value: string,
    mediaQuery?: string,
    pseudoState?: string
  ): string {
    let selector = rawSelector;
    if (pseudoState && pseudoState !== 'default') {
      const stateSuffix = pseudoState.startsWith(':') ? pseudoState : `:${pseudoState}`;
      // 为选择器中的每一个子选择器添加伪类后缀
      selector = rawSelector
        .split(',')
        .map((s) => `${s.trim()}${stateSuffix}`)
        .join(', ');
    }

    // 1. 如果有媒体查询
    if (mediaQuery) {
      const mediaBlock = this.findMediaBlock(originalCss, mediaQuery);
      if (mediaBlock) {
        const patchedInner = this.patchSelectorDeclaration(mediaBlock.innerContent, selector, property, value);
        return originalCss.slice(0, mediaBlock.innerStart) + patchedInner + originalCss.slice(mediaBlock.innerEnd);
      } else {
        // 如果不存在该媒体查询块，追加在末尾
        const queryHeader = mediaQuery.trim().startsWith('(') ? mediaQuery.trim() : `(${mediaQuery.trim()})`;
        const newMediaBlock = `\n\n@media ${queryHeader} {\n  ${selector} {\n    ${property}: ${value};\n  }\n}`;
        return originalCss + newMediaBlock;
      }
    }

    // 2. 常规无媒体查询规则
    return this.patchSelectorDeclaration(originalCss, selector, property, value);
  }

  /**
   * 解析 CSS 中的 :root 变量
   */
  public static parseRootVariables(cssText: string): Record<string, string> {
    const vars: Record<string, string> = {};
    const rootRegex = /:root\s*\{([^}]+)\}/gi;
    let match: RegExpExecArray | null;

    while ((match = rootRegex.exec(cssText)) !== null) {
      const inner = match[1];
      const decls = this.parseDeclarations(inner);
      for (const [k, v] of Object.entries(decls)) {
        if (k.startsWith('--')) {
          vars[k] = v;
        }
      }
    }

    return vars;
  }

  /**
   * 精确修改 :root 中的 CSS 变量值
   */
  public static patchRootVariable(cssText: string, varName: string, value: string): string {
    const rootRegex = /(:root\s*\{)([\s\S]*?)(\})/i;
    if (rootRegex.test(cssText)) {
      return cssText.replace(rootRegex, (match, head, inner, tail) => {
        const varRegex = new RegExp(`([ \\t]*${this.escapeRegex(varName)}[ \\t]*:[ \\t]*)([^;]+)(;?)`, 'i');
        if (varRegex.test(inner)) {
          const updated = inner.replace(varRegex, `$1${value}$3`);
          return `${head}${updated}${tail}`;
        } else {
          const trimmed = inner.trimEnd();
          const sep = trimmed.endsWith(';') ? '' : ';';
          return `${head}${trimmed}${sep}\n  ${varName}: ${value};\n${tail}`;
        }
      });
    }

    return `:root {\n  ${varName}: ${value};\n}\n\n${cssText}`;
  }

  /**
   * 在一段 CSS 文本中定位具体 selector 并修改声明
   */
  private static patchSelectorDeclaration(
    cssText: string,
    selector: string,
    property: string,
    value: string
  ): string {
    const escapedSelector = this.escapeRegex(selector);
    // 匹配 selector { ... }
    const ruleRegex = new RegExp(`(^|\\n|\\r)([ \\t]*${escapedSelector}[ \\t]*\\{)([^{}]*?)(\\})`, 'm');

    if (ruleRegex.test(cssText)) {
      return cssText.replace(ruleRegex, (match, prefix, ruleHead, declarations, ruleTail) => {
        const propRegex = new RegExp(`([ \\t]*${this.escapeRegex(property)}[ \\t]*:[ \\t]*)([^;]+)(;?)`, 'i');
        if (propRegex.test(declarations)) {
          // 修改已有声明
          const updatedDecls = declarations.replace(propRegex, `$1${value}$3`);
          return `${prefix}${ruleHead}${updatedDecls}${ruleTail}`;
        } else {
          // 插入新声明到规则末尾
          const trimmedDecls = declarations.trimEnd();
          const separator = trimmedDecls.endsWith(';') ? '' : ';';
          const updatedDecls = `${trimmedDecls}${separator}\n    ${property}: ${value};\n  `;
          return `${prefix}${ruleHead}${updatedDecls}${ruleTail}`;
        }
      });
    }

    // 若未找到现有选择器，追加在末尾
    return `${cssText.trimEnd()}\n\n${selector} {\n  ${property}: ${value};\n}\n`;
  }

  /**
   * 精确就地删除指定选择器中的单条 CSS 声明（PRD 42 节 Reset Override）
   */
  public static removeDeclaration(
    originalCss: string,
    selector: string,
    property: string,
    mediaQuery?: string
  ): string {
    if (mediaQuery) {
      const mediaBlock = this.findMediaBlock(originalCss, mediaQuery);
      if (mediaBlock) {
        const patchedInner = this.removeSelectorDeclaration(mediaBlock.innerContent, selector, property);
        return originalCss.slice(0, mediaBlock.innerStart) + patchedInner + originalCss.slice(mediaBlock.innerEnd);
      }
      return originalCss;
    }

    return this.removeSelectorDeclaration(originalCss, selector, property);
  }

  private static removeSelectorDeclaration(
    cssText: string,
    selector: string,
    property: string
  ): string {
    const escapedSelector = this.escapeRegex(selector);
    const ruleRegex = new RegExp(`(^|\\n|\\r)([ \\t]*${escapedSelector}[ \\t]*\\{)([^{}]*?)(\\})`, 'm');

    if (ruleRegex.test(cssText)) {
      return cssText.replace(ruleRegex, (match, prefix, ruleHead, declarations, ruleTail) => {
        const propRegex = new RegExp(`[ \\t]*${this.escapeRegex(property)}[ \\t]*:[^;\\n\\r]+;?[ \\t]*\\r?\\n?`, 'i');
        const updatedDecls = declarations.replace(propRegex, '');
        return `${prefix}${ruleHead}${updatedDecls}${ruleTail}`;
      });
    }

    return cssText;
  }

  /**
   * 基于大括号层级深度配对准确定位目标 @media 块（支持非文件末尾规则）
   */
  private static findMediaBlock(css: string, mediaQuery: string): {
    start: number;
    innerStart: number;
    innerEnd: number;
    end: number;
    mediaHead: string;
    innerContent: string;
  } | null {
    const cleanTargetQuery = mediaQuery.replace(/[\s()]/g, '').toLowerCase();
    const mediaRegex = /@media\s*([^{]+)\{/gi;
    let match: RegExpExecArray | null;

    while ((match = mediaRegex.exec(css)) !== null) {
      const capturedQuery = match[1].replace(/[\s()]/g, '').toLowerCase();
      if (capturedQuery.includes(cleanTargetQuery) || cleanTargetQuery.includes(capturedQuery)) {
        const start = match.index;
        const innerStart = match.index + match[0].length;
        let depth = 1;
        let idx = innerStart;

        while (idx < css.length && depth > 0) {
          const ch = css[idx];
          if (ch === '{') depth++;
          else if (ch === '}') depth--;
          if (depth === 0) break;
          idx++;
        }

        if (depth === 0) {
          const innerEnd = idx;
          const end = idx + 1;
          return {
            start,
            innerStart,
            innerEnd,
            end,
            mediaHead: css.slice(start, innerStart),
            innerContent: css.slice(innerStart, innerEnd),
          };
        }
      }
    }
    return null;
  }

  private static escapeRegex(str: string): string {
    return str.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
  }
}
