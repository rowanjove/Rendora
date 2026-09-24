import assert from 'node:assert';
import { test, describe } from 'node:test';
import { CssEngine } from '../src/core/parser/CssEngine';
import { TokenAnalyzer } from '../src/core/parser/TokenAnalyzer';

// ==========================================
// 1. CssEngine 自动化测试
// ==========================================
describe('CssEngine Test Suite', () => {
  const sampleCss = `
/* Global styles */
:root {
  --primary-color: #3b82f6;
  --font-size-base: 16px;
}

body {
  margin: 0;
  color: #111827;
  background-color: #ffffff;
}

.hero-btn {
  background-color: var(--primary-color);
  padding: 12px 24px;
  font-size: 16px;
  border-radius: 6px;
}

@media (max-width: 768px) {
  .hero-btn {
    padding: 8px 16px;
    font-size: 14px;
  }
}
`.trim();

  test('should parse CSS rules correctly', () => {
    const rules = CssEngine.parseCss(sampleCss, 'css/style.css');
    assert.ok(rules.length >= 4, 'Should parse at least 4 rules');

    const heroBtnRule = rules.find((r) => r.selector === '.hero-btn' && !r.mediaQuery);
    assert.ok(heroBtnRule, '.hero-btn rule should exist');
    assert.strictEqual(heroBtnRule.declarations['padding'], '12px 24px');
    assert.strictEqual(heroBtnRule.declarations['font-size'], '16px');

    const mobileRule = rules.find((r) => r.selector === '.hero-btn' && r.mediaQuery?.includes('768px'));
    assert.ok(mobileRule, 'Mobile query rule should exist');
    assert.strictEqual(mobileRule.declarations['font-size'], '14px');
  });

  test('should parse :root variables correctly', () => {
    const vars = CssEngine.parseRootVariables(sampleCss);
    assert.strictEqual(vars['--primary-color'], '#3b82f6');
    assert.strictEqual(vars['--font-size-base'], '16px');
  });

  test('should patch :root variable non-destructively', () => {
    const patched = CssEngine.patchRootVariable(sampleCss, '--primary-color', '#7c3aed');
    assert.ok(patched.includes('--primary-color: #7c3aed;'), 'Variable value should be updated');
    assert.ok(patched.includes('/* Global styles */'), 'Comments should be preserved');
    assert.ok(patched.includes('--font-size-base: 16px;'), 'Other variables should remain intact');
  });

  test('should patch declaration in-place preserving comments', () => {
    const patched = CssEngine.patchDeclaration(sampleCss, '.hero-btn', 'padding', '16px 32px');
    assert.ok(patched.includes('padding: 16px 32px;'), 'Declaration should be updated');
    assert.ok(patched.includes('/* Global styles */'), 'Original comments should not be wiped');
    assert.ok(patched.includes('font-size: 16px;'), 'Sibling declarations should be preserved');
  });

  test('should append new declaration into existing selector', () => {
    const patched = CssEngine.patchDeclaration(sampleCss, '.hero-btn', 'box-shadow', '0 4px 6px rgba(0,0,0,0.1)');
    assert.ok(patched.includes('box-shadow: 0 4px 6px rgba(0,0,0,0.1);'), 'New declaration should be appended');
    assert.ok(patched.includes('padding: 12px 24px;'), 'Existing declarations should remain');
  });

  test('should isolate interactive pseudo states (:hover)', () => {
    const patched = CssEngine.patchDeclaration(
      sampleCss,
      '.hero-btn',
      'background-color',
      '#1d4ed8',
      undefined,
      ':hover'
    );
    assert.ok(patched.includes('.hero-btn:hover {'), 'Should create .hero-btn:hover rule');
    assert.ok(patched.includes('background-color: #1d4ed8;'), 'Hover background should be set');
    assert.ok(patched.includes('background-color: var(--primary-color);'), 'Base rule remains untouched');
  });

  test('should patch scoped declaration within media query', () => {
    const patched = CssEngine.patchDeclaration(
      sampleCss,
      '.hero-btn',
      'font-size',
      '12px',
      'max-width: 768px'
    );
    assert.ok(patched.includes('font-size: 12px;'), 'Mobile font-size should be updated to 12px');
    assert.ok(patched.includes('font-size: 16px;'), 'Desktop base rule should still have 16px');
  });

  test('should append new media query block if it does not exist', () => {
    const patched = CssEngine.patchDeclaration(
      sampleCss,
      '.hero-btn',
      'display',
      'none',
      'prefers-color-scheme: dark'
    );
    assert.ok(patched.includes('@media (prefers-color-scheme: dark)'), 'New media block should be created');
    assert.ok(patched.includes('display: none;'), 'Declaration should be within new media query');
  });
});

