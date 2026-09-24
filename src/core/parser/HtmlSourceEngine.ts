import { EditorNode } from '../types';

const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

export class HtmlSourceEngine {
  private static idCounter = 1;

  public static generateId(tag: string = 'node'): string {
    const timestamp = Date.now().toString(36).slice(-4);
    return `vfs_${tag}_${timestamp}_${this.idCounter++}`;
  }

  /**
   * 将 HTML 解析并注入唯一 `data-vfs-id`，同时提取出层级树结构
   * 支持通过 existingNodes 进行节点 ID 智能对齐保活 (Reconciliation)，
   * 防止外部/代码面板修改 HTML 时重新生成全量新 ID 导致选区丢失或 Symbol 失效。
   */
  public static parseAndIndex(
    html: string,
    existingNodes?: Map<string, EditorNode>
  ): {
    instrumentedHtml: string;
    nodes: Map<string, EditorNode>;
    rootId: string;
  } {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const nodes = new Map<string, EditorNode>();

    // 建立旧节点池以供匹配对齐
    const usedExistingIds = new Set<string>();
    const oldNodeList = existingNodes ? Array.from(existingNodes.values()) : [];

    const body = doc.body;
    let rootId = '';

    const walk = (el: Element, parentId: string | null, siblingIndex: number): string => {
      const tag = el.tagName.toLowerCase();
      // 忽略不需要可视化的内部系统节点
      if (tag === 'script' || tag === 'style') {
        return '';
      }

      let vfsId = el.getAttribute('data-vfs-id');

      // 若节点本身没有 data-vfs-id，尝试从 existingNodes 中对齐已有 ID
      if (!vfsId && existingNodes && existingNodes.size > 0) {
        // 1. 尝试匹配同父级下相同 tag 及索引的旧节点
        const candidate = oldNodeList.find(
          (old) =>
            !usedExistingIds.has(old.id) &&
            old.tag === tag &&
            old.parentId === parentId
        );
        if (candidate) {
          vfsId = candidate.id;
          usedExistingIds.add(vfsId);
        }
      }

      if (!vfsId) {
        vfsId = this.generateId(tag);
      } else {
        usedExistingIds.add(vfsId);
      }

      el.setAttribute('data-vfs-id', vfsId);

      if (!rootId && el === body) {
        rootId = vfsId;
      }

      const classes = Array.from(el.classList);
      const attributes: Record<string, string> = {};
      for (let i = 0; i < el.attributes.length; i++) {
        const attr = el.attributes[i];
        if (attr.name !== 'data-vfs-id') {
          attributes[attr.name] = attr.value;
        }
      }

      const childrenIds: string[] = [];
      for (let i = 0; i < el.children.length; i++) {
        const childId = walk(el.children[i], vfsId, i);
        if (childId) {
          childrenIds.push(childId);
        }
      }

      // 获取当前节点直接文本内容（排除子元素自身的大段文本）
      let textContent = '';
      if (el.children.length === 0) {
        textContent = el.textContent?.trim() || '';
      }

      const nodeName = this.inferSemanticName(el);

      const editorNode: EditorNode = {
        id: vfsId,
        tag,
        name: nodeName,
        classes,
        attributes,
        textContent,
        parentId,
        childrenIds,
      };

      nodes.set(vfsId, editorNode);
      return vfsId;
    };

    if (body) {
      walk(body, null, 0);
    }

    // 序列化回带 data-vfs-id 的 HTML 字符串
    let instrumentedHtml = '';
    
    // 如果原 HTML 包含完整的 doctype 和 html，保留结构
    if (html.toLowerCase().includes('<!doctype') || html.toLowerCase().includes('<html')) {
      instrumentedHtml = '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
    } else {
      instrumentedHtml = doc.body.innerHTML;
    }

    return {
      instrumentedHtml,
      nodes,
      rootId: rootId || 'body',
    };
  }

