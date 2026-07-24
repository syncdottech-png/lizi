import React, { useState } from 'react';
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
  Waves,
  Orbit,
  Zap,
  Globe,
  Droplets,
  SlidersHorizontal,
  Clock,
  Grid,
  Check,
  X,
  Search,
  Plus,
  Box,
  FileCode,
  Image as ImageIcon,
  CheckSquare,
  Square,
  ArrowRight,
  Download,
  Maximize2
} from 'lucide-react';
import { ModelGroup, ModelItem, ModelTransform, ParticleParams, TransitionEffect, InteractionState } from '../types';
import { exportGroupToStandaloneHtml } from '../utils/exportToHtml';

interface ModelGroupCarouselProps {
  modelGroups: ModelGroup[];
  activeGroup: ModelGroup;
  allModels: ModelItem[];
  activeModelId: string;
  modelsInGroup: ModelItem[];
  particleParams: ParticleParams;
  setParticleParams: React.Dispatch<React.SetStateAction<ParticleParams>>;
  interactionState: InteractionState;
  setInteractionState: React.Dispatch<React.SetStateAction<InteractionState>>;
  onSelectModel: (modelId: string) => void;
  onNextModel: () => void;
  onPrevModel: () => void;
  onAddModelToGroup?: (modelId: string, groupId: string) => void;
  onRemoveModelFromGroup?: (modelId: string, groupId: string) => void;
  onCreateGroup?: (name: string, description?: string) => void;
  onUpdateModelTransform?: (modelId: string, transform: ModelTransform) => void;
}

export const TRANSITION_EFFECTS: { id: TransitionEffect; label: string; icon: React.ReactNode; desc: string }[] = [
  {
    id: 'wave',
    label: '波动扩散 (Wave Burst)',
    icon: <Waves className="w-4 h-4 text-cyan-400" />,
    desc: '粒子以波浪辐射向外扩散与汇聚'
  },
  {
    id: 'vortex',
    label: '漩涡星云 (Spiral Vortex)',
    icon: <Orbit className="w-4 h-4 text-purple-400" />,
    desc: '粒子围绕中心轴极速漩涡扭转'
  },
  {
    id: 'quantum',
    label: '量子分解 (Quantum Jitter)',
    icon: <Zap className="w-4 h-4 text-emerald-400" />,
    desc: '高频量子矩阵散开重构'
  },
  {
    id: 'supernova',
    label: '超新星爆发 (Supernova)',
    icon: <Sparkles className="w-4 h-4 text-amber-400" />,
    desc: '核心重力塌陷，闪光爆发散开'
  },
  {
    id: 'cyberGrid',
    label: '赛博网格 (Cyber Grid)',
    icon: <Globe className="w-4 h-4 text-blue-400" />,
    desc: '三维扫描光栅与切片数据流'
  },
  {
    id: 'fluid',
    label: '流体熔融 (Fluid Melt)',
    icon: <Droplets className="w-4 h-4 text-teal-400" />,
    desc: '向下如液态波浪熔融流淌'
  }
];