// ==========================================
// 2. TokenAnalyzer 自动化测试
// ==========================================
describe('TokenAnalyzer Test Suite', () => {
  test('should find color candidates correctly from CSS string', () => {
    const css = `
      .card-1 { background: #3b82f6; color: #111827; }
      .card-2 { background: #3b82f6; color: #111827; border-color: #e5e7eb; }
      .card-3 { background: #3b82f6; color: #111827; }
      .badge { background: #3b82f6; }
    `;

    // 模拟简易 VFS
    const fakeVfs = {
      getCssFiles: () => [{ path: 'style.css', content: css }],
      getHtmlFiles: () => [],
      getFile: (p: string) => (p === 'style.css' ? { path: 'style.css', content: css } : null),
      updateContent: () => {},
    };

    const tokens = TokenAnalyzer.scanForColorTokens(fakeVfs as any);
    assert.ok(tokens.length >= 2, 'Should detect frequent colors');

    const blueToken = tokens.find((t) => t.value.toLowerCase() === '#3b82f6');
    assert.ok(blueToken, '#3b82f6 should be clustered');
    assert.strictEqual(blueToken.count, 4, 'Should count 4 occurrences of #3b82f6');

    const darkToken = tokens.find((t) => t.value.toLowerCase() === '#111827');
    assert.ok(darkToken, '#111827 should be clustered');
    assert.strictEqual(darkToken.count, 3, 'Should count 3 occurrences of #111827');
  });
});

// ==========================================
// 3. ProjectVFS 自动化测试
// ==========================================
import { ProjectVFS } from '../src/core/vfs/ProjectVFS';

describe('ProjectVFS File System Suite', () => {
  test('should create, rename, and delete files properly', () => {
    const vfs = new ProjectVFS();
    vfs.setFile('index.html', '<h1>Hello</h1>');
    vfs.setFile('about.html', '<h1>About</h1>');
    vfs.setFile('css/style.css', 'body { margin: 0; }');

    assert.strictEqual(vfs.getHtmlFiles().length, 2);
    assert.strictEqual(vfs.getCssFiles().length, 1);

    // 验证重命名
    const renameSuccess = vfs.renameFile('about.html', 'company.html');
    assert.ok(renameSuccess, 'renameFile should succeed');
    assert.strictEqual(vfs.getFile('about.html'), undefined);
    assert.ok(vfs.getFile('company.html'), 'company.html should exist');
    assert.strictEqual(vfs.getFile('company.html')?.content, '<h1>About</h1>');

    // 验证删除
    const deleteSuccess = vfs.deleteFile('company.html');
    assert.ok(deleteSuccess, 'deleteFile should succeed');
    assert.strictEqual(vfs.getFile('company.html'), undefined);
    assert.strictEqual(vfs.getHtmlFiles().length, 1);
  });
});

// ==========================================
// 4. SnapEngine 磁性吸附对齐算法测试 (PRD 72 节)
// ==========================================
import { SnapEngine } from '../src/core/layout/SnapEngine';

describe('SnapEngine Alignment Suite', () => {
  test('should snap to target element edges within 6px threshold', () => {
    // 待吸附元素：x: 102 (与目标元素 x: 100 仅差 2px，应吸附到 100)
    const current = { x: 102, y: 50, width: 100, height: 50 };
    const targets = [{ left: 100, top: 200, width: 200, height: 100, right: 300, bottom: 300 }];

    const result = SnapEngine.calculateSnap(current, targets, 6);
    assert.strictEqual(result.deltaX, -2, 'deltaX should snap left edge to 100');
    assert.strictEqual(result.deltaY, 0, 'deltaY should remain 0');
    assert.strictEqual(result.activeLines.length, 1, 'Should produce 1 vertical snap line');
    assert.strictEqual(result.activeLines[0].position, 100);
    assert.strictEqual(result.activeLines[0].type, 'vertical');
  });

  test('should snap center to center alignment', () => {
    // 待吸附元素中心：x + width/2 = 98 + 50 = 148
    // 目标中心：left + width/2 = 50 + 100 = 150 (差 2px，应吸附)
    const current = { x: 98, y: 10, width: 100, height: 40 };
    const targets = [{ left: 50, top: 100, width: 200, height: 100, right: 250, bottom: 200 }];

    const result = SnapEngine.calculateSnap(current, targets, 6);
    assert.strictEqual(result.deltaX, 2, 'Should snap center by +2px');
    assert.strictEqual(result.activeLines[0].position, 150);
  });

  test('should not snap if beyond threshold distance', () => {
    const current = { x: 120, y: 50, width: 100, height: 50 };
    const targets = [{ left: 100, top: 200, width: 200, height: 100, right: 300, bottom: 300 }];

    const result = SnapEngine.calculateSnap(current, targets, 6);
    assert.strictEqual(result.deltaX, 0);
    assert.strictEqual(result.deltaY, 0);
    assert.strictEqual(result.activeLines.length, 0);
  });
});

