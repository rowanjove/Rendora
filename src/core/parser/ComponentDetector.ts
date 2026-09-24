import { EditorNode } from '../types';
import { HtmlSourceEngine } from './HtmlSourceEngine';

export interface SymbolDefinition {
  id: string;
  name: string;
  masterNodeId: string;
  instanceNodeIds: string[];
}

export interface DetectedComponentPattern {
  name: string;
  nodeIds: string[];
  sampleTag: string;
  primaryClass?: string;
}

export class ComponentDetector {
  /**
   * 自动扫描 DOM 树中结构和类名高度相似的重复组件组（如 Card × 3, NavLink × 4）
   */
  public static detectPatterns(nodes: Map<string, EditorNode>): DetectedComponentPattern[] {
    const classGroups: Map<string, string[]> = new Map();
    const UTILITY_CLASSES = new Set([
      'flex', 'inline-flex', 'grid', 'inline-grid', 'block', 'inline-block', 'hidden',
      'relative', 'absolute', 'fixed', 'sticky',
      'w-full', 'h-full', 'min-h-screen', 'max-w-full',
      'container', 'row', 'col',
      'items-center', 'justify-between', 'justify-center',
    ]);

    for (const [id, node] of nodes.entries()) {
      if (node.classes.length > 0) {
        const significant =
          node.classes.find(
            (c) =>
              !UTILITY_CLASSES.has(c.toLowerCase()) &&
              !/^(p|m|px|py|pt|pb|pl|pr|mx|my|mt|mb|ml|mr|text|bg|border|rounded|gap|space|w|h|z)-\d+/i.test(c)
          ) || node.classes[0];

        if (!classGroups.has(significant)) {
          classGroups.set(significant, []);
        }
        classGroups.get(significant)!.push(id);
      }
    }

    const patterns: DetectedComponentPattern[] = [];
    for (const [cls, ids] of classGroups.entries()) {
      // 只要同类名出现 2 次及以上，即可作为潜在的组件模式
      if (ids.length >= 2) {
        const firstNode = nodes.get(ids[0]);
        patterns.push({
          name: `${cls.charAt(0).toUpperCase() + cls.slice(1)} Group`,
          nodeIds: ids,
          sampleTag: firstNode?.tag || 'div',
          primaryClass: cls,
        });
      }
    }

    return patterns;
  }

  /**
   * 将 Symbol 母版的内容同步给其余所有实例节点
   */
  public static syncMasterToInstances(
    html: string,
    masterNodeId: string,
    instanceNodeIds: string[]
  ): string {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    const masterEl = doc.querySelector(`[data-vfs-id="${masterNodeId}"]`);
    if (!masterEl) return html;

    const masterInnerHtml = masterEl.innerHTML;
    const masterClasses = masterEl.className;

    for (const instId of instanceNodeIds) {
      if (instId === masterNodeId) continue;
      const instEl = doc.querySelector(`[data-vfs-id="${instId}"]`);
      if (instEl) {
        instEl.className = masterClasses;
        instEl.innerHTML = masterInnerHtml;
        // 为同步过来的全部子节点重新分配唯一的 data-vfs-id，防止 ID 冲突
        if (typeof instEl.querySelectorAll === 'function') {
          const childrenWithId = instEl.querySelectorAll('[data-vfs-id]');
          childrenWithId.forEach((child) => {
            child.setAttribute('data-vfs-id', HtmlSourceEngine.generateId(child.tagName.toLowerCase()));
          });
        }
      }
    }

    if (html.toLowerCase().includes('<!doctype') || html.toLowerCase().includes('<html')) {
      return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
    }
    return doc.body.innerHTML;
  }

  /**
   * 解绑某个 Symbol 实例节点 (PRD 65 节 Detach Instance)
   */
  public static detachInstance(symbol: SymbolDefinition, instanceId: string): SymbolDefinition | null {
    if (symbol.instanceNodeIds.includes(instanceId)) {
      return {
        ...symbol,
        instanceNodeIds: symbol.instanceNodeIds.filter((id) => id !== instanceId),
      };
    }
    if (symbol.masterNodeId === instanceId) {
      if (symbol.instanceNodeIds.length > 0) {
        return {
          ...symbol,
          masterNodeId: symbol.instanceNodeIds[0],
          instanceNodeIds: symbol.instanceNodeIds.slice(1),
        };
      }
      return null; // 无剩余实例，Symbol 销毁
    }
    return symbol;
  }
}
