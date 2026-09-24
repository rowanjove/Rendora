import { ElementRect, BoxModel } from '../types';

export interface BridgeMessage {
  type:
    | 'VFS_READY'
    | 'NODE_HOVER'
    | 'NODE_UNHOVER'
    | 'NODE_SELECT'
    | 'NODE_TEXT_CHANGE'
    | 'NODE_BOUNDS_UPDATE'
    | 'CANVAS_SCROLL'
    | 'SPA_NAVIGATE';
  nodeId?: string;
  rect?: ElementRect;
  computedStyles?: Record<string, string>;
  boxModel?: BoxModel;
  text?: string;
  scrollTop?: number;
  scrollLeft?: number;
  path?: string;
  isExternal?: boolean;
}

export class RuntimeBridge {
  /**
   * 生成注入到 iframe 沙箱内的客户端运行时脚本代码
   */
  public static getInjectedScript(): string {
    return `
(function() {
  let selectedNodeId = null;
  let hoveredNodeId = null;

  function getBoxModel(el) {
    const cs = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      marginTop: parseFloat(cs.marginTop) || 0,
      marginRight: parseFloat(cs.marginRight) || 0,
      marginBottom: parseFloat(cs.marginBottom) || 0,
      marginLeft: parseFloat(cs.marginLeft) || 0,
      paddingTop: parseFloat(cs.paddingTop) || 0,
      paddingRight: parseFloat(cs.paddingRight) || 0,
      paddingBottom: parseFloat(cs.paddingBottom) || 0,
      paddingLeft: parseFloat(cs.paddingLeft) || 0,
      borderTopWidth: parseFloat(cs.borderTopWidth) || 0,
      borderRightWidth: parseFloat(cs.borderRightWidth) || 0,
      borderBottomWidth: parseFloat(cs.borderBottomWidth) || 0,
      borderLeftWidth: parseFloat(cs.borderLeftWidth) || 0,
      width: rect.width,
      height: rect.height
    };
  }

  function getComputedStylesMap(el) {
    const cs = window.getComputedStyle(el);
    const props = [
      'display', 'flex-direction', 'justify-content', 'align-items', 'gap',
      'grid-template-columns', 'grid-template-rows',
      'position', 'top', 'right', 'bottom', 'left', 'z-index',
      'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height',
      'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
      'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
      'color', 'background-color', 'font-size', 'font-weight', 'font-family',
      'line-height', 'letter-spacing', 'text-align', 'text-decoration-line',
      'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
      'border-top-style', 'border-top-color', 'border-radius',
      'box-shadow', 'opacity', 'overflow', 'transform'
    ];
    const map = {};
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      map[p] = cs.getPropertyValue(p);
    }
    return map;
  }

  function getRect(el) {
    const r = el.getBoundingClientRect();
    return {
      x: r.x,
      y: r.y,
      width: r.width,
      height: r.height,
      top: r.top,
      left: r.left,
      bottom: r.bottom,
      right: r.right
    };
  }

  function sendNodeInfo(type, el) {
    if (!el) return;
    const vfsId = el.getAttribute('data-vfs-id');
    if (!vfsId) return;

    window.parent.postMessage({
      type: type,
      nodeId: vfsId,
      rect: getRect(el),
      boxModel: getBoxModel(el),
      computedStyles: getComputedStylesMap(el)
    }, '*');
  }

  // 1. 客户端路由与链接拦截仿真 (PRD 61~62 节)
  function handleNavigation(targetUrl) {
    if (!targetUrl || targetUrl === '#' || targetUrl === 'javascript:void(0);' || targetUrl.startsWith('javascript:')) return;
    const isExternal = /^(https?:|\/\/|mailto:|tel:)/i.test(targetUrl);
    window.parent.postMessage({
      type: 'SPA_NAVIGATE',
      path: targetUrl,
      isExternal: isExternal
    }, '*');
  }

  try {
    const originalPushState = window.history.pushState;
    window.history.pushState = function(state, title, url) {
      if (url) {
        handleNavigation(url.toString());
      }
      return originalPushState.apply(this, arguments);
    };

    const originalReplaceState = window.history.replaceState;
    window.history.replaceState = function(state, title, url) {
      if (url) {
        handleNavigation(url.toString());
      }
      return originalReplaceState.apply(this, arguments);
    };

    window.addEventListener('popstate', function() {
      handleNavigation(window.location.pathname + window.location.search + window.location.hash);
    });
  } catch(e) {}

  document.addEventListener('click', function(e) {
    const link = e.target.closest('a');
    if (link) {
      e.preventDefault();
      const href = link.getAttribute('href');
      if (href) {
        handleNavigation(href);
      }
    }
  }, true);

  // 2. 元素悬浮监听
  document.addEventListener('mouseover', function(e) {
    const target = e.target.closest('[data-vfs-id]');
    if (target && target !== document.body) {
      hoveredNodeId = target.getAttribute('data-vfs-id');
      sendNodeInfo('NODE_HOVER', target);
    }
  }, true);

  document.addEventListener('mouseout', function(e) {
    if (hoveredNodeId) {
      window.parent.postMessage({ type: 'NODE_UNHOVER' }, '*');
      hoveredNodeId = null;
    }
  }, true);

  // 3. 元素点击选择监听
  document.addEventListener('click', function(e) {
    // 如果处于 interact 模式，允许正常点击事件
    if (window.__VFS_INTERACT_MODE__) return;

    e.preventDefault();
    e.stopPropagation();

    const target = e.target.closest('[data-vfs-id]');
    if (target) {
      selectedNodeId = target.getAttribute('data-vfs-id');
      sendNodeInfo('NODE_SELECT', target);
    }
  }, true);

  // 4. 双击内联编辑文本
  document.addEventListener('dblclick', function(e) {
    if (window.__VFS_INTERACT_MODE__) return;
    const target = e.target.closest('[data-vfs-id]');
    if (target && target.children.length === 0) {
      target.contentEditable = 'true';
      target.focus();

      const onInput = function() {
        window.parent.postMessage({
          type: 'NODE_TEXT_CHANGE',
          nodeId: target.getAttribute('data-vfs-id'),
          text: target.textContent || ''
        }, '*');
      };

      const onBlur = function() {
        target.contentEditable = 'false';
        target.removeEventListener('input', onInput);
        target.removeEventListener('blur', onBlur);
        onInput();
      };

      target.addEventListener('input', onInput);
      target.addEventListener('blur', onBlur);
    }
  }, true);

  // 5. 滚动与尺寸变化同步
  window.addEventListener('scroll', function() {
    window.parent.postMessage({
      type: 'CANVAS_SCROLL',
      scrollTop: window.scrollY,
      scrollLeft: window.scrollX
    }, '*');
    if (selectedNodeId) {
      const el = document.querySelector('[data-vfs-id="' + selectedNodeId + '"]');
      if (el) sendNodeInfo('NODE_BOUNDS_UPDATE', el);
    }
  }, { passive: true });

  window.addEventListener('resize', function() {
    if (selectedNodeId) {
      const el = document.querySelector('[data-vfs-id="' + selectedNodeId + '"]');
      if (el) sendNodeInfo('NODE_BOUNDS_UPDATE', el);
    }
  });

  // 6. 监听宿主发来的命令（如定位节点、切换模式、应用临时样式等）
  window.addEventListener('message', function(e) {
    if (e.source !== window.parent) return;
    const data = e.data;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'SET_INTERACT_MODE') {
      window.__VFS_INTERACT_MODE__ = !!data.enabled;
    } else if (data.type === 'SELECT_BY_ID') {
      selectedNodeId = data.nodeId;
      const el = document.querySelector('[data-vfs-id="' + data.nodeId + '"]');
      if (el) {
        sendNodeInfo('NODE_SELECT', el);
      }
    } else if (data.type === 'REFRESH_BOUNDS') {
      if (selectedNodeId) {
        const el = document.querySelector('[data-vfs-id="' + selectedNodeId + '"]');
        if (el) sendNodeInfo('NODE_BOUNDS_UPDATE', el);
      }
    } else if (data.type === 'HOT_PATCH_CSS') {
      let matchedSource = false;
      if (data.sourceFile) {
        const sourceStyle = document.querySelector('style[data-vfs-source="' + data.sourceFile + '"]');
        if (sourceStyle) {
          sourceStyle.textContent = data.css || '';
          matchedSource = true;
        }
      }
      if (!matchedSource) {
        let patchStyle = document.getElementById('__vfs_hot_patch__');
        if (!patchStyle) {
          patchStyle = document.createElement('style');
          patchStyle.id = '__vfs_hot_patch__';
          document.head.appendChild(patchStyle);
        }
        patchStyle.textContent = data.css || '';
      }

      // 如果目标元素之前留有同名行内样式，主动清理，避免行内样式压制外部 CSS 选择器层叠与撤销
      if (data.nodeId && data.prop) {
        const targetEl = document.querySelector('[data-vfs-id="' + data.nodeId + '"]');
        if (targetEl && targetEl.style && targetEl.style.getPropertyValue(data.prop)) {
          targetEl.style.removeProperty(data.prop);
        }
      }

      if (selectedNodeId) {
        const el = document.querySelector('[data-vfs-id="' + selectedNodeId + '"]');
        if (el) sendNodeInfo('NODE_BOUNDS_UPDATE', el);
      }
    } else if (data.type === 'HOT_PATCH_ATTRIBUTE') {
      if (data.nodeId && data.name) {
        const el = document.querySelector('[data-vfs-id="' + data.nodeId + '"]');
        if (el) {
          if (data.value === null || data.value === undefined) {
            el.removeAttribute(data.name);
          } else {
            el.setAttribute(data.name, data.value);
          }
          sendNodeInfo('NODE_BOUNDS_UPDATE', el);
        }
      }
    } else if (data.type === 'HOT_UPDATE_TEXT') {
      if (data.nodeId && typeof data.text === 'string') {
        const el = document.querySelector('[data-vfs-id="' + data.nodeId + '"]');
        if (el) {
          el.textContent = data.text;
          sendNodeInfo('NODE_BOUNDS_UPDATE', el);
        }
      }
    } else if (data.type === 'SET_MEDIA_SIMULATION') {
      let styleEl = document.getElementById('__vfs_media_simulation__');
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = '__vfs_media_simulation__';
        document.head.appendChild(styleEl);
      }
      if (data.mode === 'dark') {
        document.documentElement.classList.add('dark');
        styleEl.textContent = ':root { color-scheme: dark !important; }';
      } else if (data.mode === 'print') {
        document.documentElement.classList.remove('dark');
        styleEl.textContent = '@page { size: auto; margin: 20mm; } body { background: #fff !important; color: #000 !important; }';
      } else {
        document.documentElement.classList.remove('dark');
        styleEl.textContent = '';
      }
      if (selectedNodeId) {
        const el = document.querySelector('[data-vfs-id="' + selectedNodeId + '"]');
        if (el) sendNodeInfo('NODE_BOUNDS_UPDATE', el);
      }
    }
  });

  // 全局屏蔽沙箱内部的默认右键上下文菜单
  window.addEventListener('contextmenu', function(e) {
    e.preventDefault();
  });

  // 通知宿主：沙箱已就绪
  window.parent.postMessage({ type: 'VFS_READY' }, '*');
})();
    `.trim();
  }
}
