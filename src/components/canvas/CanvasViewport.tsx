import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { RuntimeBridge } from '../../core/bridge/RuntimeBridge';
import { CanvasOverlay } from '../overlay/CanvasOverlay';
import { BreadcrumbBar } from './BreadcrumbBar';
import { CanvasSearch } from './CanvasSearch';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

export const CanvasViewport: React.FC = () => {
  const {
    vfs,
    activePage,
    structureRevision,
    setActivePage,
    activeBreakpoint,
    zoom,
    setZoom,
    isAutoFit,
    setIsAutoFit,
    theme,
    mode,
    selectNode,
    hoverNode,
    updateNodeBounds,
    updateSelectedNodeText,
  } = useEditorStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const startPan = useRef<{ x: number; y: number; startPanX: number; startPanY: number }>({
    x: 0,
    y: 0,
    startPanX: 0,
    startPanY: 0,
  });

  // 当处于 isAutoFit 模式或切换断点 / 窗口缩放时，自动计算最佳适配比例
  useEffect(() => {
    if (!isAutoFit) return;
    const container = containerRef.current;
    if (!container) return;

    const calculateFit = () => {
      const containerWidth = container.clientWidth;
      const containerHeight = container.clientHeight;
      if (containerWidth <= 0 || containerHeight <= 0) return;

      // 预留边距 (左右各 32px，上下各 24px)
      const paddingX = 64;
      const paddingY = 48;
      const availWidth = Math.max(100, containerWidth - paddingX);
      const availHeight = Math.max(100, containerHeight - paddingY);

      const deviceWidth = activeBreakpoint.width;
      const deviceHeight = 780; // 基准视口高度

      // 按可用宽度计算等比缩放系数
      let targetScale = availWidth / deviceWidth;

      // 如果高度超限，适当结合高度比例
      if (deviceHeight * targetScale > availHeight * 1.35) {
        targetScale = Math.min(targetScale, availHeight / deviceHeight);
      }

      // 限制缩放区间：最小 0.25，最大 1.0 (避免移动端尺寸被强行拉扯放大模糊)
      targetScale = Math.min(1.0, Math.max(0.25, targetScale));
      targetScale = Math.round(targetScale * 100) / 100;

      // 更新 store 中的 zoom（直接更新不重置 isAutoFit）
      useEditorStore.setState({ zoom: targetScale });
    };

    calculateFit();

    const resizeObserver = new ResizeObserver(() => {
      calculateFit();
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
    };
  }, [isAutoFit, activeBreakpoint]);

  // 生成准备好的 iframe HTML（仅在切换页面或大跨度结构更新时重新装载，样式修改通过热补丁消息更新，杜绝白屏闪烁）
  const previewHtml = useMemo(() => {
    return vfs.prepareHtmlForPreview(activePage, RuntimeBridge.getInjectedScript());
  }, [vfs, activePage, structureRevision]);

  // 监听来自 iframe 沙箱内部的 postMessage 通信
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      // 严格校验消息来源必须为当前画布渲染的 iframe 沙箱，杜绝第三方窗口或插件伪造攻击
      if (e.source !== iframeRef.current?.contentWindow) return;
      const data = e.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'VFS_READY') {
        const currentSelected = useEditorStore.getState().selectedNodeId;
        if (currentSelected && iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage({ type: 'SELECT_BY_ID', nodeId: currentSelected }, '*');
        }
      } else if (data.type === 'NODE_SELECT') {
        selectNode(data.nodeId);
        if (data.rect) {
          updateNodeBounds(data.nodeId, data.rect, data.boxModel, data.computedStyles);
        }
      } else if (data.type === 'NODE_HOVER') {
        hoverNode(data.nodeId, data.rect);
      } else if (data.type === 'NODE_UNHOVER') {
        hoverNode(null, null);
      } else if (data.type === 'NODE_BOUNDS_UPDATE') {
        if (data.rect) {
          updateNodeBounds(data.nodeId, data.rect, data.boxModel, data.computedStyles);
        }
      } else if (data.type === 'NODE_TEXT_CHANGE') {
        if (data.nodeId && typeof data.text === 'string') {
          updateSelectedNodeText(data.text);
        }
      } else if (data.type === 'SPA_NAVIGATE') {
        // 现代前端与单页路由拦截仿真 (PRD 61~62 节)
        const rawPath = data.path;
        if (!rawPath || data.isExternal) return;

        const cleanPath = rawPath.split(/[?#]/)[0].replace(/^\.?\//, '').trim();
        if (!cleanPath) return;

        const allPages = vfs.getAllPages();
        // 1. 精确匹配
        let matched = allPages.find((p: string) => p.toLowerCase() === cleanPath.toLowerCase());
        // 2. 补齐 .html 匹配
        if (!matched) {
          matched = allPages.find((p: string) => p.toLowerCase() === `${cleanPath.toLowerCase()}.html`);
        }
        // 3. 目录 index.html 匹配
        if (!matched) {
          const indexVariant = `${cleanPath.replace(/\/$/, '')}/index.html`.toLowerCase();
          matched = allPages.find((p: string) => p.toLowerCase() === indexVariant);
        }
        // 4. 后缀匹配
        if (!matched) {
          matched = allPages.find((p: string) => p.toLowerCase().endsWith(cleanPath.toLowerCase()));
        }

        if (matched && matched !== activePage) {
          setActivePage(matched);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [selectNode, hoverNode, updateNodeBounds, updateSelectedNodeText, setActivePage, activePage, vfs]);

  // 快捷键支持：按住 Space 拖拽平移，滚轮缩放
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let spacePressed = false;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !spacePressed && (e.target as HTMLElement).tagName !== 'INPUT') {
        spacePressed = true;
        el.style.cursor = 'grab';
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spacePressed = false;
        el.style.cursor = 'default';
        setIsPanning(false);
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (spacePressed || e.button === 1) {
        setIsPanning(true);
        startPan.current = {
          x: e.clientX,
          y: e.clientY,
          startPanX: pan.x,
          startPanY: pan.y,
        };
        el.style.cursor = 'grabbing';
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isPanning) return;
      const dx = e.clientX - startPan.current.x;
      const dy = e.clientY - startPan.current.y;
      setPan({
        x: startPan.current.startPanX + dx,
        y: startPan.current.startPanY + dy,
      });
    };

    const onMouseUp = () => {
      if (isPanning) {
        setIsPanning(false);
        el.style.cursor = spacePressed ? 'grab' : 'default';
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        setZoom(Math.min(Math.max(0.25, Math.round((zoom + delta) * 10) / 10), 2.5));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    el.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      el.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      el.removeEventListener('wheel', onWheel);
    };
  }, [isPanning, pan, zoom, setZoom]);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-studio-bg relative select-none">
      {/* Global In-Canvas DOM Search (Ctrl + F, PRD 77 节) */}
      <CanvasSearch />

      {/* Canvas Viewport Scroll Area with Precision Dot Grid */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto flex p-6 relative"
        style={{
          backgroundImage:
            theme === 'dark'
              ? 'radial-gradient(circle, rgba(255, 255, 255, 0.08) 1px, transparent 1px)'
              : 'radial-gradient(circle, rgba(0, 0, 0, 0.08) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      >
        {/* Centered Device Wrapper - m-auto ensures proper centering AND no left-clipping on overflow */}
        <div className="m-auto shrink-0 flex flex-col items-center py-2">
          {/* Centered Device Frame */}
          <div
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'top center',
              transition: isPanning ? 'none' : 'transform 0.12s cubic-bezier(0.16, 1, 0.3, 1)',
              width: `${activeBreakpoint.width}px`,
            }}
            className="relative bg-[#0b0f19] shadow-2xl rounded-lg border border-studio-border shrink-0 flex flex-col min-h-[780px] overflow-hidden"
          >
            {/* iframe Sandbox (安全隔离，通过受控 postMessage 通信) */}
            <iframe
              key={`${activePage}_${structureRevision}`}
              ref={iframeRef}
              srcDoc={previewHtml}
              sandbox="allow-scripts"
              title="Visual Studio Preview Canvas"
              className="w-full flex-1 border-none min-h-[780px] bg-[#0b0f19]"
            />

            {/* High Precision Selection & Transform Overlay */}
            <CanvasOverlay scale={zoom} />
          </div>
        </div>
      </div>

      {/* 悬浮高清画布缩放控制器 (Zoom Slider Bar) */}
      <div className="absolute bottom-9 right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 dark:bg-[#18191d]/95 backdrop-blur-md border border-studio-border shadow-lg text-studio-text">
        {/* 缩小按钮 */}
        <button
          onClick={() => {
            setIsAutoFit(false);
            setZoom(Math.max(0.25, Math.round((zoom - 0.1) * 10) / 10));
          }}
          className="p-1 rounded-full text-studio-textDim hover:text-studio-text hover:bg-studio-hover transition-colors cursor-pointer"
          title="缩小画布 (Ctrl + 滚轮向下)"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        {/* 缩放滑动条 */}
        <input
          type="range"
          min="25"
          max="200"
          step="5"
          value={Math.round(zoom * 100)}
          onChange={(e) => {
            setIsAutoFit(false);
            setZoom(Number(e.target.value) / 100);
          }}
          className="w-20 md:w-28 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-studio-accent"
          title={`当前缩放比例: ${Math.round(zoom * 100)}%`}
        />

        {/* 放大按钮 */}
        <button
          onClick={() => {
            setIsAutoFit(false);
            setZoom(Math.min(2.5, Math.round((zoom + 0.1) * 10) / 10));
          }}
          className="p-1 rounded-full text-studio-textDim hover:text-studio-text hover:bg-studio-hover transition-colors cursor-pointer"
          title="放大画布 (Ctrl + 滚轮向上)"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>

        {/* 缩放百分比显示 / 恢复 100% */}
        <button
          onClick={() => {
            setIsAutoFit(false);
            setZoom(1.0);
          }}
          className="px-1.5 py-0.5 rounded text-3xs font-mono font-medium hover:bg-studio-hover text-studio-text transition-colors cursor-pointer min-w-[38px] text-center"
          title="重置缩放为 100%"
        >
          {Math.round(zoom * 100)}%
        </button>

        {/* 自适应切换胶囊按钮 */}
        <button
          onClick={() => setIsAutoFit(!isAutoFit)}
          className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-3xs font-medium transition-all cursor-pointer ${
            isAutoFit
              ? 'bg-studio-accent text-white shadow-xs'
              : 'bg-studio-surface border border-studio-border text-studio-textDim hover:text-studio-text hover:bg-studio-hover'
          }`}
          title="自适应窗口大小等比缩放"
        >
          <Maximize2 className="w-2.5 h-2.5" />
          <span>自适应</span>
        </button>
      </div>

      {/* Bottom Breadcrumb Bar */}
      <BreadcrumbBar />
    </div>
  );
};
