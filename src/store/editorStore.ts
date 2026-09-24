import { create } from 'zustand';
import { ProjectVFS } from '../core/vfs/ProjectVFS';
import { CommandHistory } from '../core/history/CommandHistory';
import { HtmlSourceEngine } from '../core/parser/HtmlSourceEngine';
import { CssEngine } from '../core/parser/CssEngine';
import { RuntimeBridge } from '../core/bridge/RuntimeBridge';
import { NativeAdapter, NativeFileItem } from '../adapter/nativeAdapter';
import { ProjectStorage } from '../adapter/projectStorage';
import { DEFAULT_SAMPLE_PROJECT } from '../core/samples/defaultProject';
import { TokenAnalyzer, DetectedToken } from '../core/parser/TokenAnalyzer';
import { ComponentDetector, SymbolDefinition } from '../core/parser/ComponentDetector';
import {
  Breakpoint,
  EditorMode,
  MediaSimulationMode,
  PseudoState,
  EditorNode,
  CSSRuleInfo,
  ElementRect,
  BoxModel,
} from '../core/types';

export const BREAKPOINTS: Breakpoint[] = [
  { id: 'desktop', name: 'Desktop', width: 1440, icon: 'monitor' },
  { id: 'laptop', name: 'Laptop', width: 1024, icon: 'laptop' },
  { id: 'tablet', name: 'Tablet', width: 768, icon: 'tablet', mediaQuery: 'max-width: 992px' },
  { id: 'mobile', name: 'Mobile', width: 390, icon: 'smartphone', mediaQuery: 'max-width: 768px' },
];

interface EditorState {
  // Core Engines
  vfs: ProjectVFS;
  history: CommandHistory;

  // Project Info
  projectName: string;
  projectRootPath?: string;
  activePage: string;
  isDirty: boolean;
  vfsRevision: number;
  structureRevision: number;

  // Visual Tree & Selection
  nodes: Map<string, EditorNode>;
  rootNodeId: string;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  hoveredNodeRect: ElementRect | null;
  selectedNodeRect: ElementRect | null;
  selectedNodeBoxModel: BoxModel | null;
  selectedNodeComputedStyles: Record<string, string>;

  // CSS Rules & Variables Cache
  parsedCssRules: CSSRuleInfo[];
  rootVariables: Record<string, { value: string; sourceFile: string }>;
  detectedTokens: DetectedToken[];

  // Symbols (Components)
  symbols: Map<string, SymbolDefinition>;

  // External File Sync
  externalChangeNotice: { file: string; timestamp: number } | null;

  // Interactive Pseudo State & Media Simulation
  activePseudoState: PseudoState;
  activeMediaSimulation: MediaSimulationMode;

  // Viewport & Settings
  mode: EditorMode;
  activeBreakpoint: Breakpoint;
  zoom: number;
  isAutoFit: boolean;
  panOffset: { x: number; y: number };
  theme: 'light' | 'dark';
  isSettingsModalOpen: boolean;
  isAiModalOpen: boolean;
  isAboutModalOpen: boolean;
  isCrossPageSyncOpen: boolean;

  // Bottom Code Drawer
  isCodeDrawerOpen: boolean;
  codeTab: 'html' | 'css' | 'diff';

  // Left Sidebar
  activeSidebarTab: 'layers' | 'pages' | 'files' | 'assets' | 'variables' | 'globals' | 'symbols' | 'history';

  // Command Palette, Global Search, Recent Projects & Conflict Modal
  isCommandPaletteOpen: boolean;
  isSearchOpen: boolean;
  isRecentProjectsOpen: boolean;
  conflictState: {
    isOpen: boolean;
    filePath: string;
    diskContent: string;
    localContent: string;
  } | null;

  // History State (PRD 50 节)
  canUndo: boolean;
  canRedo: boolean;
  historyCommands: { command: any; isPast: boolean; index: number }[];