  /**
   * 智能语义命名 (依据 PRD 21 节)
   * 告别死板的 div/div/div，根据 ARIA, ID, Class, 文本及 DOM 结构生成人类易读的组件名
   */
  public static inferSemanticName(el: Element): string {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : '';
    const classList = Array.from(el.classList).join(' ').toLowerCase();
    const role = el.getAttribute('role')?.toLowerCase();

    // 1. 优先语义标签
    if (tag === 'header') return 'Header';
    if (tag === 'footer') return 'Footer';
    if (tag === 'nav') return 'Navigation';
    if (tag === 'main') return 'Main Content';
    if (tag === 'article') return 'Article';
    if (tag === 'aside') return 'Sidebar';
    if (tag === 'section') {
      if (classList.includes('hero')) return 'Hero Section';
      if (classList.includes('feature')) return 'Features Section';
      if (classList.includes('pricing')) return 'Pricing Section';
      if (classList.includes('testimoni')) return 'Testimonials';
      if (classList.includes('cta')) return 'CTA Banner';
      return 'Section';
    }

    // 2. 常见语义类名
    if (classList.includes('hero')) return 'Hero Block';
    if (classList.includes('navbar') || classList.includes('nav-bar')) return 'Navbar';
    if (classList.includes('logo')) return 'Logo';
    if (classList.includes('card')) return 'Card';
    if (classList.includes('badge')) return 'Badge';
    if (classList.includes('avatar')) return 'Avatar';
    if (classList.includes('btn') || classList.includes('button') || tag === 'button') {
      const text = el.textContent?.trim();
      return text && text.length < 15 ? `Button: "${text}"` : 'Button';
    }
    if (tag.match(/^h[1-6]$/)) {
      const text = el.textContent?.trim();
      return text && text.length < 18 ? `${tag.toUpperCase()}: ${text}` : `${tag.toUpperCase()} Heading`;
    }
    if (tag === 'p') {
      const text = el.textContent?.trim();
      return text && text.length < 18 ? `Text: "${text}"` : 'Paragraph';
    }
    if (tag === 'img') {
      const alt = el.getAttribute('alt');
      return alt ? `Image (${alt})` : 'Image';
    }
    if (tag === 'svg') return 'Icon / SVG';
    if (tag === 'input') return `Input (${el.getAttribute('type') || 'text'})`;
    if (tag === 'a') {
      const text = el.textContent?.trim();
      return text && text.length < 15 ? `Link: "${text}"` : 'Link';
    }
    if (tag === 'ul' || tag === 'ol') return 'List';
    if (tag === 'li') return 'List Item';

    // 3. 回退为 tag + 关键类名
    if (el.classList.length > 0) {
      const primaryClass = el.classList[0];
      return `${primaryClass.charAt(0).toUpperCase() + primaryClass.slice(1)}`;
    }

    return tag.toUpperCase();
  }

  /**
   * 精确 Patch 节点文本（不重置整个文件）
   */
  public static patchNodeText(html: string, vfsId: string, newText: string): string {
    // 严格同标签反向引用配对：捕获标签名并在尾部使用 \2 匹配，防止匹配到外层父级容器的闭合标签
    const regex = new RegExp(`(<([a-zA-Z0-9_-]+)[^>]*data-vfs-id=["']${vfsId}["'][^>]*>)([\\s\\S]*?)(<\\/\\2>)`, 'i');
    const match = html.match(regex);
    if (match) {
      const openTag = match[1];
      const tagName = match[2].toLowerCase();
      const oldText = match[3];
      const closeTag = match[4];

      // Void 元素（如 input, img）不包含闭合标签与文本内容，直接跳过
      if (VOID_ELEMENTS.has(tagName)) {
        return html;
      }

      // 如果内部只有纯文本或无子标签，直接正则替换保持最小变动
      if (!oldText.includes('<')) {
        return html.replace(regex, `${openTag}${newText}${closeTag}`);
      }
    }

    // 包含子标签或复杂结构时，使用精确的 DOMParser 处理
    return this.domFallbackPatch(html, vfsId, (el) => {
      const tagName = el.tagName.toLowerCase();
      if (VOID_ELEMENTS.has(tagName)) return;

      const firstTextNode = Array.from(el.childNodes).find(
        (n) => n.nodeType === 3 /* Node.TEXT_NODE */
      );
      if (firstTextNode) {
        firstTextNode.textContent = newText;
      } else if (el.children.length === 0) {
        el.textContent = newText;
      } else {
        el.insertBefore(el.ownerDocument.createTextNode(newText), el.firstChild);
      }
    });
  }

