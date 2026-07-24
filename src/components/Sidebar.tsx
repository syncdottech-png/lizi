import React, { useRef, useState } from 'react';
import {
  Upload,
  Box,
  Trash2,
  CheckCircle2,
  Sliders,
  Sparkles,
  Download,
  Palette,
  ChevronRight,
  ChevronLeft,
  X,
  Layers,
  FileCode,
  Flame,
  Maximize2,
  RotateCcw,
  Move,
  Clock,
  Bookmark,
  BookmarkCheck,
  Database
} from 'lucide-react';
import { ColorTheme, InteractionState, ModelGroup, ModelItem, ModelTransform, ParticleParams } from '../types';
import { parseOBJContent, getSampleOBJString } from '../utils/objParser';
import { parseImageToGeometry } from '../utils/imageParser';
import { exportGroupToStandaloneHtml } from '../utils/exportToHtml';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  models: ModelItem[];
  modelGroups?: ModelGroup[];
  activeGroupId?: string;
  activeModelId: string;
  onSelectModel: (modelId: string) => void;
  onUploadModels: (newModels: ModelItem[], targetGroupId?: string) => void;
  onDeleteModel: (modelId: string) => void;
  onSaveModelAsPreset?: (modelId: string) => void;
  onUpdateModelTransform: (modelId: string, transform: ModelTransform) => void;
  onCreateGroup?: (name: string, description?: string) => void;
  onAddModelToGroup?: (modelId: string, groupId: string) => void;
  onRemoveModelFromGroup?: (modelId: string, groupId: string) => void;
  particleParams: ParticleParams;
  setParticleParams: React.Dispatch<React.SetStateAction<ParticleParams>>;
  interactionState?: InteractionState;
  setInteractionState?: React.Dispatch<React.SetStateAction<InteractionState>>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
  models,
  modelGroups = [],
  activeGroupId,
  activeModelId,
  onSelectModel,
  onUploadModels,
  onDeleteModel,
  onSaveModelAsPreset,
  onUpdateModelTransform,
  onCreateGroup,
  onAddModelToGroup,
  onRemoveModelFromGroup,
  particleParams,
  setParticleParams,
  interactionState,
  setInteractionState,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<'models' | 'groups' | 'settings'>('models');
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [editingTransformModelId, setEditingTransformModelId] = useState<string | null>(null);

  // New Group Creation Form State
  const [newGroupName, setNewGroupName] = useState('');
  const [uploadTargetGroupId, setUploadTargetGroupId] = useState<string>('group-all');
  const [draggedOverGroupId, setDraggedOverGroupId] = useState<string | null>(null);

  const defaultTransform: ModelTransform = {
    scale: 1.0,
    offsetX: 0,
    offsetY: 0,
    offsetZ: 0,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0
  };

  // Handle Multi-OBJ / Image File Selection & Drag Drop
  const handleFiles = async (files: FileList | File[]) => {
    setUploadError(null);
    const newModels: ModelItem[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const lowerName = file.name.toLowerCase();
      const isOBJ = lowerName.endsWith('.obj');
      const isImage = lowerName.endsWith('.png') || lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg') || lowerName.endsWith('.webp') || lowerName.endsWith('.svg');

      if (!isOBJ && !isImage) {
        setUploadError(`文件 "${file.name}" 格式不支持，请上传 .obj 3D模型或 .png/.jpg/.svg 图片`);
        continue;
      }

      try {
        if (isOBJ) {
          const text = await file.text();
          const { geometry, vertexCount, faceCount } = parseOBJContent(text);

          const modelItem: ModelItem = {
            id: `user-${Date.now()}-${i}`,
            name: file.name.replace(/\.obj$/i, ''),
            type: 'obj',
            source: 'user',
            vertexCount,
            faceCount,
            sizeKb: Math.round(file.size / 1024),
            geometry,
            objData: text,
            active: false
          };

          newModels.push(modelItem);
        } else if (isImage) {
          const { geometry, vertexCount, sizeKb } = await parseImageToGeometry(file);

          const modelItem: ModelItem = {
            id: `user-img-${Date.now()}-${i}`,
            name: `图片: ${file.name.replace(/\.[^/.]+$/, '')}`,
            type: 'image',
            source: 'user',
            vertexCount,
            sizeKb,
            geometry,
            active: false
          };

          newModels.push(modelItem);
        }
      } catch (err: any) {
        console.error('Error parsing uploaded file:', err);
        setUploadError(`解析文件 "${file.name}" 失败: ${err.message || '格式错误'}`);
      }
    }

    if (newModels.length > 0) {
      onUploadModels(newModels, uploadTargetGroupId);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  // Download Sample OBJ file
  const handleDownloadSample = (type: 'cube' | 'pyramid' | 'star') => {
    const content = getSampleOBJString(type);
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cyber_${type}_sample.obj`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const colorThemes: { id: ColorTheme; name: string; gradient: string }[] = [
    { id: 'cyan-blue', name: '青蓝发光 (默认)', gradient: 'from-[#00f0ff] to-[#0044ff]' },
    { id: 'neon-purple', name: '霓虹紫光', gradient: 'from-[#ff00d0] to-[#7000ff]' },
    { id: 'matrix-green', name: '黑客矩阵', gradient: 'from-[#00ff66] to-[#008833]' },
    { id: 'amber-fire', name: '赛博烈焰', gradient: 'from-[#ffaa00] to-[#ff2200]' },
    { id: 'cyber-magenta', name: '极光品红', gradient: 'from-[#ff0055] to-[#00e5ff]' },
  ];

  return (
    <>
      {/* Sidebar Toggle Button on Floating HUD */}
      <button
        onClick={onToggle}
        className={`fixed top-5 right-5 z-40 flex items-center gap-2 px-4 py-2.5 rounded-xl border backdrop-blur-xl transition-all duration-300 shadow-lg ${
          isOpen
            ? 'bg-cyan-950/80 border-cyan-500/50 text-cyan-300 shadow-cyan-500/20'
            : 'bg-black/70 border-white/10 text-gray-300 hover:border-cyan-500/40 hover:text-cyan-400'
        }`}
      >
        <Layers className="w-4 h-4 text-cyan-400 animate-pulse" />
        <span className="text-xs font-mono font-semibold uppercase tracking-wider">
          {isOpen ? '关闭控制台' : '3D模型与参数'}
        </span>
        {isOpen ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      {/* Cyberpunk Glass Sidebar Drawer */}
      <div
        className={`fixed top-0 right-0 h-full w-80 sm:w-96 z-30 bg-[#000810]/90 backdrop-blur-2xl border-l border-cyan-500/20 text-white transition-transform duration-300 ease-in-out flex flex-col shadow-2xl ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="p-5 border-b border-cyan-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold font-mono tracking-wider text-cyan-200">
                CYBER // 控制中心
              </h2>
              <p className="text-[10px] text-cyan-500/70 font-mono">
                {(particleParams.count / 10000).toFixed(1)}万粒子重构系统
              </p>
            </div>
          </div>
          <button
            onClick={onToggle}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/10 bg-black/40 text-xs font-mono font-semibold">
          <button
            onClick={() => setActiveTab('models')}
            className={`flex-1 py-3 flex items-center justify-center gap-1.5 transition-colors border-b-2 ${
              activeTab === 'models'
                ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            模型库 ({models.length})
          </button>
          <button
            onClick={() => setActiveTab('groups')}
            className={`flex-1 py-3 flex items-center justify-center gap-1.5 transition-colors border-b-2 ${
              activeTab === 'groups'
                ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            模型组 ({modelGroups.length})
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-3 flex items-center justify-center gap-1.5 transition-colors border-b-2 ${
              activeTab === 'settings'
                ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            渲染与动效
          </button>
        </div>

        {/* Tab Content Container */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
          {activeTab === 'models' ? (
            <>
              {/* Target Group Selector for Upload */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-cyan-300">
                  <label className="font-semibold flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-cyan-400" />
                    3D模型/图片 上传构建
                  </label>
                  <div className="flex items-center gap-1 text-[11px] text-gray-400">
                    <span>上传至:</span>
                    <select
                      value={uploadTargetGroupId}
                      onChange={(e) => setUploadTargetGroupId(e.target.value)}
                      className="bg-gray-900 border border-cyan-500/30 rounded px-1.5 py-0.5 text-cyan-300 font-mono text-[10px] focus:outline-none"
                    >
                      <option value="group-all">全量模型库</option>
                      {modelGroups
                        .filter((g) => g.id !== 'group-all')
                        .map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingOver(true);
                  }}
                  onDragLeave={() => setIsDraggingOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                    isDraggingOver
                      ? 'border-cyan-400 bg-cyan-500/20 scale-[1.02]'
                      : 'border-cyan-500/30 bg-black/40 hover:border-cyan-400/60 hover:bg-cyan-950/20'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".obj,.png,.jpg,.jpeg,.webp,.svg"
                    multiple
                    className="hidden"
                    onChange={(e) => e.target.files && handleFiles(e.target.files)}
                  />
                  <div className="w-9 h-9 mx-auto mb-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                    <Upload className="w-4 h-4 animate-bounce" />
                  </div>
                  <p className="text-xs font-semibold text-gray-200 mb-0.5">
                    点击或拖拽 <span className="text-cyan-400">.OBJ模型</span> 或 <span className="text-cyan-400">图片</span> 至此
                  </p>
                  <p className="text-[10px] text-gray-400">
                    可自动同步追加至选定的模型分组中
                  </p>
                </div>

                {/* Local Memory Storage Engine Indicator */}
                <div className="p-2.5 bg-emerald-950/30 border border-emerald-500/30 rounded-xl flex items-center justify-between text-[11px] font-mono text-emerald-300">
                  <div className="flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                    <span>本地记忆引擎 (IndexedDB) 已就绪</span>
                  </div>
                  <span className="text-[10px] text-emerald-400/80 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                    免重复上传
                  </span>
                </div>

                {uploadError && (
                  <p className="text-xs text-rose-400 bg-rose-950/40 border border-rose-500/30 rounded-lg p-2 font-mono">
                    {uploadError}
                  </p>
                )}
              </div>

              {/* Sample Download Shortcuts */}
              <div className="p-3 bg-cyan-950/30 border border-cyan-500/20 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-cyan-300">
                  <span className="flex items-center gap-1">
                    <FileCode className="w-3.5 h-3.5" /> 测试用 Sample OBJ 下载
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleDownloadSample('cube')}
                    className="flex-1 py-1.5 px-2 bg-black/60 border border-cyan-500/30 rounded-lg text-[10px] font-mono text-cyan-300 hover:bg-cyan-500/20 flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" /> 立方体.obj
                  </button>
                  <button
                    onClick={() => handleDownloadSample('pyramid')}
                    className="flex-1 py-1.5 px-2 bg-black/60 border border-cyan-500/30 rounded-lg text-[10px] font-mono text-cyan-300 hover:bg-cyan-500/20 flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" /> 金字塔.obj
                  </button>
                  <button
                    onClick={() => handleDownloadSample('star')}
                    className="flex-1 py-1.5 px-2 bg-black/60 border border-cyan-500/30 rounded-lg text-[10px] font-mono text-cyan-300 hover:bg-cyan-500/20 flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" /> 八面星.obj
                  </button>
                </div>
              </div>

              {/* Model List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono font-semibold text-gray-400 uppercase tracking-wider">
                    当前模型库 ({models.length})
                  </h3>
                  <span className="text-[10px] text-cyan-400/80 font-mono">
                    可拖拽模型至组
                  </span>
                </div>

                <div className="space-y-2.5">
                  {models.map((m) => {
                    const isActive = m.id === activeModelId;
                    return (
                      <div
                        key={m.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', m.id);
                        }}
                        className={`p-3.5 rounded-xl border transition-all duration-200 relative group cursor-grab active:cursor-grabbing ${
                          isActive
                            ? 'bg-cyan-950/60 border-cyan-400 text-white shadow-lg shadow-cyan-500/10'
                            : 'bg-black/40 border-white/10 text-gray-300 hover:border-cyan-500/40 hover:bg-black/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              className={`p-2 rounded-lg border ${
                                isActive
                                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                                  : 'bg-white/5 border-white/10 text-gray-400'
                              }`}
                            >
                              <Box className="w-4 h-4" />
                            </div>
                            <div>
                              <h4 className="text-xs font-bold font-mono text-cyan-100 flex items-center gap-1.5 flex-wrap">
                                {m.name}
                                {m.source === 'preset' && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                                    内置预设
                                  </span>
                                )}
                                {m.source === 'custom_preset' && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold flex items-center gap-0.5">
                                    <BookmarkCheck className="w-2.5 h-2.5" /> 自定义预设
                                  </span>
                                )}
                                {m.source === 'user' && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-500/40 text-purple-300 font-mono flex items-center gap-0.5">
                                    <Database className="w-2.5 h-2.5" /> 已存记忆库
                                  </span>
                                )}
                              </h4>
                              <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                                采样点: 200,000 | 原始顶点: {m.vertexCount.toLocaleString()}
                                {m.sizeKb ? ` | ${m.sizeKb} KB` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {m.source === 'user' && onSaveModelAsPreset && (
                              <button
                                onClick={() => onSaveModelAsPreset(m.id)}
                                className="px-2 py-1 rounded-lg text-emerald-300 bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/40 transition-colors flex items-center gap-1 text-[10px] font-mono shadow-sm"
                                title="吸纳并固化为永久预设模型（无需重新上传）"
                              >
                                <Bookmark className="w-3 h-3 text-emerald-400" />
                                <span>吸纳为预设</span>
                              </button>
                            )}

                            {(m.source === 'user' || m.source === 'custom_preset') && (
                              <button
                                onClick={() => onDeleteModel(m.id)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                title="从本地记忆库与模型库中删除"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Quick Group Association Dropdown */}
                        <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono text-gray-400 pt-2 border-t border-white/5">
                          <span>加入/属于分组:</span>
                          <div className="flex flex-wrap gap-1">
                            {modelGroups
                              .filter((g) => g.id !== 'group-all')
                              .map((g) => {
                                const inGroup = g.modelIds.includes(m.id);
                                return (
                                  <button
                                    key={g.id}
                                    onClick={() => {
                                      if (inGroup) {
                                        onRemoveModelFromGroup?.(m.id, g.id);
                                      } else {
                                        onAddModelToGroup?.(m.id, g.id);
                                      }
                                    }}
                                    className={`px-1.5 py-0.5 rounded border transition-all cursor-pointer ${
                                      inGroup
                                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-bold'
                                        : 'bg-gray-900 border-gray-800 text-gray-500 hover:text-gray-300'
                                    }`}
                                  >
                                    {g.name.slice(0, 4)} {inGroup ? '✓' : '+'}
                                  </button>
                                );
                              })}
                          </div>
                        </div>

                        {/* Activate & Align Buttons */}
                        <div className="mt-2.5 space-y-2">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => onSelectModel(m.id)}
                              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-mono font-medium flex items-center justify-center gap-1.5 transition-all ${
                                isActive
                                  ? 'bg-cyan-500 text-black font-semibold shadow-md shadow-cyan-500/30'
                                  : 'bg-white/10 text-gray-200 hover:bg-cyan-500/20 hover:text-cyan-300 border border-white/5'
                              }`}
                            >
                              {isActive ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" /> 当前重构目标
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3.5 h-3.5" /> 选为重构目标
                                </>
                              )}
                            </button>

                            <button
                              onClick={() =>
                                setEditingTransformModelId(
                                  editingTransformModelId === m.id ? null : m.id
                                )
                              }
                              className={`p-1.5 rounded-lg border text-xs font-mono transition-colors ${
                                editingTransformModelId === m.id
                                  ? 'bg-cyan-500/30 border-cyan-400 text-cyan-200'
                                  : 'bg-black/50 border-white/10 text-gray-400 hover:text-cyan-300'
                              }`}
                              title="对齐与三维变换微调"
                            >
                              <Move className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Individual Alignment Editor Panel */}
                          {editingTransformModelId === m.id && (
                            <div className="p-3 bg-black/80 border border-cyan-500/30 rounded-xl space-y-2.5 font-mono text-xs">
                              <div className="flex items-center justify-between text-cyan-300 font-bold text-[11px] border-b border-cyan-500/20 pb-1">
                                <span className="flex items-center gap-1">
                                  <Maximize2 className="w-3.5 h-3.5 text-cyan-400" /> 单个对齐与三维调控
                                </span>
                                <button
                                  onClick={() =>
                                    onUpdateModelTransform(m.id, defaultTransform)
                                  }
                                  className="text-[10px] text-gray-400 hover:text-cyan-300 flex items-center gap-0.5"
                                  title="重置为默认居中"
                                >
                                  <RotateCcw className="w-3 h-3" /> 重置
                                </button>
                              </div>

                              {/* Scale */}
                              <div>
                                <div className="flex justify-between text-[10px] text-gray-300 mb-1">
                                  <span>缩放 (Scale)</span>
                                  <span className="text-cyan-400 font-bold">
                                    {(m.transform?.scale ?? 1.0).toFixed(2)}x
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min="0.1"
                                  max="4.0"
                                  step="0.05"
                                  value={m.transform?.scale ?? 1.0}
                                  onChange={(e) =>
                                    onUpdateModelTransform(m.id, {
                                      ...(m.transform || defaultTransform),
                                      scale: parseFloat(e.target.value)
                                    })
                                  }
                                  className="w-full accent-cyan-400 bg-gray-800 rounded-lg cursor-pointer h-1.5"
                                />
                              </div>

                              {/* Offsets (X, Y, Z) */}
                              <div className="grid grid-cols-3 gap-2 text-[10px]">
                                <div>
                                  <span className="text-gray-400 block mb-0.5">X 轴位移</span>
                                  <input
                                    type="number"
                                    step="0.5"
                                    value={m.transform?.offsetX ?? 0}
                                    onChange={(e) =>
                                      onUpdateModelTransform(m.id, {
                                        ...(m.transform || defaultTransform),
                                        offsetX: parseFloat(e.target.value) || 0
                                      })
                                    }
                                    className="w-full bg-gray-900 border border-gray-700 rounded px-1.5 py-0.5 text-cyan-200"
                                  />
                                </div>
                                <div>
                                  <span className="text-gray-400 block mb-0.5">Y 轴位移</span>
                                  <input
                                    type="number"
                                    step="0.5"
                                    value={m.transform?.offsetY ?? 0}
                                    onChange={(e) =>
                                      onUpdateModelTransform(m.id, {
                                        ...(m.transform || defaultTransform),
                                        offsetY: parseFloat(e.target.value) || 0
                                      })
                                    }
                                    className="w-full bg-gray-900 border border-gray-700 rounded px-1.5 py-0.5 text-cyan-200"
                                  />
                                </div>
                                <div>
                                  <span className="text-gray-400 block mb-0.5">Z 轴位移</span>
                                  <input
                                    type="number"
                                    step="0.5"
                                    value={m.transform?.offsetZ ?? 0}
                                    onChange={(e) =>
                                      onUpdateModelTransform(m.id, {
                                        ...(m.transform || defaultTransform),
                                        offsetZ: parseFloat(e.target.value) || 0
                                      })
                                    }
                                    className="w-full bg-gray-900 border border-gray-700 rounded px-1.5 py-0.5 text-cyan-200"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : activeTab === 'groups' ? (
            /* Model Groups Management Tab */
            <div className="space-y-6">
              {/* Create New Group Section */}
              <div className="p-3.5 bg-cyan-950/40 border border-cyan-500/30 rounded-xl space-y-3">
                <h3 className="text-xs font-mono font-bold text-cyan-300 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-cyan-400" /> 创建新模型分组 (New Group)
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="输入组名 (如: 赛博科幻组)"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="flex-1 bg-black/60 border border-cyan-500/30 rounded-lg px-2.5 py-1.5 text-xs text-cyan-100 font-mono focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    onClick={() => {
                      if (newGroupName.trim()) {
                        onCreateGroup?.(newGroupName.trim());
                        setNewGroupName('');
                      }
                    }}
                    className="px-3 py-1.5 bg-cyan-500 text-black font-mono font-bold text-xs rounded-lg hover:bg-cyan-400 transition-all cursor-pointer shadow-md shadow-cyan-500/20"
                  >
                    创建
                  </button>
                </div>
                <p className="text-[10px] text-gray-400 font-mono">
                  💡 创建后，可直接从底部全模型列表中按住模型卡片拖拽放入各分组内！
                </p>
              </div>

              {/* Group Cards List with Drop Targets */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-semibold text-gray-400 uppercase tracking-wider flex items-center justify-between">
                  <span>已创建的分组 ({modelGroups.length})</span>
                  <span className="text-[10px] text-cyan-400 font-mono">拖拽目标 (Drop Target)</span>
                </h3>

                <div className="space-y-3">
                  {modelGroups.map((group) => {
                    const groupModels = models.filter((m) => group.modelIds.includes(m.id));
                    const isHoveredGroup = draggedOverGroupId === group.id;

                    return (
                      <div
                        key={group.id}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDraggedOverGroupId(group.id);
                        }}
                        onDragLeave={() => {
                          if (draggedOverGroupId === group.id) {
                            setDraggedOverGroupId(null);
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDraggedOverGroupId(null);
                          const modelId = e.dataTransfer.getData('text/plain');
                          if (modelId) {
                            onAddModelToGroup?.(modelId, group.id);
                          }
                        }}
                        className={`p-3.5 bg-gray-950/80 border rounded-xl space-y-2.5 transition-all duration-200 ${
                          isHoveredGroup
                            ? 'border-cyan-400 bg-cyan-950/70 shadow-[0_0_20px_rgba(0,240,255,0.3)] scale-[1.01]'
                            : 'border-cyan-500/20 hover:border-cyan-500/40'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-xs font-bold font-mono text-cyan-200 flex items-center gap-2">
                              {group.name}
                              <span className="text-[9px] px-1.5 py-0.5 bg-cyan-950 text-cyan-400 rounded-full border border-cyan-500/30 font-mono">
                                {groupModels.length} 个模型
                              </span>
                            </h4>
                            {group.description && (
                              <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                                {group.description}
                              </p>
                            )}
                          </div>

                          {/* Export HTML for this specific group */}
                          <button
                            onClick={() =>
                              exportGroupToStandaloneHtml(
                                group,
                                models,
                                particleParams,
                                interactionState?.carouselInterval || 5
                              )
                            }
                            className="px-2 py-1 bg-cyan-950/80 border border-cyan-500/40 rounded-lg text-[10px] font-mono text-cyan-300 hover:bg-cyan-900 hover:text-white flex items-center gap-1 transition-all cursor-pointer"
                            title="将该分组内的所有粒子模型导出为可独立运行的 HTML 网页"
                          >
                            <Download className="w-3 h-3 text-cyan-400" />
                            <span>导出 HTML</span>
                          </button>
                        </div>

                        {/* Dropzone & Models inside group */}
                        <div
                          className={`p-2.5 rounded-lg border border-dashed transition-all min-h-[52px] flex flex-wrap gap-1.5 items-center ${
                            isHoveredGroup
                              ? 'bg-cyan-900/40 border-cyan-300 text-cyan-200'
                              : 'bg-black/60 border-cyan-500/20'
                          }`}
                        >
                          {groupModels.length === 0 ? (
                            <div className="text-[10px] font-mono text-gray-500 mx-auto py-1 text-center w-full flex items-center justify-center gap-1">
                              <Move className="w-3 h-3 text-cyan-400 animate-pulse" />
                              <span>拖拽下方全模型列表中任意模型文件名至此即可加入该组</span>
                            </div>
                          ) : (
                            groupModels.map((m) => (
                              <div
                                key={m.id}
                                className="flex items-center gap-1.5 px-2 py-1 bg-cyan-950/90 border border-cyan-500/40 rounded text-[11px] font-mono text-cyan-200 shadow-sm"
                              >
                                <span>{m.name.split(' ')[0]}</span>
                                {group.id !== 'group-all' && (
                                  <button
                                    onClick={() => onRemoveModelFromGroup?.(m.id, group.id)}
                                    className="text-gray-400 hover:text-rose-400 ml-1 cursor-pointer"
                                    title="从该组移除"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Drag Source: Full Model List */}
              <div className="pt-4 border-t border-cyan-500/20 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono font-bold text-cyan-300 flex items-center gap-1.5">
                    <Box className="w-4 h-4 text-cyan-400" /> 全模型文件名列表 (按住拖拽至上方目标组)
                  </h3>
                  <span className="text-[10px] font-mono text-gray-400">
                    共 {models.length} 个模型
                  </span>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar p-1">
                  {models.map((m) => (
                    <div
                      key={m.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', m.id);
                      }}
                      className="p-2.5 bg-black/60 border border-cyan-500/20 rounded-xl hover:border-cyan-400 hover:bg-cyan-950/30 transition-all cursor-grab active:cursor-grabbing flex items-center justify-between group text-xs font-mono"
                    >
                      <div className="flex items-center gap-2">
                        <Move className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                        <span className="font-bold text-gray-200 group-hover:text-cyan-200">
                          {m.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-gray-400">
                        <span>{m.vertexCount.toLocaleString()} 点</span>
                        <span className="px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-500/30">
                          {m.source === 'preset' ? '预设' : m.source === 'image' ? '图像' : 'OBJ'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Settings Tab */
            <div className="space-y-6">
              {/* Color Theme Selector */}
              <div>
                <label className="text-xs font-mono font-semibold text-cyan-300 mb-2 block flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-cyan-400" />
                  渐变色彩主题 (Gradient Color Theme)
                </label>
                <div className="space-y-2">
                  {colorThemes.map((theme) => {
                    const isSelected = particleParams.colorTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        onClick={() =>
                          setParticleParams((prev) => ({ ...prev, colorTheme: theme.id }))
                        }
                        className={`w-full p-2.5 rounded-xl border flex items-center justify-between transition-all ${
                          isSelected
                            ? 'bg-cyan-950/60 border-cyan-400 text-cyan-200 shadow-md shadow-cyan-500/10'
                            : 'bg-black/40 border-white/10 text-gray-300 hover:border-cyan-500/40'
                        }`}
                      >
                        <span className="text-xs font-mono font-medium">{theme.name}</span>
                        <div className={`w-12 h-3.5 rounded-full bg-gradient-to-r ${theme.gradient} border border-white/20`} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sliders */}
              <div className="space-y-4 pt-2">
                {/* Particle Count Slider */}
                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-gray-300 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      粒子渲染数量 (Particle Count)
                    </span>
                    <span className="text-cyan-400 font-bold">
                      {(particleParams.count / 10000).toFixed(1)}万 ({particleParams.count.toLocaleString()})
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10000"
                    max="300000"
                    step="5000"
                    value={particleParams.count}
                    onChange={(e) =>
                      setParticleParams((prev) => ({
                        ...prev,
                        count: parseInt(e.target.value, 10)
                      }))
                    }
                    className="w-full accent-cyan-400 bg-gray-800 rounded-lg cursor-pointer"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    滑动实时调动点云渲染密度，范围 <span className="text-cyan-300 font-bold">1万 - 30万</span> 粒子
                  </p>
                </div>

                {/* Bloom Strength */}
                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-gray-300 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      Unreal Bloom 发光强度
                    </span>
                    <span className="text-cyan-400 font-bold">{particleParams.bloomStrength.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="3.0"
                    step="0.05"
                    value={particleParams.bloomStrength}
                    onChange={(e) =>
                      setParticleParams((prev) => ({
                        ...prev,
                        bloomStrength: parseFloat(e.target.value)
                      }))
                    }
                    className="w-full accent-cyan-400 bg-gray-800 rounded-lg cursor-pointer"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    发光强度最小值可调至 <span className="text-cyan-300 font-bold">0.05</span>
                  </p>
                </div>

                {/* Point Size */}
                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-gray-300">粒子物理尺寸 (Point Size)</span>
                    <span className="text-cyan-400 font-bold">{particleParams.pointSize.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.03"
                    max="0.4"
                    step="0.01"
                    value={particleParams.pointSize}
                    onChange={(e) =>
                      setParticleParams((prev) => ({
                        ...prev,
                        pointSize: parseFloat(e.target.value)
                      }))
                    }
                    className="w-full accent-cyan-400 bg-gray-800 rounded-lg cursor-pointer"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    最小物理尺寸可调至 <span className="text-cyan-300 font-bold">0.03</span> | 参数针对单模型独立保存
                  </p>
                </div>

                {/* Morph Transition Speed */}
                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-gray-300">粒子重构过渡耗时 (秒)</span>
                    <span className="text-cyan-400 font-bold">{particleParams.morphSpeed.toFixed(2)}s</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1.2"
                    step="0.05"
                    value={particleParams.morphSpeed}
                    onChange={(e) =>
                      setParticleParams((prev) => ({
                        ...prev,
                        morphSpeed: parseFloat(e.target.value)
                      }))
                    }
                    className="w-full accent-cyan-400 bg-gray-800 rounded-lg cursor-pointer"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    当前设置为 <span className="text-cyan-300 font-bold">{particleParams.morphSpeed}秒</span>，可在1秒内高速完成星云与形态的相互重构
                  </p>
                </div>

                {/* Rotation Speed */}
                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-gray-300">自动旋转速率 (Auto Rotation)</span>
                    <span className="text-cyan-400 font-bold">{particleParams.rotationSpeed.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="4.0"
                    step="0.2"
                    value={particleParams.rotationSpeed}
                    onChange={(e) =>
                      setParticleParams((prev) => ({
                        ...prev,
                        rotationSpeed: parseFloat(e.target.value)
                      }))
                    }
                    className="w-full accent-cyan-400 bg-gray-800 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Single Model Carousel Duration */}
                <div className="p-3 bg-cyan-950/40 rounded-xl border border-cyan-500/30 space-y-2">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-cyan-300 font-bold flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-cyan-400" />
                      单模型播放时间 (秒)
                    </span>
                    <span className="text-cyan-400 font-bold">
                      {interactionState?.carouselInterval || 5} 秒 / 模型
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="3"
                      max="60"
                      step="1"
                      value={interactionState?.carouselInterval || 5}
                      onChange={(e) =>
                        setInteractionState?.((prev) => ({
                          ...prev,
                          carouselInterval: parseInt(e.target.value, 10),
                          carouselProgress: 0
                        }))
                      }
                      className="flex-1 accent-cyan-400 bg-gray-800 rounded-lg cursor-pointer h-1.5"
                    />
                    <select
                      value={interactionState?.carouselInterval || 5}
                      onChange={(e) =>
                        setInteractionState?.((prev) => ({
                          ...prev,
                          carouselInterval: parseInt(e.target.value, 10),
                          carouselProgress: 0
                        }))
                      }
                      className="bg-gray-900 border border-cyan-500/40 rounded-lg px-2 py-1 text-xs text-cyan-200 font-mono focus:outline-none"
                    >
                      <option value={3}>3s</option>
                      <option value={5}>5s</option>
                      <option value={8}>8s</option>
                      <option value={10}>10s</option>
                      <option value={15}>15s</option>
                      <option value={20}>20s</option>
                      <option value={30}>30s</option>
                      <option value={45}>45s</option>
                      <option value={60}>60s</option>
                    </select>
                  </div>
                  <p className="text-[10px] text-gray-400 font-mono">
                    💡 每个 3D 模型在自动轮播时播放停留的时长，统一设为相同秒数 (可在 3s~60s 间随意调整)
                  </p>
                </div>

                {/* Export Standalone WebGL HTML Button */}
                <div className="pt-2">
                  <button
                    onClick={() => {
                      const currentGroup =
                        modelGroups.find((g) => g.id === activeGroupId) ||
                        modelGroups[0] || {
                          id: 'group-all',
                          name: '全模型组',
                          modelIds: models.map((m) => m.id)
                        };
                      exportGroupToStandaloneHtml(
                        currentGroup,
                        models,
                        particleParams,
                        interactionState?.carouselInterval || 5
                      );
                    }}
                    className="w-full py-3 px-3 bg-gradient-to-r from-cyan-950 via-blue-950 to-purple-950 border border-cyan-500/50 rounded-xl text-xs font-mono font-bold text-cyan-200 hover:border-cyan-300 hover:text-white hover:shadow-[0_0_20px_rgba(0,240,255,0.35)] flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-cyan-400" />
                    <span>导出当前组轮播为 HTML (Standalone Page)</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
