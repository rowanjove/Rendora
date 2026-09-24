import { ProjectVFS } from '../vfs/ProjectVFS';
import { EditorNode } from '../types';
import { HtmlSourceEngine } from './HtmlSourceEngine';

export interface CrossPageMatch {
  pagePath: string;
  pageName: string;
  hasMatchingSelector: boolean;
  selector: string;
}

const UTILITY_CLASSES = new Set([
  'flex', 'inline-flex', 'grid', 'inline-grid', 'block', 'inline-block', 'hidden',
  'relative', 'absolute', 'fixed', 'sticky',
  'w-full', 'h-full', 'min-h-screen', 'max-w-full',
  'container', 'row', 'col',
  'items-center', 'justify-between', 'justify-center',
]);

export function inferSignificantSelector(node: EditorNode): string {
  if (node.attributes?.id) {
    return `#${node.attributes.id}`;
  }
  const significant = node.classes.find(
    (c) =>
      !UTILITY_CLASSES.has(c.toLowerCase()) &&
      !/^(p|m|px|py|pt|pb|pl|pr|mx|my|mt|mb|ml|mr|text|bg|border|rounded|gap|space|w|h|z)-\d+/i.test(c)
  );
  if (significant) return `.${significant}`;
  if (node.classes.length > 0) return `.${node.classes[0]}`;
  return node.tag;
}

export class CrossPageSyncEngine {
  /**
   * 自动探测某个组件或节点在其他所有 HTML 页面中的复用出现情况
   */
  public static findCrossPageMatches(
    vfs: ProjectVFS,
    currentPagePath: string,
    node: EditorNode
  ): CrossPageMatch[] {
    const htmlFiles = vfs.getHtmlFiles();
    const selector = inferSignificantSelector(node);
    const matches: CrossPageMatch[] = [];

    const parser = new DOMParser();

    for (const hf of htmlFiles) {
      if (hf.path === currentPagePath) continue;

      try {
        const doc = parser.parseFromString(hf.content, 'text/html');
        const matched = doc.querySelector(selector) !== null;

        matches.push({
          pagePath: hf.path,
          pageName: hf.name,
          hasMatchingSelector: matched,
          selector,
        });
      } catch {
        // 忽略解析异常
      }
    }

    return matches;
  }

  /**
   * 将当前节点的最全最新内容批量热同步到目标页面列表中 (PRD 78 节)
   */
  public static syncNodeToTargetPages(
    vfs: ProjectVFS,
    sourceHtml: string,
    sourceNodeId: string,
    selector: string,
    targetPagePaths: string[]
  ): Record<string, { prev: string; next: string }> {
    const parser = new DOMParser();
    const sourceDoc = parser.parseFromString(sourceHtml, 'text/html');
    const sourceEl = sourceDoc.querySelector(`[data-vfs-id="${sourceNodeId}"]`);
    if (!sourceEl) return {};

    const sourceInner = sourceEl.innerHTML;
    const sourceClasses = sourceEl.className;
    const rollbackMap: Record<string, { prev: string; next: string }> = {};

    for (const path of targetPagePaths) {
      const file = vfs.getFile(path);
      if (!file) continue;

      try {
        const doc = parser.parseFromString(file.content, 'text/html');
        const targetEl = doc.querySelector(selector);
        if (targetEl) {
          const prev = file.content;
          targetEl.className = sourceClasses;
          targetEl.innerHTML = sourceInner;
          // 为目标页面新同步的子节点重新生成唯一 data-vfs-id，防止与源页面冲突
          if (typeof targetEl.querySelectorAll === 'function') {
            const childrenWithId = targetEl.querySelectorAll('[data-vfs-id]');
            childrenWithId.forEach((child) => {
              child.setAttribute('data-vfs-id', HtmlSourceEngine.generateId(child.tagName.toLowerCase()));
            });
          }

          let next = doc.documentElement.outerHTML;
          if (prev.toLowerCase().includes('<!doctype')) {
            next = '<!DOCTYPE html>\n' + next;
          }

          vfs.updateContent(path, next);
          rollbackMap[path] = { prev, next };
        }
      } catch (err) {
        console.error(`Failed to sync to ${path}:`, err);
      }
    }

    return rollbackMap;
  }
}
