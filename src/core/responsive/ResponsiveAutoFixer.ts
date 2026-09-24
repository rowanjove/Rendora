import { EditorNode, CSSRuleInfo } from '../types';
import { CssEngine } from '../parser/CssEngine';

export interface ResponsiveFixItem {
  nodeId: string;
  nodeName: string;
  issueType: 'fixed_width' | 'flex_overflow' | 'large_font' | 'unresponsive_image';
  description: string;
  suggestedSelector: string;
  declarations: Record<string, string>;
}

export class ResponsiveAutoFixer {
  /**
   * 自动巡检当前页面中在移动端可能造成溢出或排版崩坏的元素
   */
  public static inspectAndDetectIssues(
    nodes: Map<string, EditorNode>,
    parsedCssRules: CSSRuleInfo[]
  ): ResponsiveFixItem[] {
    const issues: ResponsiveFixItem[] = [];

    for (const [id, node] of nodes.entries()) {
      const cs = node.computedStyles || {};
      const significantClass = node.classes.find(
        (c) =>
          !['flex', 'grid', 'block', 'relative', 'absolute', 'container', 'row', 'col'].includes(c.toLowerCase()) &&
          !/^(p|m|px|py|pt|pb|pl|pr|mx|my|mt|mb|ml|mr|text|bg|border|rounded|gap|space|w|h|z)-\d+/i.test(c)
      );
      const selector = significantClass ? `.${significantClass}` : (node.classes.length > 0 ? `.${node.classes[0]}` : node.tag);

      // 1. 检查固定超宽 (width > 360px，且未设置自适应 max-width 保护)
      const rawWidth = cs['width'];
      const maxWidth = cs['max-width'];
      const isFluidMaxWidth = maxWidth && (maxWidth === '100%' || maxWidth.endsWith('%') || maxWidth.endsWith('vw'));

      if (rawWidth && rawWidth.endsWith('px') && !isFluidMaxWidth) {
        const pxVal = parseFloat(rawWidth);
        if (pxVal > 360 && node.tag !== 'body' && node.tag !== 'html') {
          issues.push({
            nodeId: id,
            nodeName: node.name,
            issueType: 'fixed_width',
            description: `固定宽度 (${rawWidth}) 超出常见移动端视口宽度 (390px)，将造成横向滚动破版。`,
            suggestedSelector: selector,
            declarations: {
              width: '100%',
              'max-width': '100%',
              'box-sizing': 'border-box',
            },
          });
        }
      }

      // 2. 检查未折行的 Flex 容器 (flex-wrap: nowrap 且子元素多于 2 个)
      const display = cs['display'] || '';
      const flexWrap = cs['flex-wrap'] || 'nowrap';
      const flexDirection = cs['flex-direction'] || 'row';
      if (
        (display === 'flex' || display === 'inline-flex') &&
        flexDirection.startsWith('row') &&
        flexWrap === 'nowrap' &&
        node.childrenIds.length >= 2
      ) {
        issues.push({
          nodeId: id,
          nodeName: node.name,
          issueType: 'flex_overflow',
          description: `横向 Flex 容器包含 ${node.childrenIds.length} 个子项且未开启折行，移动端子项将被严重压缩或溢出。`,
          suggestedSelector: selector,
          declarations: {
            'flex-direction': 'column',
            'flex-wrap': 'wrap',
          },
        });
      }

      // 3. 检查过大标题字号 (> 32px)
      const fontSize = cs['font-size'];
      if (
        fontSize &&
        fontSize.endsWith('px') &&
        ['h1', 'h2', 'h3'].includes(node.tag.toLowerCase())
      ) {
        const pxVal = parseFloat(fontSize);
        if (pxVal >= 32) {
          issues.push({
            nodeId: id,
            nodeName: node.name,
            issueType: 'large_font',
            description: `标题字号 (${fontSize}) 在移动端过大，容易造成英文单词截断或多行折行混乱。`,
            suggestedSelector: selector,
            declarations: {
              'font-size': '1.75rem',
              'line-height': '1.25',
            },
          });
        }
      }

      // 4. 检查图片未设置自适应 (img tag 缺失 max-width: 100%)
      if (node.tag.toLowerCase() === 'img') {
        const maxWidth = cs['max-width'];
        if (!maxWidth || maxWidth === 'none') {
          issues.push({
            nodeId: id,
            nodeName: node.name,
            issueType: 'unresponsive_image',
            description: `图片元素缺少 max-width: 100% 限制，当原图尺寸大于屏幕时将撑破页面容器。`,
            suggestedSelector: selector,
            declarations: {
              'max-width': '100%',
              height: 'auto',
            },
          });
        }
      }
    }

    return issues;
  }

  /**
   * 将检测到的修复项一键组装并 Patch 到指定的移动端媒体查询 CSS 中
   */
  public static generatePatchedCss(
    originalCss: string,
    fixes: ResponsiveFixItem[],
    mediaQuery: string = 'max-width: 768px'
  ): string {
    let resultCss = originalCss;

    for (const fix of fixes) {
      for (const [prop, val] of Object.entries(fix.declarations)) {
        resultCss = CssEngine.patchDeclaration(
          resultCss,
          fix.suggestedSelector,
          prop,
          val,
          mediaQuery
        );
      }
    }

    return resultCss;
  }
}