// ==========================================
// 5. CssEngine 伪元素与声明扣除测试 (PRD 42 & 67 节)
// ==========================================
describe('CssEngine Advanced Features Suite', () => {
  test('should patch pseudo elements ::before and ::after', () => {
    const css = `.btn { color: #fff; }`;
    const patchedBefore = CssEngine.patchDeclaration(css, '.btn', 'content', '""', undefined, '::before');
    assert.ok(patchedBefore.includes('.btn::before {'), 'Should generate .btn::before selector');
    assert.ok(patchedBefore.includes('content: "";'), 'Should contain content declaration');

    const patchedAfter = CssEngine.patchDeclaration(css, '.btn', 'content', '"★"', undefined, '::after');
    assert.ok(patchedAfter.includes('.btn::after {'), 'Should generate .btn::after selector');
    assert.ok(patchedAfter.includes('content: "★";'), 'Should contain content declaration');
  });

  test('should remove declaration cleanly in responsive media query', () => {
    const css = `
.card { padding: 24px; color: #333; }
@media (max-width: 768px) {
  .card {
    padding: 12px;
    font-size: 14px;
  }
}
    `.trim();

    // 移除 768px 断点下的 padding: 12px;
    const result = CssEngine.removeDeclaration(css, '.card', 'padding', 'max-width: 768px');
    assert.ok(!result.includes('padding: 12px;'), 'Mobile padding should be removed');
    assert.ok(result.includes('font-size: 14px;'), 'Sibling font-size declaration should remain');
    assert.ok(result.includes('padding: 24px;'), 'Desktop base padding should remain intact');
  });
});

// ==========================================
// 6. ProjectStorage 最近项目历史测试 (PRD 99 节)
// ==========================================
import { ProjectStorage } from '../src/adapter/projectStorage';

describe('ProjectStorage Persistence Suite', () => {
  // 模拟全局 localStorage 环境
  const store: Record<string, string> = {};
  (globalThis as any).window = {
    localStorage: {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, val: string) => { store[key] = val; },
      removeItem: (key: string) => { delete store[key]; },
    },
  };

  test('should record, sort, retrieve and remove recent projects', () => {
    ProjectStorage.clearAll();
    assert.strictEqual(ProjectStorage.getRecentProjects().length, 0);

    ProjectStorage.recordProject({
      name: 'Project Alpha',
      path: '/path/to/alpha',
      fileCount: 5,
      pageCount: 2,
      isNativeDirectory: true,
    });

    ProjectStorage.recordProject({
      name: 'Project Beta',
      path: '/path/to/beta',
      fileCount: 12,
      pageCount: 4,
      isNativeDirectory: true,
    });

    const list = ProjectStorage.getRecentProjects();
    assert.strictEqual(list.length, 2);
    // 最近添加的排在最前
    assert.strictEqual(list[0].name, 'Project Beta');
    assert.strictEqual(list[1].name, 'Project Alpha');

    // 移除其中一个
    ProjectStorage.removeProject(list[0].id);
    const updated = ProjectStorage.getRecentProjects();
    assert.strictEqual(updated.length, 1);
    assert.strictEqual(updated[0].name, 'Project Alpha');
  });
});

// ==========================================
// 7. ComponentDetector 实例解绑测试 (PRD 65 节)
// ==========================================
import { ComponentDetector, SymbolDefinition } from '../src/core/parser/ComponentDetector';
import { ResponsiveAutoFixer } from '../src/core/responsive/ResponsiveAutoFixer';
import { CrossPageSyncEngine } from '../src/core/parser/CrossPageSyncEngine';
import { ProjectVFS } from '../src/core/vfs/ProjectVFS';
import { VFSNode } from '../src/core/types';

