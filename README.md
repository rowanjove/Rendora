# Rendora

<p align="left">
  <img src="https://img.shields.io/badge/Tauri-v2-blue?logo=tauri&logoColor=white" alt="Tauri v2" />
  <img src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/License-MIT-green" alt="MIT License" />
</p>

面向源码的本地优先可视化前端编辑器。支持直接导入标准 HTML/CSS 项目，在保持源码结构与 CSS 层叠规则完整性的前提下，实现画布可视化调整与代码双向实时同步。

---

## 界面预览

### 可视化画布与样式检查器
![Rendora Studio Canvas](docs/images/preview-hero.png)

### 代码双向编辑与变更 Diff
![Two-way Monaco Editor & Diff](docs/images/preview-code.png)

### 移动端响应式排版巡检
![Responsive Audit Diagnostics](docs/images/preview-responsive.png)

---

## 设计理念

大多数可视化网页制作工具采用私有 JSON Schema 或重量级运行时框架，导出的代码难以维护且容易破坏既有代码结构。

Rendora 坚持 **Source-First（源码即单一可信源）** 理念：

1. **非破坏性 CSS 补丁引擎**：可视修改直接映射到目标 CSS 选择器规则，保留注释、空格与未修改属性，支持 `:root` 变量与伪类状态。
2. **文档流布局感知**：不滥用 `position: absolute`，尊重 Flexbox / Grid 与标准文档流。
3. **双向无损同步**：画布拖拽调整直接写入内存 VFS，Monaco 编辑器中的手动修改即时热更回画布。
4. **安全隔离沙箱**：画布内容在受控 iframe 沙箱中渲染，通过自定义 PostMessage 桥接协议实现宿主与被测页面的精准通信。

---

## 核心特性

- **多端响应式断点**：支持 Desktop (1440px)、Laptop (1024px)、Tablet (768px)、Mobile (390px) 实时切换，修改样式自动写入对应 `@media` 规则。
- **盒模型与可视化数值调节**：直观的 Margin / Padding 盒模型指示图，支持数值拖拽调节（Number Scrubber）与单位切换。
- **排版与颜色变量**：可视化调整字体、字重、字距、颜色，支持自动分析提取高频设计 Token。
- **响应式排版诊断**：自动扫描移动端固定超宽、未折行 Flex 挤压、非自适应图片等隐患，支持一键自适应排版修复。
- **本地项目全流程管理**：支持打开本地文件夹、导入整站 ZIP、拖拽单文件解析，以及外部文件变更监听与冲突解决。

---

## 技术架构

```text
src/
├── adapter/          # 本地文件系统桥接、Tauri 原生 API 适配与项目持久化
├── components/
│   ├── canvas/       # 缩放平移视口、iframe 通信沙箱与面包屑导航
│   ├── code/         # Monaco Editor 源码编辑与 Git Diff 视图
│   ├── inspector/    # 盒模型、布局、排版、变换与过渡样式面板
│   ├── modal/        # 系统设置、响应式诊断与近期项目模态框
│   ├── overlay/      # 画布高精度对齐线、选中高亮框与拖拽手柄
│   ├── shell/        # 顶部工具栏、断点切换与状态管理
│   └── sidebar/      # DOM 图层树、页面路由列表与设计变量面板
├── core/
│   ├── bridge/       # 沙箱 DOM 运行时注入脚本与通信协议
│   ├── history/      # 撤销/重做命令栈
│   ├── layout/       # 对齐吸附与流式排序计算引擎
│   ├── parser/       # CSS AST 解析器、非破坏性 Patch 引擎与 Token 分析器
│   ├── responsive/   # 移动端响应式排版分析与自适应修复器
│   └── vfs/          # 内存虚拟文件系统 (ProjectVFS) 与 ZIP 导入导出
└── store/            # 基于 Zustand 的编辑器全局状态中心
```

---

## 快速上手

### 环境要求

- Node.js 18+
- pnpm 9+
- Rust 1.75+（仅构建 Tauri 桌面端需要）

### 本地启动

```bash
# 1. 安装项目依赖
pnpm install

# 2. 启动 Web 版预览开发服务
pnpm dev

# 3. 运行核心引擎单元测试 (33 项全通过)
pnpm test

# 4. 构建生产产物
pnpm build
```

### 桌面端开发与打包

```bash
# 启动 Tauri 桌面客户端开发模式
pnpm tauri dev

# 打包全平台独立可执行文件
pnpm tauri build
```

---

## 核心引擎测试覆盖

项目包含涵盖核心解析、Patch、响应式与安全隔离的回归测试套件：

- `CssEngine`：规则解析、`:root` 变量更新、媒体查询定位与非破坏性样式追加。
- `HtmlSourceEngine`：节点语义命名推断、标签配对与安全的文本/类名更新。
- `ProjectVFS`：脱敏 HTML 清洗（剥离内部索引属性与通信脚本）与 ZIP 打包。
- `ResponsiveAutoFixer`：移动端固定尺寸与排版破版自动巡检。
- `RuntimeBridge`：跨窗口通信来源校验与样式特异性防护。

运行方式：

```bash
pnpm test
```

---

## 开源协议

本项目基于 [MIT License](LICENSE) 开源。