  // Actions
  init: () => void;
  loadSampleProject: () => void;
  loadFiles: (name: string, files: NativeFileItem[], rootPath?: string) => void;
  setActivePage: (pagePath: string) => void;
  deletePage: (pagePath: string) => Promise<void>;
  clonePage: (pagePath: string) => void;
  renamePage: (oldPath: string, newPath: string) => void;
  setActiveBreakpoint: (bp: Breakpoint) => void;
  setActiveMediaSimulation: (mode: MediaSimulationMode) => void;
  setMode: (mode: EditorMode) => void;
  setZoom: (zoom: number) => void;
  setIsAutoFit: (isAutoFit: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setSettingsModalOpen: (open: boolean) => void;
  setAiModalOpen: (open: boolean) => void;
  setAboutModalOpen: (open: boolean) => void;
  setCrossPageSyncOpen: (open: boolean) => void;
  setPanOffset: (offset: { x: number; y: number }) => void;
  setCodeDrawerOpen: (open: boolean) => void;
  setCodeTab: (tab: 'html' | 'css' | 'diff') => void;
  setActiveSidebarTab: (tab: 'layers' | 'pages' | 'files' | 'assets' | 'variables' | 'globals' | 'symbols' | 'history') => void;
  setActivePseudoState: (state: PseudoState) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setRecentProjectsOpen: (open: boolean) => void;
  setConflictState: (state: { isOpen: boolean; filePath: string; diskContent: string; localContent: string } | null) => void;
  resolveConflict: (choice: 'keepLocal' | 'acceptDisk') => Promise<void>;
  jumpToHistory: (index: number) => Promise<void>;
  setExternalNotice: (notice: { file: string; timestamp: number } | null) => void;

  // Design Tokens & Symbols Actions
  extractToken: (rawValue: string, tokenName: string) => Promise<void>;
  createSymbol: (masterNodeId: string, name: string, instanceIds?: string[]) => void;
  syncSymbol: (symbolId: string) => Promise<void>;
  detachSymbolInstance: (nodeId: string) => void;

  // Node Actions
  selectNode: (id: string | null) => void;
  hoverNode: (id: string | null, rect?: ElementRect | null) => void;
  updateNodeBounds: (id: string, rect: ElementRect, boxModel?: BoxModel, computed?: Record<string, string>) => void;
  updateSelectedNodeText: (newText: string) => Promise<void>;
  updateNodeAttribute: (attrName: string, attrValue: string | null) => Promise<void>;
  updateSelectedNodeStyle: (prop: string, val: string, targetSelector?: string, targetFile?: string) => Promise<void>;
  resetPropertyOverride: (prop: string, targetSelector?: string, targetFile?: string) => Promise<void>;
  updateRootVariable: (name: string, value: string) => Promise<void>;
  deleteSelectedNode: () => Promise<void>;
  duplicateSelectedNode: () => Promise<void>;
  reorderNodes: (parentId: string, orderedChildIds: string[]) => Promise<void>;

  // File & Code Actions
  updateFileDirectly: (path: string, content: string) => void;
  importDroppedFiles: (name: string, files: NativeFileItem[], rootPath?: string) => void;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  saveProject: () => Promise<boolean>;
  exportZip: () => Promise<void>;
}

export const useEditorStore = create<EditorState>((set, get) => {
  const vfs = new ProjectVFS();
  const history = new CommandHistory(100);

  // 监听历史栈变化更新 canUndo / canRedo 以及时间轴命令列表
  history.subscribe(() => {
    set({
      canUndo: history.canUndo(),
      canRedo: history.canRedo(),
      historyCommands: history.getAllCommands(),
    });
  });

  // 监听 VFS dirty 变化与内容变动版本
  vfs.onDirtyChange(() => {
    set((state) => ({
      isDirty: vfs.hasDirtyFiles(),
      vfsRevision: ((state && state.vfsRevision) || 0) + 1,
    }));
  });

  const parseActivePageTree = (pagePath: string) => {
    const file = vfs.getFile(pagePath);
    if (!file) return;

    const wasDirty = file.isDirty;
    const currentNodes = get()?.nodes;
    const { instrumentedHtml, nodes, rootId } = HtmlSourceEngine.parseAndIndex(file.content, currentNodes);
    // 注入运行时 DOM 索引与定位 ID
    vfs.updateContent(pagePath, instrumentedHtml);
    if (!wasDirty) {
      file.isDirty = false;
      file.originalContent = file.content;
    }

    // 解析所有 CSS 规则与 :root 变量
    const cssRules: CSSRuleInfo[] = [];
    const rootVars: Record<string, { value: string; sourceFile: string }> = {};

    // 1. 解析外部引用 CSS 文件
    for (const cssFile of vfs.getCssFiles()) {
      const parsed = CssEngine.parseCss(cssFile.content, cssFile.path);
      cssRules.push(...parsed);

      const vars = CssEngine.parseRootVariables(cssFile.content);
      for (const [k, v] of Object.entries(vars)) {
        rootVars[k] = { value: v, sourceFile: cssFile.path };
      }
    }

    // 2. 解析当前 HTML 页面中内联嵌入的 <style> 块中的规则与变量
    const styleTagRegex = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
    let styleMatch: RegExpExecArray | null;
    let styleCounter = 1;
    while ((styleMatch = styleTagRegex.exec(file.content)) !== null) {
      const styleContent = styleMatch[1];
      const sourceName = `<style #${styleCounter++}>`;
      const parsed = CssEngine.parseCss(styleContent, sourceName);
      cssRules.push(...parsed);

      const vars = CssEngine.parseRootVariables(styleContent);
      for (const [k, v] of Object.entries(vars)) {
        rootVars[k] = { value: v, sourceFile: sourceName };
      }
    }

    // 挖掘高频 Token
    const tokens = TokenAnalyzer.scanForColorTokens(vfs);

    const currentSelectedId = get()?.selectedNodeId;
    const isSelectedStillValid = currentSelectedId ? nodes.has(currentSelectedId) : false;

    set((state) => ({
      nodes,
      rootNodeId: rootId,
      selectedNodeId: isSelectedStillValid ? currentSelectedId : null,
      selectedNodeRect: isSelectedStillValid ? state.selectedNodeRect : null,
      parsedCssRules: cssRules,
      rootVariables: rootVars,
      detectedTokens: tokens,
      structureRevision: state.structureRevision + 1,
    }));
  };

  // 预载入默认样板工程，确保初次挂载时虚拟文件系统已具备完整内容
  for (const f of DEFAULT_SAMPLE_PROJECT.files) {
    vfs.setFile(f.path, f.content);
  }
  vfs.markClean();

  const initialFile = vfs.getFile(DEFAULT_SAMPLE_PROJECT.homepage);
  let initialNodes = new Map();
  let initialRootId = '';
  const initialCssRules: CSSRuleInfo[] = [];
  const initialRootVars: Record<string, { value: string; sourceFile: string }> = {};
  let initialTokens: any[] = [];

  if (initialFile) {
    const { instrumentedHtml, nodes, rootId } = HtmlSourceEngine.parseAndIndex(initialFile.content);
    vfs.updateContent(DEFAULT_SAMPLE_PROJECT.homepage, instrumentedHtml);
    initialFile.isDirty = false;
    initialFile.originalContent = initialFile.content;
    initialNodes = nodes;
    initialRootId = rootId;

    for (const cssFile of vfs.getCssFiles()) {
      const parsed = CssEngine.parseCss(cssFile.content, cssFile.path);
      initialCssRules.push(...parsed);

      const vars = CssEngine.parseRootVariables(cssFile.content);
      for (const [k, v] of Object.entries(vars)) {
        initialRootVars[k] = { value: v, sourceFile: cssFile.path };
      }
    }

    initialTokens = TokenAnalyzer.scanForColorTokens(vfs);
  }

  return {
    vfs,
    history,
    projectName: DEFAULT_SAMPLE_PROJECT.name,
    activePage: DEFAULT_SAMPLE_PROJECT.homepage,
    isDirty: false,
    vfsRevision: 0,
    structureRevision: 1,

    nodes: initialNodes,
    rootNodeId: initialRootId,
    selectedNodeId: null,
    hoveredNodeId: null,
    hoveredNodeRect: null,
    selectedNodeRect: null,
    selectedNodeBoxModel: null,
    selectedNodeComputedStyles: {},

    parsedCssRules: initialCssRules,
    rootVariables: initialRootVars,
    detectedTokens: initialTokens,
    symbols: new Map(),
    externalChangeNotice: null,
    activePseudoState: 'default',
    activeMediaSimulation: 'none',

    mode: 'layout',
    activeBreakpoint: BREAKPOINTS[0],
    zoom: 1,
    isAutoFit: true,
    panOffset: { x: 0, y: 0 },
    theme: typeof window !== 'undefined' && localStorage.getItem('rendora_theme') === 'dark' ? 'dark' : 'light',
    isSettingsModalOpen: false,
    isAiModalOpen: false,
    isAboutModalOpen: false,
    isCrossPageSyncOpen: false,

    isCodeDrawerOpen: false,
    codeTab: 'html',
    activeSidebarTab: 'layers',
    isCommandPaletteOpen: false,
    isSearchOpen: false,

    canUndo: false,
    canRedo: false,
    historyCommands: [],

    isRecentProjectsOpen: false,
    conflictState: null,

    init: () => {
      const savedTheme = typeof window !== 'undefined' ? localStorage.getItem('rendora_theme') : null;
      // 软件默认浅色，不随操作系统改变，仅在设置中由用户主动切换
      const currentTheme = savedTheme === 'dark' ? 'dark' : 'light';
      if (typeof document !== 'undefined') {
        if (currentTheme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
      set({ theme: currentTheme });
      get().loadSampleProject();
    },

    loadSampleProject: () => {
      vfs.clear();
      for (const f of DEFAULT_SAMPLE_PROJECT.files) {
        vfs.setFile(f.path, f.content);
      }
      vfs.markClean();

      ProjectStorage.recordProject({
        name: DEFAULT_SAMPLE_PROJECT.name,
        fileCount: DEFAULT_SAMPLE_PROJECT.files.length,
        pageCount: 1,
        isNativeDirectory: false,
      });

      set({
        projectName: DEFAULT_SAMPLE_PROJECT.name,
        activePage: DEFAULT_SAMPLE_PROJECT.homepage,
        selectedNodeId: null,
        hoveredNodeId: null,
      });

      parseActivePageTree(DEFAULT_SAMPLE_PROJECT.homepage);
    },

    loadFiles: (name, files, rootPath) => {
      vfs.clear();
      for (const f of files) {
        if (f.isDir) continue;
        if (f.blob) {
          vfs.setFile(f.path, f.blob, true);
        } else if (f.content !== undefined) {
          vfs.setFile(f.path, f.content, false);
        }
      }
      vfs.markClean();

      const htmlFiles = vfs.getHtmlFiles();
      const homepage = htmlFiles.find((f) => f.name === 'index.html')?.path || htmlFiles[0]?.path || '';

      set({
        projectName: name,
        projectRootPath: rootPath,
        activePage: homepage,
        selectedNodeId: null,
        hoveredNodeId: null,
      });

      if (homepage) {
        parseActivePageTree(homepage);
      }

      if (rootPath && NativeAdapter.isTauri()) {
        NativeAdapter.startWatchDirectory(rootPath).catch((err) =>
          console.warn('Failed to start watching directory on loadFiles:', err)
        );
      }

      ProjectStorage.recordProject({
        name,
        path: rootPath,
        fileCount: files.filter((f) => !f.isDir).length,
        pageCount: htmlFiles.length,
        isNativeDirectory: Boolean(rootPath),
      });
    },

    setActivePage: (pagePath) => {
      set({
        activePage: pagePath,
        selectedNodeId: null,
        hoveredNodeId: null,
        selectedNodeRect: null,
      });
      parseActivePageTree(pagePath);
    },

    deletePage: async (pagePath: string) => {
      const { vfs, activePage, setActivePage, history } = get();
      const targetFile = vfs.getFile(pagePath);
      if (!targetFile) return;

      const prevContent = targetFile.content;
      const prevActive = activePage;

      await history.pushAndExecute({
        id: `delete_page_${Date.now()}`,
        name: `Delete Page "${targetFile.name}"`,
        timestamp: Date.now(),
        execute: () => {
          vfs.deleteFile(pagePath);
          const remainingHtml = vfs.getHtmlFiles();
          if (remainingHtml.length === 0) {
            const defaultHome = 'index.html';
            vfs.setFile(defaultHome, '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Home</title></head><body><h1>Welcome</h1></body></html>');
            setActivePage(defaultHome);
          } else if (get().activePage === pagePath) {
            const next = remainingHtml.find((f) => f.name === 'index.html')?.path || remainingHtml[0].path;
            setActivePage(next);
          }
          set((state) => ({ structureRevision: state.structureRevision + 1 }));
        },
        undo: () => {
          vfs.setFile(pagePath, prevContent);
          setActivePage(prevActive);
          set((state) => ({ structureRevision: state.structureRevision + 1 }));
        },
        redo: () => {
          vfs.deleteFile(pagePath);
          const remainingHtml = vfs.getHtmlFiles();
          if (remainingHtml.length > 0 && get().activePage === pagePath) {
            const next = remainingHtml.find((f) => f.name === 'index.html')?.path || remainingHtml[0].path;
            setActivePage(next);
          }
          set((state) => ({ structureRevision: state.structureRevision + 1 }));
        },
      });
    },

    clonePage: (pagePath: string) => {
      const { vfs, setActivePage } = get();
      const file = vfs.getFile(pagePath);
      if (!file) return;

      const baseName = pagePath.replace(/\.html?$/i, '');
      const ext = pagePath.endsWith('.htm') ? '.htm' : '.html';
      let copyPath = `${baseName}-copy${ext}`;
      let counter = 1;
      while (vfs.getFile(copyPath)) {
        copyPath = `${baseName}-copy-${counter++}${ext}`;
      }

      vfs.setFile(copyPath, file.content);
      setActivePage(copyPath);
    },

    renamePage: (oldPath: string, newPath: string) => {
      const { vfs, activePage } = get();
      const success = vfs.renameFile(oldPath, newPath);
      if (success && activePage === oldPath) {
        set({ activePage: newPath });
        parseActivePageTree(newPath);
      } else {
        set({ isDirty: vfs.hasDirtyFiles() });
      }
    },

    setActiveBreakpoint: (bp) => {
      set({ activeBreakpoint: bp });
    },

    setActiveMediaSimulation: (mode) => {
      set({ activeMediaSimulation: mode });
      const iframe = document.querySelector('iframe') as HTMLIFrameElement;
      if (iframe?.contentWindow) {
        iframe.contentWindow.postMessage({ type: 'SET_MEDIA_SIMULATION', mode }, '*');
      }
    },

    setMode: (mode) => {
      set({ mode });
      // 通知 iframe 沙箱
      const iframe = document.querySelector('iframe') as HTMLIFrameElement;
      if (iframe?.contentWindow) {
        iframe.contentWindow.postMessage(
          {
            type: 'SET_INTERACT_MODE',
            enabled: mode === 'interact',
          },
          '*'
        );
      }
    },

    setZoom: (zoom) => set({ zoom, isAutoFit: false }),
    setIsAutoFit: (isAutoFit) => set({ isAutoFit }),
    setTheme: (theme) => {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('rendora_theme', theme);
      }
      if (typeof document !== 'undefined') {
        if (theme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
      set({ theme });
    },
    setSettingsModalOpen: (isSettingsModalOpen) => set({ isSettingsModalOpen }),
    setAiModalOpen: (isAiModalOpen) => set({ isAiModalOpen }),
    setAboutModalOpen: (isAboutModalOpen) => set({ isAboutModalOpen }),
    setCrossPageSyncOpen: (isCrossPageSyncOpen) => set({ isCrossPageSyncOpen }),
    setPanOffset: (panOffset) => set({ panOffset }),
    setCodeDrawerOpen: (isCodeDrawerOpen) => set({ isCodeDrawerOpen }),
    setCodeTab: (codeTab) => set({ codeTab }),
    setActiveSidebarTab: (activeSidebarTab) => set({ activeSidebarTab }),
    setActivePseudoState: (activePseudoState) => set({ activePseudoState }),
    setCommandPaletteOpen: (isCommandPaletteOpen) => set({ isCommandPaletteOpen }),
    setSearchOpen: (isSearchOpen) => set({ isSearchOpen }),
    setRecentProjectsOpen: (isRecentProjectsOpen) => set({ isRecentProjectsOpen }),
    setConflictState: (conflictState) => set({ conflictState }),
    resolveConflict: async (choice) => {
      const { conflictState, vfs, activePage } = get();
      if (!conflictState) return;
      if (choice === 'acceptDisk') {
        vfs.setFile(conflictState.filePath, conflictState.diskContent);
        parseActivePageTree(activePage);
      }
      set({ conflictState: null, externalChangeNotice: null });
    },

    selectNode: (id) => {
      set({ selectedNodeId: id });
      // 向沙箱发送选中消息同步状态
      const iframe = document.querySelector('iframe') as HTMLIFrameElement;
      if (iframe?.contentWindow && id) {
        iframe.contentWindow.postMessage({ type: 'SELECT_BY_ID', nodeId: id }, '*');
      }
    },

    hoverNode: (id, rect) => set({ hoveredNodeId: id, hoveredNodeRect: rect || null }),

    updateNodeBounds: (id, rect, boxModel, computed) => {
      const state = get();
      if (state.selectedNodeId === id) {
        set({
          selectedNodeRect: rect,
          selectedNodeBoxModel: boxModel || null,
          selectedNodeComputedStyles: computed || state.selectedNodeComputedStyles,
        });
      }
    },

    updateSelectedNodeText: async (newText) => {
      const { selectedNodeId, activePage, vfs, history } = get();
      if (!selectedNodeId || !activePage) return;

      const htmlFile = vfs.getFile(activePage);
      if (!htmlFile) return;

      const prevHtml = htmlFile.content;
      const nextHtml = HtmlSourceEngine.patchNodeText(prevHtml, selectedNodeId, newText);

      const sendHotText = (text: string) => {
        const iframe = document.querySelector('iframe') as HTMLIFrameElement;
        if (iframe?.contentWindow) {
          iframe.contentWindow.postMessage({ type: 'HOT_UPDATE_TEXT', nodeId: selectedNodeId, text }, '*');
          iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
        }
        // 同步更新 store 中的节点文本与树结构引用
        const nodesMap = get().nodes;
        const targetNode = nodesMap.get(selectedNodeId);
        if (targetNode) {
          targetNode.textContent = text;
          set({ nodes: new Map(nodesMap) });
        }
      };

      // 实时立即反馈
      sendHotText(newText);

      await history.pushAndExecute({
        id: `text_${Date.now()}`,
        name: `Change Text to "${newText.slice(0, 15)}"`,
        timestamp: Date.now(),
        execute: () => {
          vfs.updateContent(activePage, nextHtml);
          parseActivePageTree(activePage);
          sendHotText(newText);
        },
        undo: () => {
          vfs.updateContent(activePage, prevHtml);
          parseActivePageTree(activePage);
          const prevNode = get().nodes.get(selectedNodeId);
          sendHotText(prevNode?.textContent || '');
        },
        redo: () => {
          vfs.updateContent(activePage, nextHtml);
          parseActivePageTree(activePage);
          sendHotText(newText);
        },
      });
    },

    updateNodeAttribute: async (attrName: string, attrValue: string | null) => {
      const { selectedNodeId, activePage, vfs, history } = get();
      if (!selectedNodeId || !activePage) return;

      const htmlFile = vfs.getFile(activePage);
      if (!htmlFile) return;

      const prevHtml = htmlFile.content;
      const nextHtml = HtmlSourceEngine.patchNodeAttribute(prevHtml, selectedNodeId, attrName, attrValue);

      const sendHotAttr = (val: string | null) => {
        const iframe = document.querySelector('iframe') as HTMLIFrameElement;
        if (iframe?.contentWindow) {
          iframe.contentWindow.postMessage({
            type: 'HOT_PATCH_ATTRIBUTE',
            nodeId: selectedNodeId,
            name: attrName,
            value: val,
          }, '*');
          iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
        }
      };

      sendHotAttr(attrValue);

      await history.pushAndExecute({
        id: `attr_${attrName}_${Date.now()}`,
        name: `Set ${attrName}="${attrValue ?? ''}"`,
        timestamp: Date.now(),
        execute: () => {
          vfs.updateContent(activePage, nextHtml);
          parseActivePageTree(activePage);
          sendHotAttr(attrValue);
        },
        undo: () => {
          vfs.updateContent(activePage, prevHtml);
          parseActivePageTree(activePage);
          const node = get().nodes.get(selectedNodeId);
          sendHotAttr(node?.attributes[attrName] ?? null);
        },
        redo: () => {
          vfs.updateContent(activePage, nextHtml);
          parseActivePageTree(activePage);
          sendHotAttr(attrValue);
        },
      });
    },

    updateSelectedNodeStyle: async (prop, val, targetSelector, targetFile) => {
      const {
        selectedNodeId,
        nodes,
        vfs,
        activeBreakpoint,
        activeMediaSimulation,
        parsedCssRules,
        history,
        activePage,
        activePseudoState,
      } = get();
      if (!selectedNodeId) return;

      const node = nodes.get(selectedNodeId);
      if (!node) return;

      // 决定目标选择器：优先使用用户指定选择器；若无指定：如果元素有 ID 则使用 #id；如果类名多于1个则使用复合类名；否则使用首个类名或标签名
      let selector = targetSelector;
      if (!selector) {
        if (node.attributes.id) {
          selector = `#${node.attributes.id}`;
        } else if (node.classes.length > 1) {
          selector = `.${node.classes.join('.')}`;
        } else if (node.classes.length === 1) {
          selector = `.${node.classes[0]}`;
        } else {
          selector = node.tag;
        }
      }
      // 决定目标文件：优先使用用户指定文件，或首个 CSS 文件，或包含对应选择器的 CSS 文件
      let cssFile = targetFile;
      if (!cssFile) {
        const matchingRule = parsedCssRules.find((r) => r.selector === selector && !r.sourceFile.startsWith('<style'));
        cssFile = matchingRule ? matchingRule.sourceFile : vfs.getCssFiles()[0]?.path || 'css/style.css';
      }

      let file = vfs.getFile(cssFile);
      if (!file) {
        // 自动创建 CSS 文件并在当前页面注入引用，保证单 HTML 工程也能稳定可视化编辑
        vfs.setFile(cssFile, '');
        file = vfs.getFile(cssFile);
        const htmlFile = vfs.getFile(activePage);
        if (htmlFile && !htmlFile.content.includes(cssFile)) {
          const linkTag = `<link rel="stylesheet" href="${cssFile}">`;
          const patchedHtml = htmlFile.content.includes('</head>')
            ? htmlFile.content.replace('</head>', `  ${linkTag}\n</head>`)
            : `${linkTag}\n${htmlFile.content}`;
          vfs.updateContent(activePage, patchedHtml);
        }
      }
      if (!file) return;

      const prevCss = file.content;

      // 组合响应式宽度断点与非宽度媒体查询 (PRD 43 节)
      let mediaQuery = activeBreakpoint.mediaQuery;
      if (activeMediaSimulation === 'dark') {
        mediaQuery = mediaQuery
          ? `${mediaQuery} and (prefers-color-scheme: dark)`
          : '(prefers-color-scheme: dark)';
      } else if (activeMediaSimulation === 'print') {
        mediaQuery = 'print';
      }

      const nextCss = CssEngine.patchDeclaration(prevCss, selector, prop, val, mediaQuery, activePseudoState);

      // 即时乐观更新当前选中节点的计算样式
      set((state) => ({
        selectedNodeComputedStyles: {
          ...state.selectedNodeComputedStyles,
          [prop]: val,
        },
      }));

      await history.pushAndExecute({
        id: `style_${prop}_${Date.now()}`,
        name: `Set ${prop}: ${val}${activePseudoState !== 'default' ? ` (${activePseudoState})` : ''}`,
        timestamp: Date.now(),
        execute: () => {
          vfs.updateContent(cssFile!, nextCss);
          // 重新解析规则
          const updatedRules = CssEngine.parseCss(nextCss, cssFile!);
          set((state) => ({
            parsedCssRules: [
              ...state.parsedCssRules.filter((r) => r.sourceFile !== cssFile),
              ...updatedRules,
            ],
            selectedNodeComputedStyles: {
              ...state.selectedNodeComputedStyles,
              [prop]: val,
            },
          }));
          // 向沙箱热注入样式并重新计算位置
          const iframe = document.querySelector('iframe') as HTMLIFrameElement;
          if (iframe?.contentWindow) {
            iframe.contentWindow.postMessage({
              type: 'HOT_PATCH_CSS',
              css: nextCss,
              sourceFile: cssFile,
              nodeId: selectedNodeId,
              prop,
              value: val,
            }, '*');
            iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
          }
        },
        undo: () => {
          vfs.updateContent(cssFile!, prevCss);
          const restoredRules = CssEngine.parseCss(prevCss, cssFile!);
          set((state) => ({
            parsedCssRules: [
              ...state.parsedCssRules.filter((r) => r.sourceFile !== cssFile),
              ...restoredRules,
            ],
          }));
          const iframe = document.querySelector('iframe') as HTMLIFrameElement;
          if (iframe?.contentWindow) {
            iframe.contentWindow.postMessage({
              type: 'HOT_PATCH_CSS',
              css: prevCss,
              sourceFile: cssFile,
              nodeId: selectedNodeId,
            }, '*');
            iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
          }
        },
        redo: () => {
          vfs.updateContent(cssFile!, nextCss);
          const reRules = CssEngine.parseCss(nextCss, cssFile!);
          set((state) => ({
            parsedCssRules: [
              ...state.parsedCssRules.filter((r) => r.sourceFile !== cssFile),
              ...reRules,
            ],
            selectedNodeComputedStyles: {
              ...state.selectedNodeComputedStyles,
              [prop]: val,
            },
          }));
          const iframe = document.querySelector('iframe') as HTMLIFrameElement;
          if (iframe?.contentWindow) {
            iframe.contentWindow.postMessage({
              type: 'HOT_PATCH_CSS',
              css: nextCss,
              sourceFile: cssFile,
              nodeId: selectedNodeId,
              prop,
              value: val,
            }, '*');
            iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
          }
        },
      });
    },

    resetPropertyOverride: async (prop, targetSelector, targetFile) => {
      const {
        selectedNodeId,
        nodes,
        vfs,
        activeBreakpoint,
        parsedCssRules,
        history,
      } = get();
      if (!selectedNodeId || !activeBreakpoint.mediaQuery) return;

      const node = nodes.get(selectedNodeId);
      if (!node) return;

      const selector = targetSelector || (node.classes.length > 0 ? `.${node.classes[0]}` : node.tag);
      let cssFile = targetFile;
      if (!cssFile) {
        const matchingRule = parsedCssRules.find(
          (r) => r.selector === selector && r.mediaQuery === activeBreakpoint.mediaQuery
        );
        cssFile = matchingRule ? matchingRule.sourceFile : vfs.getCssFiles()[0]?.path || 'css/style.css';
      }

      const file = vfs.getFile(cssFile);
      if (!file) return;

      const prevCss = file.content;
      const nextCss = CssEngine.removeDeclaration(prevCss, selector, prop, activeBreakpoint.mediaQuery);
      if (prevCss === nextCss) return;

      await history.pushAndExecute({
        id: `reset_${prop}_${Date.now()}`,
        name: `Reset ${prop} override (${activeBreakpoint.name})`,
        timestamp: Date.now(),
        execute: () => {
          vfs.updateContent(cssFile!, nextCss);
          const updatedRules = CssEngine.parseCss(nextCss, cssFile!);
          set((state) => ({
            parsedCssRules: [
              ...state.parsedCssRules.filter((r) => r.sourceFile !== cssFile),
              ...updatedRules,
            ],
          }));
          const iframe = document.querySelector('iframe') as HTMLIFrameElement;
          if (iframe?.contentWindow) {
            iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
          }
        },
        undo: () => {
          vfs.updateContent(cssFile!, prevCss);
          const restoredRules = CssEngine.parseCss(prevCss, cssFile!);
          set((state) => ({
            parsedCssRules: [
              ...state.parsedCssRules.filter((r) => r.sourceFile !== cssFile),
              ...restoredRules,
            ],
          }));
        },
        redo: () => {
          vfs.updateContent(cssFile!, nextCss);
          const reRules = CssEngine.parseCss(nextCss, cssFile!);
          set((state) => ({
            parsedCssRules: [
              ...state.parsedCssRules.filter((r) => r.sourceFile !== cssFile),
              ...reRules,
            ],
          }));
        },
      });
    },

    updateRootVariable: async (name, value) => {
      const { rootVariables, vfs, history, activePage } = get();
      const info = rootVariables[name];
      if (!info) return;

      const file = vfs.getFile(info.sourceFile);
      if (!file) return;

      const prevCss = file.content;
      const nextCss = CssEngine.patchRootVariable(prevCss, name, value);

      await history.pushAndExecute({
        id: `var_${name}_${Date.now()}`,
        name: `Update ${name} to ${value}`,
        timestamp: Date.now(),
        execute: () => {
          vfs.updateContent(info.sourceFile, nextCss);
          parseActivePageTree(activePage);
        },
        undo: () => {
          vfs.updateContent(info.sourceFile, prevCss);
          parseActivePageTree(activePage);
        },
        redo: () => {
          vfs.updateContent(info.sourceFile, nextCss);
          parseActivePageTree(activePage);
        },
      });
    },

    setExternalNotice: (notice) => set({ externalChangeNotice: notice }),

    extractToken: async (rawValue, tokenName) => {
      const { vfs, activePage } = get();
      TokenAnalyzer.extractTokenAndReplace(vfs, rawValue, tokenName);
      // 重新解析当前页面与变量
      parseActivePageTree(activePage);
    },

    createSymbol: (masterNodeId, name, instanceIds) => {
      const { symbols, nodes } = get();
      const masterNode = nodes.get(masterNodeId);
      if (!masterNode) return;

      // 如果未指定 instanceIds，自动查找同类名的兄弟节点
      let matchedInstanceIds = instanceIds || [];
      if (matchedInstanceIds.length === 0 && masterNode.classes.length > 0) {
        const cls = masterNode.classes[0];
        for (const [id, n] of nodes.entries()) {
          if (n.classes.includes(cls)) {
            matchedInstanceIds.push(id);
          }
        }
      }

      const symbolId = `sym_${Date.now()}`;
      const newSymbols = new Map(symbols);
      newSymbols.set(symbolId, {
        id: symbolId,
        name: name || `${masterNode.name} Symbol`,
        masterNodeId,
        instanceNodeIds: matchedInstanceIds,
      });

      set({ symbols: newSymbols });
    },

    syncSymbol: async (symbolId) => {
      const { symbols, vfs, activePage, history } = get();
      const sym = symbols.get(symbolId);
      if (!sym || !activePage) return;

      const htmlFile = vfs.getFile(activePage);
      if (!htmlFile) return;

      const prevHtml = htmlFile.content;
      const nextHtml = ComponentDetector.syncMasterToInstances(
        prevHtml,
        sym.masterNodeId,
        sym.instanceNodeIds
      );

      await history.pushAndExecute({
        id: `sync_sym_${symbolId}_${Date.now()}`,
        name: `Sync Symbol "${sym.name}" to all instances`,
        timestamp: Date.now(),
        execute: () => {
          vfs.updateContent(activePage, nextHtml);
          parseActivePageTree(activePage);
        },
        undo: () => {
          vfs.updateContent(activePage, prevHtml);
          parseActivePageTree(activePage);
        },
        redo: () => {
          vfs.updateContent(activePage, nextHtml);
          parseActivePageTree(activePage);
        },
      });
    },

    detachSymbolInstance: (nodeId: string) => {
      const { symbols } = get();
      const newSymbols = new Map(symbols);
      let changed = false;

      for (const [symId, sym] of newSymbols.entries()) {
        const updated = ComponentDetector.detachInstance(sym, nodeId);
        if (updated === null) {
          newSymbols.delete(symId);
          changed = true;
          break;
        } else if (updated !== sym) {
          newSymbols.set(symId, updated);
          changed = true;
          break;
        }
      }

      if (changed) {
        set({ symbols: newSymbols });
      }
    },

    deleteSelectedNode: async () => {
      const { selectedNodeId, activePage, vfs, history } = get();
      if (!selectedNodeId || !activePage) return;

      const htmlFile = vfs.getFile(activePage);
      if (!htmlFile) return;

      const prevHtml = htmlFile.content;
      const nextHtml = HtmlSourceEngine.patchDeleteNode(prevHtml, selectedNodeId);

      await history.pushAndExecute({
        id: `delete_${selectedNodeId}`,
        name: `Delete Element`,
        timestamp: Date.now(),
        execute: () => {
          vfs.updateContent(activePage, nextHtml);
          set({ selectedNodeId: null, selectedNodeRect: null });
          parseActivePageTree(activePage);
        },
        undo: () => {
          vfs.updateContent(activePage, prevHtml);
          set({ selectedNodeId });
          parseActivePageTree(activePage);
        },
        redo: () => {
          vfs.updateContent(activePage, nextHtml);
          set({ selectedNodeId: null, selectedNodeRect: null });
          parseActivePageTree(activePage);
        },
      });
    },

    duplicateSelectedNode: async () => {
      const { selectedNodeId, activePage, vfs, history } = get();
      if (!selectedNodeId || !activePage) return;

      const htmlFile = vfs.getFile(activePage);
      if (!htmlFile) return;

      const prevHtml = htmlFile.content;
      const { newHtml, newVfsId } = HtmlSourceEngine.patchDuplicateNode(prevHtml, selectedNodeId);

      await history.pushAndExecute({
        id: `duplicate_${selectedNodeId}`,
        name: `Duplicate Element`,
        timestamp: Date.now(),
        execute: () => {
          vfs.updateContent(activePage, newHtml);
          set({ selectedNodeId: newVfsId });
          parseActivePageTree(activePage);
        },
        undo: () => {
          vfs.updateContent(activePage, prevHtml);
          set({ selectedNodeId });
          parseActivePageTree(activePage);
        },
        redo: () => {
          vfs.updateContent(activePage, newHtml);
          set({ selectedNodeId: newVfsId });
          parseActivePageTree(activePage);
        },
      });
    },

    reorderNodes: async (parentId, orderedChildIds) => {
      const { activePage, vfs, history } = get();
      if (!activePage) return;

      const htmlFile = vfs.getFile(activePage);
      if (!htmlFile) return;

      const prevHtml = htmlFile.content;
      const nextHtml = HtmlSourceEngine.patchReorderChildren(prevHtml, parentId, orderedChildIds);

      await history.pushAndExecute({
        id: `reorder_${parentId}_${Date.now()}`,
        name: `Reorder Elements`,
        timestamp: Date.now(),
        execute: () => {
          vfs.updateContent(activePage, nextHtml);
          parseActivePageTree(activePage);
        },
        undo: () => {
          vfs.updateContent(activePage, prevHtml);
          parseActivePageTree(activePage);
        },
        redo: () => {
          vfs.updateContent(activePage, nextHtml);
          parseActivePageTree(activePage);
        },
      });
    },

    updateFileDirectly: (path, content) => {
      const { vfs, activePage } = get();
      vfs.updateContent(path, content);
      if (path === activePage || path.endsWith('.css') || path.endsWith('.html') || path.endsWith('.htm')) {
        parseActivePageTree(activePage);

        const iframe = document.querySelector('iframe') as HTMLIFrameElement;
        if (iframe?.contentWindow) {
          if (path.endsWith('.css')) {
            iframe.contentWindow.postMessage({ type: 'HOT_PATCH_CSS', css: content, sourceFile: path }, '*');
            iframe.contentWindow.postMessage({ type: 'REFRESH_BOUNDS' }, '*');
          } else if (path === activePage) {
            set((state) => ({ structureRevision: state.structureRevision + 1 }));
          }
        }
      }
    },

    importDroppedFiles: (name, files, rootPath) => {
      const { vfs, activePage } = get();
      if (!files || files.length === 0) return;

      const htmlFiles = files.filter(
        (f) => f.path.endsWith('.html') || f.path.endsWith('.htm')
      );

      // 如果拖拽的是一个完整工程（包含 index.html 或多于 2 个文件）
      const hasIndexHtml = files.some((f) => f.name.toLowerCase() === 'index.html');
      const isWholeProject = hasIndexHtml || files.length > 2;

      if (isWholeProject) {
        get().loadFiles(name || 'Imported Project', files, rootPath);
        return;
      }

      // 如果拖入的是单张或几张独立页面/样式文件：融合追加到当前项目 VFS
      for (const f of files) {
        if (f.isDir) continue;
        if (f.blob) {
          vfs.setFile(f.path, f.blob, true);
        } else if (f.content !== undefined) {
          vfs.setFile(f.path, f.content, false);
        }
      }

      // 如果有 HTML 页面，自动切换到该页面并重新解析
      if (htmlFiles.length > 0) {
        const targetPage = htmlFiles[0].path;
        set({ activePage: targetPage, selectedNodeId: null, hoveredNodeId: null });
        parseActivePageTree(targetPage);
      } else {
        parseActivePageTree(activePage);
      }

      set((state) => ({ structureRevision: state.structureRevision + 1 }));
    },

    undo: async () => {
      await history.undo();
    },

    redo: async () => {
      await history.redo();
    },

    jumpToHistory: async (index: number) => {
      await history.jumpToIndex(index);
    },

    saveProject: async () => {
      let { vfs, projectRootPath, projectName } = get();
      const dirtyFiles = vfs.getDirtyFiles();
      if (dirtyFiles.length === 0) return true;

      // 如果未绑定本地物理目录（如导入 ZIP 或从样例开始），主动弹出目录选择器引导另存为
      if (!projectRootPath && NativeAdapter.isTauri()) {
        const selectedDir = await NativeAdapter.selectSaveDirectory();
        if (selectedDir) {
          projectRootPath = selectedDir;
          set({ projectRootPath: selectedDir });
          NativeAdapter.startWatchDirectory(selectedDir).catch((err) =>
            console.warn('Failed to start watching directory on saveProject:', err)
          );
          ProjectStorage.recordProject({
            name: projectName,
            path: selectedDir,
            fileCount: vfs.getAllFiles().length,
            pageCount: vfs.getHtmlFiles().length,
            isNativeDirectory: true,
          });
        } else {
          return false;
        }
      }

      // 无论如何，在 Web 环境下若无路径，自动触发 ZIP 导出下载，确保修改绝不静默丢失
      if (!projectRootPath) {
        await get().exportZip();
        vfs.markClean();
        return true;
      }

      const success = await NativeAdapter.saveFilesToDisk(
        projectRootPath,
        dirtyFiles,
        ProjectVFS.exportCleanHtml
      );
      if (success) {
        vfs.markClean();
        return true;
      }
      return false;
    },

    exportZip: async () => {
      const { vfs, projectName } = get();
      const zipBlob = await vfs.exportZip();
      const safeName = projectName.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
      NativeAdapter.triggerDownload(zipBlob, `${safeName}.zip`);
    },
  };
});