describe('ComponentDetector Detach Instance Suite', () => {
  test('should detach an instance node properly from symbol definition', () => {
    const sym: SymbolDefinition = {
      id: 'sym_test',
      name: 'Card Symbol',
      masterNodeId: 'node_1',
      instanceNodeIds: ['node_2', 'node_3'],
    };

    // 解绑 node_2
    const updated = ComponentDetector.detachInstance(sym, 'node_2');
    assert.ok(updated !== null);
    assert.strictEqual(updated.masterNodeId, 'node_1');
    assert.deepStrictEqual(updated.instanceNodeIds, ['node_3']);

    // 解绑母版 node_1，node_3 自动升格为新母版
    const promoted = ComponentDetector.detachInstance(updated, 'node_1');
    assert.ok(promoted !== null);
    assert.strictEqual(promoted.masterNodeId, 'node_3');
    assert.strictEqual(promoted.instanceNodeIds.length, 0);

    // 解绑最后的唯一母版，Symbol 自动注销
    const destroyed = ComponentDetector.detachInstance(promoted, 'node_3');
    assert.strictEqual(destroyed, null, 'Symbol should be destroyed when no instances remain');
  });
});

// ==========================================
// 8. ResponsiveAutoFixer 自动化测试 (PRD 111~113 节)
// ==========================================
import { EditorNode } from '../src/core/types';

describe('ResponsiveAutoFixer Test Suite', () => {
  test('should detect fixed wide elements, nowrap flex, oversized headers, and rigid images', () => {
    const mockNodes = new Map<string, EditorNode>([
      [
        'node_card',
        {
          id: 'node_card',
          tag: 'div',
          name: 'Pricing Card',
          classes: ['pricing-card'],
          attributes: {},
          inlineStyles: {},
          computedStyles: { width: '600px' },
          childrenIds: ['node_h1', 'node_img'],
          parentId: null,
        },
      ],
      [
        'node_h1',
        {
          id: 'node_h1',
          tag: 'h1',
          name: 'Hero Title',
          classes: ['hero-title'],
          attributes: {},
          inlineStyles: {},
          computedStyles: { 'font-size': '48px', 'line-height': '56px' },
          childrenIds: [],
          parentId: 'node_card',
        },
      ],
      [
        'node_img',
        {
          id: 'node_img',
          tag: 'img',
          name: 'Hero Banner',
          classes: ['hero-banner'],
          attributes: { src: 'banner.png' },
          inlineStyles: {},
          computedStyles: { 'max-width': 'none' },
          childrenIds: [],
          parentId: 'node_card',
        },
      ],
      [
        'node_flex',
        {
          id: 'node_flex',
          tag: 'div',
          name: 'Nav Links',
          classes: ['nav-links'],
          attributes: {},
          inlineStyles: {},
          computedStyles: { display: 'flex', 'flex-direction': 'row', 'flex-wrap': 'nowrap' },
          childrenIds: ['node_c1', 'node_c2', 'node_c3'],
          parentId: null,
        },
      ],
    ]);

    const issues = ResponsiveAutoFixer.inspectAndDetectIssues(mockNodes, []);
    assert.strictEqual(issues.length, 4, 'Should identify all 4 responsive issues');

    const fixedWidthIssue = issues.find((i) => i.nodeId === 'node_card');
    assert.ok(fixedWidthIssue);
    assert.strictEqual(fixedWidthIssue.issueType, 'fixed_width');

    const headerIssue = issues.find((i) => i.nodeId === 'node_h1');
    assert.ok(headerIssue);
    assert.strictEqual(headerIssue.issueType, 'large_font');

    const imgIssue = issues.find((i) => i.nodeId === 'node_img');
    assert.ok(imgIssue);
    assert.strictEqual(imgIssue.issueType, 'unresponsive_image');

    const flexIssue = issues.find((i) => i.nodeId === 'node_flex');
    assert.ok(flexIssue);
    assert.strictEqual(flexIssue.issueType, 'flex_overflow');

    // 验证生成的 CSS 补丁
    const cssPatch = ResponsiveAutoFixer.generatePatchedCss('/* base styles */', issues, 'max-width: 768px');
    assert.ok(cssPatch.includes('@media (max-width: 768px) {'));
    assert.ok(cssPatch.includes('.pricing-card {'));
    assert.ok(cssPatch.includes('max-width: 100%'));
    assert.ok(cssPatch.includes('.hero-title {'));
    assert.ok(cssPatch.includes('font-size: 1.75rem'));
    assert.ok(cssPatch.includes('.hero-banner {'));
    assert.ok(cssPatch.includes('.nav-links {'));
    assert.ok(cssPatch.includes('flex-direction: column'));
  });

  test('should return empty list when no issues present', () => {
    const compliantNodes = new Map<string, EditorNode>([
      [
        'node_ok',
        {
          id: 'node_ok',
          tag: 'div',
          name: 'Container',
          classes: ['container'],
          attributes: {},
          inlineStyles: {},
          computedStyles: { width: '100%', 'max-width': '100%' },
          childrenIds: [],
          parentId: null,
        },
      ],
    ]);
    const issues = ResponsiveAutoFixer.inspectAndDetectIssues(compliantNodes, []);
    assert.strictEqual(issues.length, 0);
    const css = ResponsiveAutoFixer.generatePatchedCss('/* base */', issues);
    assert.strictEqual(css, '/* base */');
  });
});