export const ModelGroupCarousel: React.FC<ModelGroupCarouselProps> = ({
  modelGroups,
  activeGroup,
  allModels,
  activeModelId,
  modelsInGroup,
  particleParams,
  setParticleParams,
  interactionState,
  setInteractionState,
  onSelectModel,
  onNextModel,
  onPrevModel,
  onAddModelToGroup,
  onRemoveModelFromGroup,
  onCreateGroup,
  onUpdateModelTransform
}) => {
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showDensityMenu, setShowDensityMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newGroupName, setNewGroupName] = useState('');

  const activeModelItem = allModels.find((m) => m.id === activeModelId);

  // Filter models for table modal
  const filteredModels = allModels.filter((m) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-4xl flex flex-col items-center gap-2 pointer-events-auto select-none">
        {/* Top Banner: Auto-Carousel Progress Line */}
        {interactionState.autoCarousel && (
          <div className="w-full bg-cyan-950/40 rounded-full h-1 overflow-hidden border border-cyan-500/20 backdrop-blur-md">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 via-blue-400 to-cyan-300 transition-all duration-100 ease-linear shadow-[0_0_8px_rgba(0,240,255,0.8)]"
              style={{ width: `${interactionState.carouselProgress}%` }}
            />
          </div>
        )}

        {/* Main Glassmorphism Floating Control Console */}
        <div className="w-full bg-gray-950/85 border border-cyan-500/30 rounded-2xl p-2.5 md:p-3 backdrop-blur-xl shadow-[0_0_30px_rgba(0,240,255,0.15)] flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Left Section: Model Group Switcher & Click-to-Manage Button */}
          <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-cyan-950/60 border border-cyan-500/40 text-xs font-mono text-cyan-300">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline font-bold">模型组:</span>
              <select
                value={activeGroup.id}
                onChange={(e) =>
                  setInteractionState((prev) => ({
                    ...prev,
                    activeGroupId: e.target.value,
                    carouselProgress: 0
                  }))
                }
                className="bg-transparent text-cyan-300 font-bold focus:outline-none cursor-pointer pr-1"
              >
                {modelGroups.map((g) => (
                  <option key={g.id} value={g.id} className="bg-gray-900 text-gray-200">
                    {g.name} ({g.modelIds.length})
                  </option>
                ))}
              </select>
            </div>

            {/* Click to open Group Management Table Modal */}
            <button
              onClick={() => setShowGroupModal(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 hover:bg-cyan-500/30 hover:border-cyan-300 text-xs font-mono font-bold transition-all cursor-pointer shadow-sm shadow-cyan-500/20"
              title="点击进入模型组，在表格中配置组内模型"
            >
              <Grid className="w-3.5 h-3.5 text-cyan-400" />
              <span>进入管理</span>
            </button>

            {/* Particle Density Control Button & Popover */}
            <div className="relative">
              <button
                onClick={() => setShowDensityMenu(!showDensityMenu)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-gray-900/90 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-950/60 hover:border-cyan-300 text-xs font-mono font-bold transition-all cursor-pointer shadow-sm shadow-cyan-500/10"
                title="调整粒子点云渲染疏密 (粒子数量)"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>粒子疏密: {(particleParams.count / 10000).toFixed(1)}万</span>
                <SlidersHorizontal className="w-3 h-3 text-cyan-400/70 ml-0.5" />
              </button>

              {/* Density Popover Popup */}
              {showDensityMenu && (
                <div className="absolute bottom-12 left-0 w-72 bg-gray-950/95 border border-cyan-500/40 rounded-xl p-3 shadow-2xl backdrop-blur-2xl z-50 flex flex-col gap-2.5">
                  <div className="text-[10px] font-mono text-cyan-400/80 pb-1 uppercase tracking-wider flex items-center justify-between border-b border-cyan-500/20">
                    <span className="flex items-center gap-1 font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> 粒子疏密调控
                    </span>
                    <button
                      onClick={() => setShowDensityMenu(false)}
                      className="text-gray-400 hover:text-cyan-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Active Model Initial Scale Slider */}
                  {activeModelItem && onUpdateModelTransform && (
                    <div className="p-2 bg-gray-900/90 rounded-lg border border-cyan-500/20 space-y-1.5">
                      <div className="flex justify-between text-xs font-mono text-gray-300">
                        <span className="text-gray-300">当前模型初始尺寸 (Scale)</span>
                        <span className="text-cyan-400 font-bold">
                          {(activeModelItem.transform?.scale ?? 1.0).toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="4.0"
                        step="0.05"
                        value={activeModelItem.transform?.scale ?? 1.0}
                        onChange={(e) =>
                          onUpdateModelTransform(activeModelItem.id, {
                            scale: parseFloat(e.target.value),
                            offsetX: activeModelItem.transform?.offsetX ?? 0,
                            offsetY: activeModelItem.transform?.offsetY ?? 0,
                            offsetZ: activeModelItem.transform?.offsetZ ?? 0,
                            rotationX: activeModelItem.transform?.rotationX ?? 0,
                            rotationY: activeModelItem.transform?.rotationY ?? 0,
                            rotationZ: activeModelItem.transform?.rotationZ ?? 0
                          })
                        }
                        className="w-full accent-cyan-400 bg-gray-800 rounded-lg cursor-pointer h-1.5"
                      />
                    </div>
                  )}

                  {/* Particle Physical Size */}
                  <div className="p-2 bg-gray-900/90 rounded-lg border border-cyan-500/20 space-y-1.5">
                    <div className="flex justify-between text-xs font-mono text-gray-300">
                      <span className="text-gray-300">粒子物理尺寸 (Point Size)</span>
                      <span className="text-cyan-400 font-bold">
                        {particleParams.pointSize.toFixed(2)}
                      </span>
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
                      className="w-full accent-cyan-400 bg-gray-800 rounded-lg cursor-pointer h-1.5"
                    />
                    <div className="flex justify-between text-[9px] text-gray-500 font-mono">
                      <span>0.03 (最小尺寸)</span>
                      <span>0.40 (最大)</span>
                    </div>
                  </div>

                  {/* Range Slider for Particle Count */}
                  <div className="p-2 bg-gray-900/90 rounded-lg border border-cyan-500/20 space-y-1.5">
                    <div className="flex justify-between text-xs font-mono text-gray-300">
                      <span className="text-gray-300">点云粒子总量</span>
                      <span className="text-cyan-400 font-bold">
                        {particleParams.count.toLocaleString()} 粒子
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
                      className="w-full accent-cyan-400 bg-gray-800 rounded-lg cursor-pointer h-1.5"
                    />
                    <div className="flex justify-between text-[9px] text-gray-500 font-mono">
                      <span>1万 (极稀)</span>
                      <span>15万 (标准)</span>
                      <span>30万 (极密)</span>
                    </div>
                  </div>

                  {/* Preset Density Buttons */}
                  <div className="grid grid-cols-4 gap-1.5 text-[11px] font-mono">
                    {[
                      { label: '3万 稀疏', val: 30000 },
                      { label: '8万 适中', val: 80000 },
                      { label: '18万 密集', val: 180000 },
                      { label: '30万 极密', val: 300000 }
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        onClick={() =>
                          setParticleParams((prev) => ({
                            ...prev,
                            count: preset.val
                          }))
                        }
                        className={`py-1 px-1 rounded-lg border text-center transition-all cursor-pointer text-[10px] ${
                          particleParams.count === preset.val
                            ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 font-bold shadow-[0_0_8px_rgba(0,240,255,0.3)]'
                            : 'bg-gray-900/80 border-gray-800 text-gray-400 hover:border-cyan-500/40 hover:text-gray-200'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <p className="text-[9px] text-gray-500 font-mono text-center pt-1 border-t border-cyan-500/10">
                    ❖ 参数与尺寸针对当前模型独立保存，不影响其他模型
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Center Section: Model Cards Carousel (点按切换) */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-md py-1 px-1">
            {modelsInGroup.map((model) => {
              const isSelected = activeModelId === model.id;
              return (
                <button
                  key={model.id}
                  onClick={() => onSelectModel(model.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(0,240,255,0.3)] font-bold scale-105'
                      : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:border-cyan-500/40 hover:text-gray-200 hover:bg-gray-800/80'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isSelected ? 'bg-cyan-400 animate-pulse' : 'bg-gray-600'
                    }`}
                  />
                  <span>{model.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          {/* Right Section: Prev/Next & Auto Carousel Toggle */}
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            {/* Prev / Next Buttons */}
            <div className="flex items-center gap-1 bg-gray-900/80 rounded-xl p-1 border border-cyan-500/20">
              <button
                onClick={onPrevModel}
                className="p-1.5 rounded-lg text-gray-300 hover:text-cyan-300 hover:bg-cyan-950/50 transition-all cursor-pointer"
                title="上一模型"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={onNextModel}
                className="p-1.5 rounded-lg text-gray-300 hover:text-cyan-300 hover:bg-cyan-950/50 transition-all cursor-pointer"
                title="下一模型"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Auto Carousel Toggle Button */}
            <button
              onClick={() =>
                setInteractionState((prev) => ({
                  ...prev,
                  autoCarousel: !prev.autoCarousel,
                  carouselProgress: 0
                }))
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition-all cursor-pointer ${
                interactionState.autoCarousel
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_10px_rgba(0,240,255,0.25)]'
                  : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-cyan-500/40 hover:text-gray-200'
              }`}
              title="自动轮播模型组"
            >
              {interactionState.autoCarousel ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400" />
                  <span>轮播中</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-gray-400 fill-gray-400" />
                  <span>自动轮播</span>
                </>
              )}
            </button>

            {/* Carousel Interval Speed Selector */}
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-gray-400 bg-gray-900/80 px-2.5 py-1.5 rounded-xl border border-cyan-500/20">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline text-gray-400">单模型播放:</span>
              <select
                value={interactionState.carouselInterval}
                onChange={(e) =>
                  setInteractionState((prev) => ({
                    ...prev,
                    carouselInterval: parseInt(e.target.value, 10),
                    carouselProgress: 0
                  }))
                }
                className="bg-transparent text-cyan-200 font-bold focus:outline-none cursor-pointer"
              >
                <option value={3} className="bg-gray-950 text-cyan-200">3 秒</option>
                <option value={5} className="bg-gray-950 text-cyan-200">5 秒</option>
                <option value={8} className="bg-gray-950 text-cyan-200">8 秒</option>
                <option value={10} className="bg-gray-950 text-cyan-200">10 秒</option>
                <option value={15} className="bg-gray-950 text-cyan-200">15 秒</option>
                <option value={20} className="bg-gray-950 text-cyan-200">20 秒</option>
                <option value={30} className="bg-gray-950 text-cyan-200">30 秒</option>
                <option value={45} className="bg-gray-950 text-cyan-200">45 秒</option>
                <option value={60} className="bg-gray-950 text-cyan-200">60 秒</option>
              </select>
            </div>

            {/* Export Standalone HTML Button */}
            <button
              onClick={() =>
                exportGroupToStandaloneHtml(
                  activeGroup,
                  allModels,
                  particleParams,
                  interactionState.carouselInterval
                )
              }
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-cyan-950/90 border border-cyan-500/50 text-cyan-300 hover:bg-cyan-900 hover:border-cyan-300 hover:text-white shadow-[0_0_12px_rgba(0,240,255,0.25)] transition-all cursor-pointer whitespace-nowrap"
              title="将当前模型组轮播与粒子动画完整导出为独立运行的 HTML 网页文件"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>导出 HTML</span>
            </button>
          </div>
        </div>
      </div>

      {/* Model Group Management Table Modal */}
      {showGroupModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-gray-950 border border-cyan-500/40 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl shadow-cyan-500/20 overflow-hidden font-mono text-gray-200">
            {/* Modal Header */}
            <div className="p-4 bg-cyan-950/60 border-b border-cyan-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Grid className="w-5 h-5 text-cyan-400" />
                <div>
                  <h3 className="font-bold text-sm text-cyan-200">模型组管理表格</h3>
                  <p className="text-[11px] text-gray-400">
                    为组 <span className="text-cyan-300 font-bold">[{activeGroup.name}]</span> 选入或勾选所有参与轮播的粒子模型
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGroupModal(false)}
                className="p-1.5 rounded-lg bg-gray-900 border border-gray-700 text-gray-400 hover:text-cyan-300 hover:border-cyan-400 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Controls Bar */}
            <div className="p-3 bg-gray-900/60 border-b border-gray-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              {/* Group Selector */}
              <div className="flex items-center gap-2">
                <span className="text-gray-400 font-semibold">切换选定组:</span>
                <select
                  value={activeGroup.id}
                  onChange={(e) =>
                    setInteractionState((prev) => ({
                      ...prev,
                      activeGroupId: e.target.value
                    }))
                  }
                  className="bg-black/80 border border-cyan-500/40 rounded-lg px-2.5 py-1 text-cyan-300 font-bold focus:outline-none cursor-pointer"
                >
                  {modelGroups.map((g) => (
                    <option key={g.id} value={g.id} className="bg-gray-900">
                      {g.name} ({g.modelIds.length} 个模型)
                    </option>
                  ))}
                </select>
              </div>

              {/* Search Filter */}
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索模型名称..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-black/60 border border-gray-700 rounded-lg pl-8 pr-3 py-1 text-xs text-gray-200 focus:outline-none focus:border-cyan-400"
                />
              </div>

              {/* Select All / Deselect All */}
              {activeGroup.id !== 'group-all' && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      allModels.forEach((m) => onAddModelToGroup?.(m.id, activeGroup.id));
                    }}
                    className="px-2.5 py-1 bg-cyan-950 border border-cyan-500/40 text-cyan-300 rounded-lg hover:bg-cyan-900 transition-all text-[11px] font-bold"
                  >
                    全选选入
                  </button>
                  <button
                    onClick={() => {
                      allModels.forEach((m) => onRemoveModelFromGroup?.(m.id, activeGroup.id));
                    }}
                    className="px-2.5 py-1 bg-gray-900 border border-gray-700 text-gray-400 hover:text-rose-300 rounded-lg transition-all text-[11px]"
                  >
                    清空选入
                  </button>
                </div>
              )}
            </div>

            {/* Table Content */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-cyan-500/30 text-cyan-400 font-mono text-[11px] uppercase tracking-wider bg-cyan-950/30">
                    <th className="py-2.5 px-3">组内包含 (Included)</th>
                    <th className="py-2.5 px-3">模型名称</th>
                    <th className="py-2.5 px-3">数据源类型</th>
                    <th className="py-2.5 px-3">粒子采样点数</th>
                    <th className="py-2.5 px-3 text-right">即时激活重构</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {filteredModels.map((m) => {
                    const isIncluded = activeGroup.modelIds.includes(m.id);
                    const isCurrentCanvasModel = m.id === activeModelId;

                    return (
                      <tr
                        key={m.id}
                        className={`transition-all hover:bg-cyan-950/30 ${
                          isIncluded ? 'bg-cyan-950/20' : ''
                        }`}
                      >
                        {/* Checkbox / Toggle column */}
                        <td className="py-3 px-3">
                          {activeGroup.id === 'group-all' ? (
                            <span className="inline-flex items-center gap-1 text-[10px] text-cyan-400 font-bold bg-cyan-950 px-2 py-0.5 rounded border border-cyan-500/30">
                              <Check className="w-3 h-3" /> 全量包含
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                if (isIncluded) {
                                  onRemoveModelFromGroup?.(m.id, activeGroup.id);
                                } else {
                                  onAddModelToGroup?.(m.id, activeGroup.id);
                                }
                              }}
                              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                                isIncluded
                                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-sm shadow-cyan-500/20'
                                  : 'bg-gray-900 border-gray-700 text-gray-500 hover:text-gray-300'
                              }`}
                            >
                              {isIncluded ? (
                                <>
                                  <CheckSquare className="w-4 h-4 text-cyan-400" />
                                  <span>已加组</span>
                                </>
                              ) : (
                                <>
                                  <Square className="w-4 h-4 text-gray-500" />
                                  <span>加组</span>
                                </>
                              )}
                            </button>
                          )}
                        </td>

                        {/* Model Name Column */}
                        <td className="py-3 px-3 font-bold text-gray-200">
                          <div className="flex items-center gap-2">
                            {m.source === 'preset' ? (
                              <Box className="w-4 h-4 text-cyan-400 shrink-0" />
                            ) : m.source === 'image' ? (
                              <ImageIcon className="w-4 h-4 text-teal-400 shrink-0" />
                            ) : (
                              <FileCode className="w-4 h-4 text-purple-400 shrink-0" />
                            )}
                            <span>{m.name}</span>
                            {isCurrentCanvasModel && (
                              <span className="text-[9px] px-1.5 py-0.2 bg-cyan-500 text-black font-bold rounded animate-pulse">
                                正在渲染
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Source Type Column */}
                        <td className="py-3 px-3 text-gray-400">
                          {m.source === 'preset' ? (
                            <span className="text-cyan-300">预设三维多边形</span>
                          ) : m.source === 'image' ? (
                            <span className="text-teal-300">图像粒子矢量</span>
                          ) : (
                            <span className="text-purple-300">OBJ模型网格</span>
                          )}
                        </td>

                        {/* Vertex Count Column */}
                        <td className="py-3 px-3 text-gray-300 font-mono">
                          {m.vertexCount.toLocaleString()} 点
                        </td>

                        {/* Action Column */}
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => {
                              onSelectModel(m.id);
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                              isCurrentCanvasModel
                                ? 'bg-cyan-500 border-cyan-400 text-black'
                                : 'bg-gray-900 border-gray-700 text-gray-300 hover:border-cyan-400 hover:text-cyan-300'
                            }`}
                          >
                            {isCurrentCanvasModel ? '渲染中' : '重构此模型'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-gray-900/80 border-t border-gray-800 flex items-center justify-between text-xs text-gray-400">
              <span>共计 {allModels.length} 个模型，其中 {activeGroup.modelIds.length} 个在当前组内</span>
              <button
                onClick={() => setShowGroupModal(false)}
                className="px-4 py-1.5 bg-cyan-500 text-black font-bold rounded-lg hover:bg-cyan-400 transition-all cursor-pointer"
              >
                完成配置
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

