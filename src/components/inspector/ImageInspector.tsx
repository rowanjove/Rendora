import React, { useState } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { Image, Crop, Eye, Sparkles, Check, ChevronDown } from 'lucide-react';

export const ImageInspector: React.FC = () => {
  const {
    selectedNodeId,
    nodes,
    vfs,
    selectedNodeComputedStyles,
    updateNodeAttribute,
    updateSelectedNodeStyle,
  } = useEditorStore();

  const [isAssetPickerOpen, setIsAssetPickerOpen] = useState(false);

  if (!selectedNodeId) return null;
  const node = nodes.get(selectedNodeId);
  if (!node || node.tag !== 'img') return null;

  const currentSrc = node.attributes.src || '';
  const currentAlt = node.attributes.alt || '';
  const currentLoading = node.attributes.loading || 'lazy';

  const cs = selectedNodeComputedStyles;
  const currentObjectFit = cs['object-fit'] || 'fill';
  const currentObjectPosition = cs['object-position'] || '50% 50%';
  const currentAspectRatio = cs['aspect-ratio'] || 'auto';

  // 从 VFS 提取所有可用的图片资源
  const imageAssets = vfs.getAssetFiles().filter((f) => {
    const ext = f.name.split('.').pop()?.toLowerCase();
    return ['png', 'jpg', 'jpeg', 'svg', 'webp', 'gif', 'ico'].includes(ext || '');
  });

  const objectFitOptions = [
    { value: 'cover', label: 'Cover 铺满', desc: '裁剪多余部分保持比例' },
    { value: 'contain', label: 'Contain 包含', desc: '完整呈现图片不裁切' },
    { value: 'fill', label: 'Fill 拉伸', desc: '直接拉伸填满' },
    { value: 'none', label: 'None 原始', desc: '保持原始像素' },
    { value: 'scale-down', label: 'Scale Down', desc: '取较小尺寸' },
  ];

  const aspectRatios = [
    { label: 'Auto', value: 'auto' },
    { label: '16:9', value: '16 / 9' },
    { label: '4:3', value: '4 / 3' },
    { label: '1:1', value: '1 / 1' },
    { label: '3:2', value: '3 / 2' },
  ];

  const positions = [
    ['top left', 'top center', 'top right'],
    ['center left', 'center center', 'center right'],
    ['bottom left', 'bottom center', 'bottom right'],
  ];

  return (
    <div className="flex flex-col border-b border-studio-borderSubtle bg-studio-surface/40 p-3 gap-3">
      {/* 标题 */}
      <div className="flex items-center justify-between text-2xs font-semibold uppercase tracking-wider text-studio-textDim">
        <div className="flex items-center gap-1.5">
          <Image className="w-3 h-3 text-studio-accent" />
          <span>图片属性 (Image)</span>
        </div>
      </div>

      {/* 1. 图片源 (src) 替换 & 资源库选取 */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-3xs font-medium text-studio-textMuted">
          <span>图片路径 (src)</span>
          {imageAssets.length > 0 && (
            <button
              onClick={() => setIsAssetPickerOpen(!isAssetPickerOpen)}
              className="text-studio-accent hover:underline flex items-center gap-0.5"
            >
              <span>项目资源库 ({imageAssets.length})</span>
              <ChevronDown className={`w-2.5 h-2.5 transition-transform ${isAssetPickerOpen ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={currentSrc}
            onChange={(e) => updateNodeAttribute('src', e.target.value)}
            placeholder="images/banner.png 或 https://..."
            className="flex-1 bg-studio-panel border border-studio-border rounded px-2 h-6 font-mono text-2xs text-studio-text focus:outline-none focus:border-studio-accent"
          />
        </div>

        {/* 下拉选取项目自带图片 */}
        {isAssetPickerOpen && imageAssets.length > 0 && (
          <div className="flex flex-col gap-1 max-h-40 overflow-y-auto bg-studio-panel border border-studio-border rounded p-1.5 mt-1 shadow-lg">
            {imageAssets.map((asset) => (
              <button
                key={asset.path}
                onClick={() => {
                  updateNodeAttribute('src', asset.path);
                  setIsAssetPickerOpen(false);
                }}
                className={`flex items-center justify-between p-1 rounded text-2xs hover:bg-studio-hover text-left ${
                  currentSrc === asset.path ? 'bg-studio-accent/20 text-studio-accent font-medium' : 'text-studio-text'
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <span className="font-mono text-3xs truncate">{asset.path}</span>
                </div>
                {currentSrc === asset.path && <Check className="w-3 h-3 text-studio-accent shrink-0" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. Alt 描述 (无障碍与 SEO) */}
      <div className="flex flex-col gap-1">
        <label className="text-3xs font-medium text-studio-textMuted">替代文本 (Alt Text)</label>
        <input
          type="text"
          value={currentAlt}
          onChange={(e) => updateNodeAttribute('alt', e.target.value)}
          placeholder="描述图片内容..."
          className="bg-studio-panel border border-studio-border rounded px-2 h-6 text-2xs text-studio-text focus:outline-none focus:border-studio-accent"
        />
      </div>

      {/* 3. 裁剪比例 (aspect-ratio) */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-3xs font-medium text-studio-textMuted">
          <div className="flex items-center gap-1">
            <Crop className="w-3 h-3 text-studio-textDim" />
            <span>裁切比例 (Aspect Ratio)</span>
          </div>
          <span className="font-mono text-4xs text-studio-textDim">{currentAspectRatio}</span>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {aspectRatios.map((ratio) => {
            const isActive = currentAspectRatio.replace(/\s+/g, '') === ratio.value.replace(/\s+/g, '');
            return (
              <button
                key={ratio.value}
                onClick={() => updateSelectedNodeStyle('aspect-ratio', ratio.value)}
                className={`py-1 rounded text-3xs font-mono font-medium border transition-colors ${
                  isActive
                    ? 'bg-studio-accent text-white border-studio-accent shadow-sm'
                    : 'bg-studio-panel border-studio-border text-studio-textMuted hover:text-studio-text hover:border-studio-hover'
                }`}
              >
                {ratio.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. 填充模式 (object-fit) */}
      <div className="flex flex-col gap-1">
        <label className="text-3xs font-medium text-studio-textMuted">填充适配 (Object Fit)</label>
        <div className="grid grid-cols-3 gap-1">
          {objectFitOptions.map((opt) => {
            const isActive = currentObjectFit === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => updateSelectedNodeStyle('object-fit', opt.value)}
                title={opt.desc}
                className={`px-1.5 py-1 rounded text-3xs font-medium border text-center transition-colors truncate ${
                  isActive
                    ? 'bg-studio-accent text-white border-studio-accent shadow-sm font-semibold'
                    : 'bg-studio-panel border-studio-border text-studio-textMuted hover:text-studio-text hover:border-studio-hover'
                }`}
              >
                {opt.label.split(' ')[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. 焦点对齐 (object-position 九宫格) */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex flex-col">
          <label className="text-3xs font-medium text-studio-textMuted">焦点定位</label>
          <span className="font-mono text-4xs text-studio-textDim">{currentObjectPosition}</span>
        </div>
        <div className="grid grid-cols-3 gap-1 bg-studio-panel p-1 rounded border border-studio-border">
          {positions.flatMap((row) =>
            row.map((pos) => {
              const isActive = currentObjectPosition === pos;
              return (
                <button
                  key={pos}
                  onClick={() => updateSelectedNodeStyle('object-position', pos)}
                  title={pos}
                  className={`w-3.5 h-3.5 rounded-sm transition-colors ${
                    isActive ? 'bg-studio-accent' : 'bg-studio-border hover:bg-studio-hover'
                  }`}
                />
              );
            })
          )}
        </div>
      </div>

      {/* 6. 懒加载 (Loading) */}
      <div className="flex items-center justify-between pt-1 border-t border-studio-borderSubtle">
        <span className="text-3xs text-studio-textMuted">懒加载模式 (Lazy Load)</span>
        <button
          onClick={() => updateNodeAttribute('loading', currentLoading === 'lazy' ? 'eager' : 'lazy')}
          className={`px-2 py-0.5 rounded text-3xs font-mono font-medium border transition-colors ${
            currentLoading === 'lazy'
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-studio-panel text-studio-textDim border-studio-border'
          }`}
        >
          {currentLoading}
        </button>
      </div>
    </div>
  );
};