// ==========================================
// 9. CrossPageSyncEngine 自动化测试 (PRD 78 节)
// ==========================================
describe('CrossPageSyncEngine Test Suite', () => {
  test('should scan occurrences and batch sync across HTML pages', () => {
    // 确保 Node 环境具备极简 DOMParser 模拟环境
    if (typeof (globalThis as any).DOMParser === 'undefined') {
      class TestElement {
        tagName: string;
        className: string = '';
        private _innerHTML: string = '';
        attributes: Record<string, string> = {};
        children: TestElement[] = [];

        constructor(tag: string) {
          this.tagName = tag.toUpperCase();
        }

        get innerHTML(): string {
          return this._innerHTML;
        }

        set innerHTML(val: string) {
          this._innerHTML = val;
          this.children = [];
        }

        getAttribute(name: string) {
          return this.attributes[name] || null;
        }

        setAttribute(name: string, value: string) {
          this.attributes[name] = value;
        }

        get outerHTML(): string {
          const attrs = Object.entries(this.attributes).map(([k, v]) => ` ${k}="${v}"`).join('');
          const classAttr = this.className ? ` class="${this.className}"` : '';
          const childrenHtml = this.children.length > 0
            ? this.children.map((c) => c.outerHTML).join('')
            : this.innerHTML;
          return `<${this.tagName.toLowerCase()}${classAttr}${attrs}>${childrenHtml}</${this.tagName.toLowerCase()}>`;
        }

        querySelector(selector: string): TestElement | null {
          if (selector.startsWith('.')) {
            const cls = selector.slice(1);
            if (this.className.split(/\s+/).includes(cls)) return this;
          } else if (selector.startsWith('[data-vfs-id=')) {
            const idMatch = selector.match(/data-vfs-id="([^"]+)"/);
            if (idMatch && this.attributes['data-vfs-id'] === idMatch[1]) return this;
          } else if (this.tagName.toLowerCase() === selector.toLowerCase()) {
            return this;
          }

          for (const child of this.children) {
            const res = child.querySelector(selector);
            if (res) return res;
          }
          return null;
        }
      }

      class TestDocument {
        documentElement: TestElement = new TestElement('html');
        body: TestElement = new TestElement('body');

        querySelector(selector: string) {
          return this.documentElement.querySelector(selector);
        }
      }

      class TestDOMParser {
        parseFromString(htmlStr: string, _type: string) {
          const doc = new TestDocument();
          const headerMatch = htmlStr.match(/<header([^>]*)>([\s\S]*?)<\/header>/i);
          if (headerMatch) {
            const headerEl = new TestElement('header');
            const attrStr = headerMatch[1];
            const classMatch = attrStr.match(/class="([^"]*)"/i);
            if (classMatch) headerEl.className = classMatch[1];
            const idMatch = attrStr.match(/data-vfs-id="([^"]*)"/i);
            if (idMatch) headerEl.setAttribute('data-vfs-id', idMatch[1]);
            headerEl.innerHTML = headerMatch[2];
            doc.documentElement.children.push(headerEl);
          }
          return doc;
        }
      }

      (globalThis as any).DOMParser = TestDOMParser;
    }

    const vfs = new ProjectVFS();
    const indexHtml = `<!DOCTYPE html><html><head><title>Home</title></head><body><header class="site-header" data-vfs-id="hdr_1"><h1>Old Home Title</h1></header><main><p>Home body</p></main></body></html>`;
    const aboutHtml = `<!DOCTYPE html><html><head><title>About</title></head><body><header class="site-header" data-vfs-id="hdr_2"><h1>Old About Title</h1></header><main><p>About body</p></main></body></html>`;

    vfs.setFile('index.html', indexHtml);
    vfs.setFile('about.html', aboutHtml);
    vfs.setFile('styles/main.css', 'body { margin: 0; }');

    const sourceNode: EditorNode = {
      id: 'hdr_1',
      tag: 'header',
      name: 'Site Header',
      classes: ['site-header'],
      attributes: {},
      inlineStyles: {},
      computedStyles: {},
      childrenIds: [],
      parentId: null,
    };

    // 扫描匹配 .site-header 的组件
    const matches = CrossPageSyncEngine.findCrossPageMatches(vfs, 'index.html', sourceNode);
    assert.strictEqual(matches.length, 1, 'Should find header match in about.html');
    assert.strictEqual(matches[0].pagePath, 'about.html');
    assert.strictEqual(matches[0].hasMatchingSelector, true);

    // 执行跨页面同步覆盖
    const updatedSourceHtml = `<!DOCTYPE html><html><head><title>Home</title></head><body><header class="site-header brand-new" data-vfs-id="hdr_1"><h1>Brand New Universal Title</h1></header><main><p>Home body</p></main></body></html>`;
    const rollbackMap = CrossPageSyncEngine.syncNodeToTargetPages(
      vfs,
      updatedSourceHtml,
      'hdr_1',
      '.site-header',
      ['about.html']
    );

    // 验证 about.html 已被原子更新
    const updatedAbout = vfs.getFile('about.html')?.content || '';
    assert.ok(updatedAbout.includes('Brand New Universal Title'));

    // 验证 rollbackMap 可用于撤销
    assert.ok(rollbackMap['about.html']);
    assert.ok(rollbackMap['about.html'].prev.includes('Old About Title'));
    assert.ok(rollbackMap['about.html'].next.includes('Brand New Universal Title'));
  });
});

