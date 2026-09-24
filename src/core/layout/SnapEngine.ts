import { ElementRect } from '../types';

export interface SnapLine {
  type: 'vertical' | 'horizontal';
  orientation: 'vertical' | 'horizontal';
  position: number;
}

export interface SnapResult {
  deltaX: number;
  deltaY: number;
  activeLines: SnapLine[];
}

export class SnapEngine {
  /**
   * 计算当前移动或缩放元素的磁性吸附对齐 (Snap to Edge / Snap to Center)
   * @param currentRect 当前正在拖拽或变换的矩形
   * @param targetRects 候选吸附目标矩形列表（周围同级元素）
   * @param threshold 吸附敏感距离（默认 5px）
   */
  public static calculateSnap(
    currentRect: { x: number; y: number; width: number; height: number },
    targetRects: Array<ElementRect | { left?: number; top?: number; width: number; height: number; x?: number; y?: number }>,
    threshold: number = 5
  ): SnapResult {
    let minDeltaX = 0;
    let minDeltaY = 0;
    let closestDistX = threshold + 1;
    let closestDistY = threshold + 1;
    let snapLineXPosition: number | null = null;
    let snapLineYPosition: number | null = null;

    // 当前元素的 3 条垂直基准线 (X 轴) 与 3 条水平基准线 (Y 轴)
    const curX = [
      currentRect.x, // 左
      currentRect.x + currentRect.width / 2, // 中
      currentRect.x + currentRect.width, // 右
    ];

    const curY = [
      currentRect.y, // 顶
      currentRect.y + currentRect.height / 2, // 中
      currentRect.y + currentRect.height, // 底
    ];

    for (const target of targetRects) {
      const tx = target.x ?? target.left ?? 0;
      const ty = target.y ?? target.top ?? 0;
      const tw = target.width;
      const th = target.height;

      const tarX = [
        tx,
        tx + tw / 2,
        tx + tw,
      ];

      const tarY = [
        ty,
        ty + th / 2,
        ty + th,
      ];

      // 检查 X 轴吸附
      for (let i = 0; i < curX.length; i++) {
        for (let j = 0; j < tarX.length; j++) {
          const diff = tarX[j] - curX[i];
          const dist = Math.abs(diff);
          if (dist <= threshold && dist < closestDistX) {
            closestDistX = dist;
            minDeltaX = diff;
            snapLineXPosition = tarX[j];
          }
        }
      }

      // 检查 Y 轴吸附
      for (let i = 0; i < curY.length; i++) {
        for (let j = 0; j < tarY.length; j++) {
          const diff = tarY[j] - curY[i];
          const dist = Math.abs(diff);
          if (dist <= threshold && dist < closestDistY) {
            closestDistY = dist;
            minDeltaY = diff;
            snapLineYPosition = tarY[j];
          }
        }
      }
    }

    const activeLines: SnapLine[] = [];
    if (closestDistX <= threshold && snapLineXPosition !== null) {
      activeLines.push({
        type: 'vertical',
        orientation: 'vertical',
        position: snapLineXPosition,
      });
    }

    if (closestDistY <= threshold && snapLineYPosition !== null) {
      activeLines.push({
        type: 'horizontal',
        orientation: 'horizontal',
        position: snapLineYPosition,
      });
    }

    return {
      deltaX: minDeltaX,
      deltaY: minDeltaY,
      activeLines,
    };
  }
}