  /**
   * 精确 Patch 节点类名
   */
  public static patchNodeClasses(html: string, vfsId: string, classes: string[]): string {
    const classStr = classes.join(' ');
    const tagRegex = new RegExp(`(<[a-zA-Z0-9_-]+[^>]*data-vfs-id=["']${vfsId}["'][^>]*>)`, 'i');
    const match = html.match(tagRegex);

    if (match) {
      let openTag = match[1];
      if (/class=["'][^"']*["']/i.test(openTag)) {
        openTag = openTag.replace(/class=["'][^"']*["']/i, `class="${classStr}"`);
      } else {
        openTag = openTag.replace(/>$/, ` class="${classStr}">`);
      }
      return html.replace(match[1], openTag);
    }

    return this.domFallbackPatch(html, vfsId, (el) => {
      el.className = classStr;
    });
  }

  /**
   * 精确 Patch 节点属性
   */
  public static patchNodeAttribute(html: string, vfsId: string, attrName: string, attrValue: string | null): string {
    return this.domFallbackPatch(html, vfsId, (el) => {
      if (attrValue === null) {
        el.removeAttribute(attrName);
      } else {
        el.setAttribute(attrName, attrValue);
      }
    });
  }

  /**
   * 精确 Patch 节点在父级中的顺序 (Flex / Grid 排序拖拽)
   */
  public static patchReorderChildren(html: string, parentVfsId: string, orderedVfsIds: string[]): string {
    return this.domFallbackPatch(html, parentVfsId, (parentEl) => {
      const childMap = new Map<string, Element>();
      for (let i = 0; i < parentEl.children.length; i++) {
        const child = parentEl.children[i];
        const id = child.getAttribute('data-vfs-id');
        if (id) childMap.set(id, child);
      }

      for (const id of orderedVfsIds) {
        const child = childMap.get(id);
        if (child) {
          parentEl.appendChild(child);
        }
      }
    });
  }

  /**
   * 删除节点
   */
  public static patchDeleteNode(html: string, vfsId: string): string {
    return this.domFallbackPatch(html, vfsId, (el) => {
      el.remove();
    });
  }

  /**
   * 复制节点
   */
  public static patchDuplicateNode(html: string, vfsId: string): { newHtml: string; newVfsId: string } {
    let newVfsId = '';
    const newHtml = this.domFallbackPatch(html, vfsId, (el) => {
      const clone = el.cloneNode(true) as Element;
      newVfsId = this.generateId(clone.tagName.toLowerCase());
      clone.setAttribute('data-vfs-id', newVfsId);

      // 为克隆出来的子节点也重新分配 ID
      const allCloned = clone.querySelectorAll('[data-vfs-id]');
      allCloned.forEach((child) => {
        child.setAttribute('data-vfs-id', this.generateId(child.tagName.toLowerCase()));
      });

      el.parentNode?.insertBefore(clone, el.nextSibling);
    });

    return { newHtml, newVfsId };
  }

  private static domFallbackPatch(html: string, vfsId: string, patchFn: (el: Element) => void): string {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const target = doc.querySelector(`[data-vfs-id="${vfsId}"]`);
    if (!target) return html;

    patchFn(target);

    if (html.toLowerCase().includes('<!doctype') || html.toLowerCase().includes('<html')) {
      return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
    }
    return doc.body.innerHTML;
  }
}