// ==========================================
// 10. CssEngine 复杂媒体查询定位回归测试 (P1 缺陷修复验证)
// ==========================================
describe('CssEngine Complex Media Query Positioning Suite', () => {
  const multiMediaCss = `
.header { font-size: 18px; }

@media (max-width: 768px) {
  .header { font-size: 16px; color: #333; }
  .nav { display: none; }
}

.footer { padding: 20px; }

@media (max-width: 480px) {
  .header { font-size: 14px; }
}

.tail-rule { margin: 0; }
`.trim();

  test('should patch declaration inside a media query located in the middle of file', () => {
    const patched = CssEngine.patchDeclaration(
      multiMediaCss,
      '.header',
      'color',
      '#ff0000',
      'max-width: 768px'
    );

    // 验证 768px 内部的值被更新
    assert.ok(patched.includes('color: #ff0000;'), 'Should update color inside 768px query');
    // 验证后续规则未被吞噬
    assert.ok(patched.includes('.footer { padding: 20px; }'), 'Subsequent .footer rule must remain intact');
    assert.ok(patched.includes('@media (max-width: 480px)'), 'Subsequent 480px media query must remain intact');
    assert.ok(patched.includes('.tail-rule { margin: 0; }'), 'Tail rule must remain intact');
    // 验证没有在末尾追加重复的 media 块
    const count768 = (patched.match(/768px/g) || []).length;
    assert.strictEqual(count768, 1, 'Should not duplicate 768px media block at the end');
  });

  test('should remove declaration inside middle media query without breaking subsequent rules', () => {
    const removed = CssEngine.removeDeclaration(
      multiMediaCss,
      '.header',
      'color',
      'max-width: 768px'
    );

    assert.ok(!removed.includes('color: #333;'), 'color declaration should be cleanly removed');
    assert.ok(removed.includes('font-size: 16px;'), 'Sibling font-size inside media query must remain');
    assert.ok(removed.includes('.footer { padding: 20px; }'), 'Subsequent .footer rule must remain');
    assert.ok(removed.includes('.tail-rule { margin: 0; }'), 'Tail rule must remain');
  });
});

