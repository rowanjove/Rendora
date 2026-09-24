import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { SnapEngine, SnapLine } from '../../core/layout/SnapEngine';

interface CanvasOverlayProps {
  scale: number;
}

export const CanvasOverlay: React.FC<CanvasOverlayProps> = ({ scale }) => {
  const {
    selectedNodeId,
    selectedNodeRect,
    selectedNodeBoxModel,
    hoveredNodeId,
    hoveredNodeRect,
    nodes,
    mode,
    updateSelectedNodeStyle,
  } = useEditorStore();

  const [snapLines, setSnapLines] = useState<SnapLine[]>([]);
  const [dragOverrideRect, setDragOverrideRect] = useState<{
    width?: number;
    height?: number;
    leftOffset?: number;
    topOffset?: number;
  } | null>(null);
  const [dragOverrideRotate, setDragOverrideRotate] = useState<number | null>(null);

  if (mode === 'preview' || !selectedNodeId || !selectedNodeRect) {
    return null;
  }

  const node = nodes.get(selectedNodeId);
  const bm = selectedNodeBoxModel;

  const currentWidth = dragOverrideRect?.width ?? selectedNodeRect.width;
  const currentHeight = dragOverrideRect?.height ?? selectedNodeRect.height;

  // 智能间距标尺计算 (Smart Guides between selected & hovered)
  let distanceGuide: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    dist: number;
    orientation: 'vertical' | 'horizontal';
  } | null = null;

  if (hoveredNodeRect && hoveredNodeId && hoveredNodeId !== selectedNodeId) {
    const sel = selectedNodeRect;
    const hov = hoveredNodeRect;

    // 垂直距离（一个在另一个上方）
    if (sel.bottom <= hov.top) {
      const dist = Math.round(hov.top - sel.bottom);
      const midX = Math.min(sel.left + sel.width / 2, hov.left + hov.width / 2);
      distanceGuide = {
        x1: midX,
        y1: sel.bottom,
        x2: midX,
        y2: hov.top,
        dist,
        orientation: 'vertical',
      };
    } else if (hov.bottom <= sel.top) {
      const dist = Math.round(sel.top - hov.bottom);
      const midX = Math.min(sel.left + sel.width / 2, hov.left + hov.width / 2);
      distanceGuide = {
        x1: midX,
        y1: hov.bottom,
        x2: midX,
        y2: sel.top,
        dist,
        orientation: 'vertical',
      };
    }
    // 水平距离
    else if (sel.right <= hov.left) {
      const dist = Math.round(hov.left - sel.right);
      const midY = Math.min(sel.top + sel.height / 2, hov.top + hov.height / 2);
      distanceGuide = {
        x1: sel.right,
        y1: midY,
        x2: hov.left,
        y2: midY,
        dist,
        orientation: 'horizontal',
      };
    } else if (hov.right <= sel.left) {
      const dist = Math.round(sel.left - hov.right);
      const midY = Math.min(sel.top + sel.height / 2, hov.top + hov.height / 2);
      distanceGuide = {
        x1: hov.right,
        y1: midY,
        x2: sel.left,
        y2: midY,
        dist,
        orientation: 'horizontal',
      };
    }
  }

  // 节点信息标题
  const tagInfo = node ? (node.classes.length > 0 ? `${node.tag}.${node.classes[0]}` : node.tag) : '';
  const dimensionInfo = `${Math.round(currentWidth)} × ${Math.round(currentHeight)}`;

  // 8点拖拽调整大小把手（拖拽期间纯视觉低开销预览，释放时原子提交单次历史命令）
  const handleResizeStart = (e: React.MouseEvent, direction: string) => {
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = selectedNodeRect.width;
    const startHeight = selectedNodeRect.height;
    let latestWidth = startWidth;
    let latestHeight = startHeight;
    let latestLeftOffset = 0;
    let latestTopOffset = 0;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = (moveEvent.clientX - startX) / scale;
      const deltaY = (moveEvent.clientY - startY) / scale;

      let newWidth = startWidth;
      let newHeight = startHeight;
      let leftOffset = 0;
      let topOffset = 0;

      if (direction.includes('r')) newWidth = Math.max(20, startWidth + deltaX);
      if (direction.includes('l')) {
        newWidth = Math.max(20, startWidth - deltaX);
        leftOffset = startWidth - newWidth;
      }
      if (direction.includes('b')) newHeight = Math.max(20, startHeight + deltaY);
      if (direction.includes('t')) {
        newHeight = Math.max(20, startHeight - deltaY);
        topOffset = startHeight - newHeight;
      }

      // 磁性吸附对齐计算 (PRD 72 节)
      const currentRect = {
        x: selectedNodeRect.left + leftOffset,
        y: selectedNodeRect.top + topOffset,
        width: newWidth,
        height: newHeight,
      };

      const targetRects: any[] = [];
      if (hoveredNodeRect) targetRects.push(hoveredNodeRect);

      const snapResult = SnapEngine.calculateSnap(currentRect, targetRects, 6);
      setSnapLines(snapResult.activeLines);

      if (snapResult.deltaX !== 0 && (direction.includes('r') || direction.includes('l'))) {
        newWidth += snapResult.deltaX;
        if (direction.includes('l')) leftOffset = startWidth - newWidth;
      }
      if (snapResult.deltaY !== 0 && (direction.includes('b') || direction.includes('t'))) {
        newHeight += snapResult.deltaY;
        if (direction.includes('t')) topOffset = startHeight - newHeight;
      }

      latestWidth = Math.round(newWidth);
      latestHeight = Math.round(newHeight);
      latestLeftOffset = Math.round(leftOffset);
      latestTopOffset = Math.round(topOffset);
      setDragOverrideRect({
        width: latestWidth,
        height: latestHeight,
        leftOffset: latestLeftOffset,
        topOffset: latestTopOffset,
      });
    };

    const onMouseUp = () => {
      setSnapLines([]);
      setDragOverrideRect(null);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);

      // 仅在释放时提交原子变更命令至历史栈，杜绝频繁打满
      if ((direction.includes('r') || direction.includes('l')) && latestWidth !== Math.round(startWidth)) {
        updateSelectedNodeStyle('width', `${latestWidth}px`);
        if (direction.includes('l') && Math.abs(latestLeftOffset) > 0) {
          const csPos = node?.computedStyles?.['position'] || '';
          if (csPos === 'absolute' || csPos === 'fixed') {
            const currentLeft = parseFloat(node?.computedStyles?.['left'] || '0') || 0;
            updateSelectedNodeStyle('left', `${Math.round(currentLeft + latestLeftOffset)}px`);
          }
        }
      }
      if ((direction.includes('b') || direction.includes('t')) && latestHeight !== Math.round(startHeight)) {
        updateSelectedNodeStyle('height', `${latestHeight}px`);
        if (direction.includes('t') && Math.abs(latestTopOffset) > 0) {
          const csPos = node?.computedStyles?.['position'] || '';
          if (csPos === 'absolute' || csPos === 'fixed') {
            const currentTop = parseFloat(node?.computedStyles?.['top'] || '0') || 0;
            updateSelectedNodeStyle('top', `${Math.round(currentTop + latestTopOffset)}px`);
          }
        }
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  // 顶部圆形旋转控制把手 (PRD 35 节 Transform Handles)
  const handleRotateStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    const rectEl = document.querySelector('iframe')?.getBoundingClientRect();
    const frameLeft = rectEl?.left || 0;
    const frameTop = rectEl?.top || 0;

    const centerX = frameLeft + (selectedNodeRect.left + selectedNodeRect.width / 2) * scale;
    const centerY = frameTop + (selectedNodeRect.top + selectedNodeRect.height / 2) * scale;
    let latestAngle: number | null = null;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - centerX;
      const deltaY = moveEvent.clientY - centerY;
      let angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI) + 90;
      angle = (angle + 360) % 360;

      if (moveEvent.shiftKey) {
        angle = Math.round(angle / 15) * 15;
      }

      latestAngle = Math.round(angle);
      setDragOverrideRotate(latestAngle);
    };

    const onMouseUp = () => {
      setDragOverrideRotate(null);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);

      if (latestAngle !== null) {
        updateSelectedNodeStyle('transform', `rotate(${latestAngle}deg)`);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-10 overflow-visible">
      {/* Box Model: Margin Areas (Orange) */}
      {bm && (bm.marginTop > 0 || bm.marginRight > 0 || bm.marginBottom > 0 || bm.marginLeft > 0) && (
        <>
          {/* Top Margin */}
          {bm.marginTop > 0 && (
            <div
              style={{
                top: `${selectedNodeRect.top - bm.marginTop}px`,
                left: `${selectedNodeRect.left - bm.marginLeft}px`,
                width: `${selectedNodeRect.width + bm.marginLeft + bm.marginRight}px`,
                height: `${bm.marginTop}px`,
              }}
              className="absolute bg-amber-500/15 border border-dashed border-amber-500/40 flex items-center justify-center text-3xs font-mono text-amber-300 pointer-events-none select-none"
            >
              {Math.round(bm.marginTop)}
            </div>
          )}
          {/* Bottom Margin */}
          {bm.marginBottom > 0 && (
            <div
              style={{
                top: `${selectedNodeRect.bottom}px`,
                left: `${selectedNodeRect.left - bm.marginLeft}px`,
                width: `${selectedNodeRect.width + bm.marginLeft + bm.marginRight}px`,
                height: `${bm.marginBottom}px`,
              }}
              className="absolute bg-amber-500/15 border border-dashed border-amber-500/40 flex items-center justify-center text-3xs font-mono text-amber-300 pointer-events-none select-none"
            >
              {Math.round(bm.marginBottom)}
            </div>
          )}
        </>
      )}

      {/* Main Selection Box */}
      <div
        style={{
          top: `${selectedNodeRect.top + (dragOverrideRect?.topOffset ?? 0)}px`,
          left: `${selectedNodeRect.left + (dragOverrideRect?.leftOffset ?? 0)}px`,
          width: `${currentWidth}px`,
          height: `${currentHeight}px`,
          transform: dragOverrideRotate !== null ? `rotate(${dragOverrideRotate}deg)` : undefined,
        }}
        className="absolute border-2 border-studio-accent pointer-events-none select-none"
      >
        {/* Top Info Badge */}
        <div
          style={{ top: '-24px', left: '-2px' }}
          className="absolute bg-studio-accent text-white px-1.5 py-0.5 rounded text-3xs font-mono font-medium flex items-center gap-1.5 shadow-md whitespace-nowrap"
        >
          <span className="font-semibold">{tagInfo}</span>
          <span className="opacity-75">{dimensionInfo}</span>
        </div>

        {/* Rotate Handle & Stem Line (PRD 35 节) */}
        <div
          style={{ top: '-24px', left: '50%' }}
          className="absolute -translate-x-1/2 flex flex-col items-center pointer-events-auto z-20"
        >
          <div
            onMouseDown={handleRotateStart}
            className="w-3.5 h-3.5 rounded-full bg-white border-2 border-studio-accent shadow cursor-grab active:cursor-grabbing hover:scale-125 transition-transform"
            title="拖拽旋转元素角度 (按住 Shift 按 15° 吸附)"
          />
          <div className="w-[1.5px] h-2 bg-studio-accent" />
        </div>

        {/* 8 Resize Handles */}
        <div
          onMouseDown={(e) => handleResizeStart(e, 'nw')}
          className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-studio-accent rounded-full pointer-events-auto cursor-nwse-resize shadow"
        />
        <div
          onMouseDown={(e) => handleResizeStart(e, 'n')}
          className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-2 border-studio-accent rounded-full pointer-events-auto cursor-ns-resize shadow"
        />
        <div
          onMouseDown={(e) => handleResizeStart(e, 'ne')}
          className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-studio-accent rounded-full pointer-events-auto cursor-nesw-resize shadow"
        />
        <div
          onMouseDown={(e) => handleResizeStart(e, 'w')}
          className="absolute top-1/2 -translate-y-1/2 -left-1.5 w-3 h-3 bg-white border-2 border-studio-accent rounded-full pointer-events-auto cursor-ew-resize shadow"
        />
        <div
          onMouseDown={(e) => handleResizeStart(e, 'e')}
          className="absolute top-1/2 -translate-y-1/2 -right-1.5 w-3 h-3 bg-white border-2 border-studio-accent rounded-full pointer-events-auto cursor-ew-resize shadow"
        />
        <div
          onMouseDown={(e) => handleResizeStart(e, 'sw')}
          className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-studio-accent rounded-full pointer-events-auto cursor-nesw-resize shadow"
        />
        <div
          onMouseDown={(e) => handleResizeStart(e, 's')}
          className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-2 border-studio-accent rounded-full pointer-events-auto cursor-ns-resize shadow"
        />
        <div
          onMouseDown={(e) => handleResizeStart(e, 'se')}
          className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-studio-accent rounded-full pointer-events-auto cursor-nwse-resize shadow"
        />
      </div>

      {/* Hovered Element Ghost Outline */}
      {hoveredNodeRect && hoveredNodeId && hoveredNodeId !== selectedNodeId && (
        <div
          style={{
            top: `${hoveredNodeRect.top}px`,
            left: `${hoveredNodeRect.left}px`,
            width: `${hoveredNodeRect.width}px`,
            height: `${hoveredNodeRect.height}px`,
          }}
          className="absolute border border-dashed border-rose-400/70 pointer-events-none z-10"
        />
      )}

      {/* Smart Guides Distance Line & Tooltip (PRD 71 节) */}
      {distanceGuide && (
        <>
          {distanceGuide.orientation === 'vertical' ? (
            <div
              style={{
                top: `${distanceGuide.y1}px`,
                left: `${distanceGuide.x1}px`,
                height: `${distanceGuide.y2 - distanceGuide.y1}px`,
              }}
              className="absolute w-0 border-l border-rose-500 z-20 flex items-center justify-center pointer-events-none"
            >
              <span className="bg-rose-500 text-white font-mono text-3xs font-bold px-1 py-0.2 rounded shadow-md -translate-x-1/2 whitespace-nowrap">
                {distanceGuide.dist}px
              </span>
            </div>
          ) : (
            <div
              style={{
                top: `${distanceGuide.y1}px`,
                left: `${distanceGuide.x1}px`,
                width: `${distanceGuide.x2 - distanceGuide.x1}px`,
              }}
              className="absolute h-0 border-t border-rose-500 z-20 flex items-center justify-center pointer-events-none"
            >
              <span className="bg-rose-500 text-white font-mono text-3xs font-bold px-1 py-0.2 rounded shadow-md -translate-y-1/2 whitespace-nowrap">
                {distanceGuide.dist}px
              </span>
            </div>
          )}
        </>
      )}
      {/* Magnetic Snap Guides (PRD 72 节) */}
      {snapLines.map((line, idx) =>
        line.type === 'vertical' ? (
          <div
            key={`snap-v-${idx}`}
            style={{ left: `${line.position}px`, top: '-9999px', bottom: '-9999px', height: '19998px' }}
            className="absolute w-0 border-l border-dashed border-cyan-400 z-30 pointer-events-none shadow-[0_0_4px_rgba(34,211,238,0.8)]"
          />
        ) : (
          <div
            key={`snap-h-${idx}`}
            style={{ top: `${line.position}px`, left: '-9999px', right: '-9999px', width: '19998px' }}
            className="absolute h-0 border-t border-dashed border-cyan-400 z-30 pointer-events-none shadow-[0_0_4px_rgba(34,211,238,0.8)]"
          />
        )
      )}
    </div>
  );
};
