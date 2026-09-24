export interface VfsFile {
  path: string;           // 相对根目录路径，例如 'index.html', 'css/style.css'
  name: string;           // 文件名
  content: string;        // 当前文本内容
  originalContent: string;// 原始未修改内容（用于对比 Diff）
  isDirty: boolean;       // 是否有修改
  isBinary: boolean;      // 是否为二进制（图片、字体等）
  mimeType: string;
  blobUrl?: string;       // 二进制资源的本地内存 Blob URL
}

export interface Breakpoint {
  id: string;
  name: string;
  width: number;
  height?: number;
  icon: 'monitor' | 'laptop' | 'tablet' | 'smartphone';
  mediaQuery?: string;
}

export type EditorMode = 'layout' | 'transform' | 'interact' | 'preview';
export type MediaSimulationMode = 'none' | 'dark' | 'print';
export type PseudoState = 'default' | ':hover' | ':active' | ':focus' | '::before' | '::after';

export interface BoxModel {
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  borderTopWidth: number;
  borderRightWidth: number;
  borderBottomWidth: number;
  borderLeftWidth: number;
  width: number;
  height: number;
}

export interface ElementRect {
  x: number;
  y: number;
  width: number;
  height: number;
  top: number;
  left: number;
  bottom: number;
  right: number;
}

export interface EditorNode {
  id: string;             // 节点唯一 ID (vfs_xxx)
  tag: string;            // 标签名，如 'h1', 'div', 'button'
  name: string;           // 智能语义命名，如 'Hero Title', 'CTA Button'
  classes: string[];
  attributes: Record<string, string>;
  textContent?: string;
  parentId: string | null;
  childrenIds: string[];
  rect?: ElementRect;
  computedStyles?: Record<string, string>;
  boxModel?: BoxModel;
  display?: string;
  isFlexContainer?: boolean;
  isGridContainer?: boolean;
  isFlexItem?: boolean;
  isGridItem?: boolean;
}

export interface StyleSourceTrace {
  property: string;
  value: string;
  sourceFile: string;
  selector: string;
  line?: number;
  isInline: boolean;
  isInherited: boolean;
  inheritedFrom?: string;
  mediaQuery?: string;
}

export interface CSSRuleInfo {
  id: string;
  selector: string;
  sourceFile: string;
  declarations: Record<string, string>;
  mediaQuery?: string;
  line?: number;
}

export interface ProjectMetadata {
  id: string;
  name: string;
  rootPath?: string;
  createdAt: number;
  updatedAt: number;
  homepage: string;
}

export interface Command {
  id: string;
  name: string;
  timestamp: number;
  execute: () => void | Promise<void>;
  undo: () => void | Promise<void>;
  redo: () => void | Promise<void>;
}