// ==========================================
// 11. TokenAnalyzer 边界提取防误伤测试 (P1 缺陷修复验证)
// ==========================================
describe('TokenAnalyzer Boundary Precision Suite', () => {
  test('should NOT replace longer hex colors like #ffffff when replacing #fff', () => {
    const cssWithMultipleHex = `
:root {
  --existing-var: 10px;
}
.white-box { background-color: #fff; }
.full-white-box { background-color: #ffffff; color: #fff; }
.semi-white-box { border-color: #fffffa; }
`.trim();

    let finalContent = cssWithMultipleHex;
    const fakeVfs = {
      getCssFiles: () => [{ path: 'main.css', content: finalContent }],
      getFile: (p: string) => (p === 'main.css' ? { path: 'main.css', content: finalContent } : null),
      updateContent: (_path: string, newContent: string) => {
        finalContent = newContent;
      },
    };

    const affected = TokenAnalyzer.extractTokenAndReplace(fakeVfs as any, '#fff', '--color-white');
    assert.strictEqual(affected.length, 1);
    // 关键断言：#ffffff 绝对不能被变成 var(--color-white)fff !
    assert.ok(!finalContent.includes('var(--color-white)fff'), 'Must not corrupt #ffffff into var(--color-white)fff');
    assert.ok(!finalContent.includes('var(--color-white)ffa'), 'Must not corrupt #fffffa into var(--color-white)ffa');
    assert.ok(finalContent.includes('background-color: #ffffff;'), 'Exact #ffffff must be preserved');
    assert.ok(finalContent.includes('border-color: #fffffa;'), 'Exact #fffffa must be preserved');
    assert.ok(finalContent.includes('background-color: var(--color-white);'), 'Exact #fff must be replaced');
    assert.ok(finalContent.includes('color: var(--color-white);'), 'Exact #fff color must be replaced');
  });
});

// ==========================================
// 12. HtmlSourceEngine 核心增量更新测试 (P2 缺陷修复验证)
// ==========================================
import { HtmlSourceEngine } from '../src/core/parser/HtmlSourceEngine';
import { RuntimeBridge } from '../src/core/bridge/RuntimeBridge';

describe('HtmlSourceEngine Core Engine Suite', () => {
  test('should generate compliant unique IDs with tag prefix', () => {
    const id1 = HtmlSourceEngine.generateId('button');
    const id2 = HtmlSourceEngine.generateId('div');
    assert.ok(id1.startsWith('vfs_button_'));
    assert.ok(id2.startsWith('vfs_div_'));
    assert.notStrictEqual(id1, id2);
  });

  test('should infer human-readable semantic names', () => {
    const createMockElement = (tag: string, classNames: string[] = [], text = '', id = '') => {
      return {
        tagName: tag.toUpperCase(),
        id,
        classList: classNames,
        getAttribute: (attr: string) => (attr === 'role' ? null : null),
        textContent: text,
      } as any;
    };

    assert.strictEqual(HtmlSourceEngine.inferSemanticName(createMockElement('header')), 'Header');
    assert.strictEqual(HtmlSourceEngine.inferSemanticName(createMockElement('nav')), 'Navigation');
    assert.strictEqual(HtmlSourceEngine.inferSemanticName(createMockElement('button', [], 'Sign Up')), 'Button: "Sign Up"');
    assert.strictEqual(HtmlSourceEngine.inferSemanticName(createMockElement('h1', [], 'Welcome to VFS')), 'H1: Welcome to VFS');
  });

  test('should patch node text in HTML string accurately', () => {
    const html = `<div class="container"><h1 data-vfs-id="vfs_h1_123">Old Title</h1><p>Description</p></div>`;
    const patched = HtmlSourceEngine.patchNodeText(html, 'vfs_h1_123', 'New Upgraded Title');
    assert.ok(patched.includes('<h1 data-vfs-id="vfs_h1_123">New Upgraded Title</h1>'));
    assert.ok(patched.includes('<p>Description</p>'));
  });

  test('should patch node classes in HTML string accurately', () => {
    const html = `<button data-vfs-id="vfs_btn_1" class="btn old-class">Click</button>`;
    const patched = HtmlSourceEngine.patchNodeClasses(html, 'vfs_btn_1', ['btn', 'btn-primary', 'shadow']);
    assert.ok(patched.includes('class="btn btn-primary shadow"'));
    assert.ok(patched.includes('data-vfs-id="vfs_btn_1"'));
  });
});

// ==========================================
// 13. ProjectVFS HTML 导出脱敏测试 (PRD 3.1 & 7.1 节)
// ==========================================
describe('ProjectVFS HTML Sanitization Suite', () => {
  test('should cleanly strip all data-vfs-id attributes and bridge scripts on export', () => {
    const dirtyHtml = `
<!DOCTYPE html>
<html>
<head>
  <title>Clean Test</title>
  <style id="__vfs_media_simulation__">:root { color-scheme: dark !important; }</style>
  <style id="__vfs_hot_patch__">.btn { color: red; }</style>
</head>
<body data-vfs-id="vfs_body_root">
  <div data-vfs-id="vfs_div_100" class="container">
    <h1 data-vfs-id="vfs_h1_101">Title</h1>
    <button data-vfs-id='vfs_btn_102'>Click</button>
  </div>
  <script id="__vfs_bridge_script__">console.log("bridge");</script>
</body>
</html>
    `.trim();

    const clean = ProjectVFS.exportCleanHtml(dirtyHtml);

    assert.ok(!clean.includes('data-vfs-id'), 'Must not contain any data-vfs-id attribute');
    assert.ok(!clean.includes('__vfs_bridge_script__'), 'Must not contain injected bridge script');
    assert.ok(!clean.includes('__vfs_media_simulation__'), 'Must not contain media simulation style');
    assert.ok(!clean.includes('__vfs_hot_patch__'), 'Must not contain hot patch style');
    assert.ok(clean.includes('<body'), 'Must preserve HTML structure');
    assert.ok(clean.includes('class="container"'), 'Must preserve classes and other attributes');
    assert.ok(clean.includes('<h1'), 'Must preserve DOM tags');
  });
});

// ==========================================
// 14. 网页内嵌样式解析与拖拽导入测试
// ==========================================
describe('Embedded Style & FileDrop Suite', () => {
  test('should parse rules and :root variables inside embedded <style> tags', () => {
    const htmlWithStyles = `
<!DOCTYPE html>
<html>
<head>
  <style>
    :root {
      --accent: #6366f1;
    }
    .hero-heading {
      font-size: 32px;
      color: var(--accent);
    }
  </style>
</head>
<body>
  <h1 class="hero-heading">Welcome</h1>
</body>
</html>
    `.trim();

    const styleTagRegex = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
    let match = styleTagRegex.exec(htmlWithStyles);
    assert.ok(match, 'Should find <style> block');

    const rules = CssEngine.parseCss(match[1], '<style #1>');
    assert.ok(rules.some((r) => r.selector === '.hero-heading'), 'Should parse .hero-heading selector');

    const vars = CssEngine.parseRootVariables(match[1]);
    assert.strictEqual(vars['--accent'], '#6366f1', 'Should parse :root variable inside style tag');
  });
});

// ==========================================
// 15. HtmlSourceEngine 鲁棒性与 Void 元素防护测试 (P1 修复验证)
// ==========================================
describe('HtmlSourceEngine Advanced Robustness Suite', () => {
  test('should safely reject patchNodeText on void elements without corrupting outer closing tags', () => {
    const htmlWithVoid = `<div class="wrapper"><input data-vfs-id="vfs_input_99" type="text" value="OldVal"></div>`;
    const result = HtmlSourceEngine.patchNodeText(htmlWithVoid, 'vfs_input_99', 'CorruptText');
    // 关键断言：自闭合 void 元素不应破坏外层的 </div>
    assert.strictEqual(result, htmlWithVoid, 'Void elements must not be corrupted by patchNodeText');
    assert.ok(result.includes('</div>'), 'Outer closing tag must remain intact');
  });

  test('should pair opening and closing tags strictly using backreferences', () => {
    const nestedHtml = `<div data-vfs-id="vfs_parent_1"><span data-vfs-id="vfs_child_1">original child</span></div>`;
    const result = HtmlSourceEngine.patchNodeText(nestedHtml, 'vfs_child_1', 'updated child text');
    assert.ok(result.includes('<span data-vfs-id="vfs_child_1">updated child text</span>'));
    assert.ok(result.includes('</div>'), 'Parent closing div must not be consumed');
  });
});

// ==========================================
// 16. RuntimeBridge 安全通信与样式层叠性测试 (P1 修复验证)
// ==========================================
describe('RuntimeBridge Security & Sandbox Style Integrity Suite', () => {
  test('should contain origin validation guarding against cross-window spoofing', () => {
    const bridgeScript = RuntimeBridge.getInjectedScript();
    assert.ok(
      bridgeScript.includes('e.source !== window.parent'),
      'Runtime bridge script must validate postMessage source === window.parent'
    );
  });

  test('should clear competing inline styles during hot patch to preserve selector specificity', () => {
    const bridgeScript = RuntimeBridge.getInjectedScript();
    assert.ok(
      bridgeScript.includes('removeProperty(data.prop)'),
      'Runtime bridge script must remove inline styles to avoid breaking external CSS specificity and undo'
    );
  });
});


