import React, { useState } from 'react';
import {
  Sparkles,
  RotateCcw,
  HelpCircle,
  Activity,
  Box,
  MousePointer,
  Maximize2,
  Info,
  X,
  Play,
  Pause
} from 'lucide-react';
import { InteractionState, ParticleParams } from '../types';

interface CyberHUDProps {
  interactionState: InteractionState;
  particleParams: ParticleParams;
  setParticleParams: React.Dispatch<React.SetStateAction<ParticleParams>>;
  onMorphToggle: () => void;
  onResetView: () => void;
  activeModelName: string;
}

export const CyberHUD: React.FC<CyberHUDProps> = ({
  interactionState,
  particleParams,
  setParticleParams,
  onMorphToggle,
  onResetView,
  activeModelName,
}) => {
  const [showHelpModal, setShowHelpModal] = useState(false);

  const isModelMode = interactionState.currentMorphState === 'model';

  return (
    <>
      {/* Top Header Cyber Bar */}
      <div className="fixed top-5 left-5 z-20 pointer-events-none flex flex-col gap-2">
        <div className="flex items-center gap-3 bg-black/70 border border-cyan-500/30 backdrop-blur-xl px-4 py-2.5 rounded-2xl shadow-xl shadow-cyan-500/10 pointer-events-auto">
          <div className="p-2 rounded-xl bg-cyan-500/20 border border-cyan-400 text-cyan-300">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold font-mono tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-200 to-cyan-400 flex items-center gap-2">
              赛博:粒子交互系统
              <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                {(particleParams.count / 10000).toFixed(1)}万点云
              </span>
            </h1>
            <p className="text-[10px] text-cyan-400/80 font-mono flex items-center gap-2 mt-0.5">
              <span>形态: {isModelMode ? `[${activeModelName}]` : '[混沌星云]'}</span>
              <span>•</span>
              <span className="text-emerald-400 font-semibold">{interactionState.fps} FPS</span>
            </p>
          </div>
        </div>

        {/* Quick Hint Pill */}
        <div className="bg-black/60 border border-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl text-[11px] font-mono text-gray-300 flex items-center gap-2 pointer-events-auto max-w-md">
          <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>点击画布触发粒子重构 | 按住中键上下滑动控制缩放</span>
        </div>
      </div>

      {/* Bottom Floating Control Dock */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 p-1.5 rounded-2xl bg-black/80 border border-cyan-500/30 backdrop-blur-2xl shadow-2xl shadow-cyan-500/20">
        {/* Morph State Toggle */}
        <button
          onClick={onMorphToggle}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-xs font-bold transition-all duration-300 shadow-md ${
            isModelMode
              ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-black shadow-cyan-500/40 hover:brightness-110'
              : 'bg-gradient-to-r from-blue-900 to-cyan-900 text-cyan-200 border border-cyan-400/40 hover:border-cyan-300'
          }`}
        >
          <Box className="w-4 h-4" />
          {isModelMode ? '切换至: 混沌星云' : '切换至: OBJ模型轮廓'}
        </button>

        <div className="w-px h-6 bg-white/15 mx-1" />

        {/* Auto Rotate Toggle */}
        <button
          onClick={() =>
            setParticleParams((prev) => ({ ...prev, autoRotate: !prev.autoRotate }))
          }
          className={`p-2.5 rounded-xl border font-mono text-xs transition-colors flex items-center gap-1.5 ${
            particleParams.autoRotate
              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
              : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
          }`}
          title="切换自动旋转"
        >
          {particleParams.autoRotate ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>

        {/* Reset View */}
        <button
          onClick={onResetView}
          className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors"
          title="重置缩放与角度"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Help Guide Button */}
        <button
          onClick={() => setShowHelpModal(true)}
          className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors"
          title="交互说明与快捷键"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>

      {/* Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-lg bg-[#000810] border border-cyan-500/40 rounded-2xl p-6 text-white shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-cyan-500/20 pb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold font-mono text-cyan-200">
                  赛博粒子交互系统 // 算法与控制指南
                </h3>
              </div>
              <button
                onClick={() => setShowHelpModal(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs font-mono text-gray-300">
              <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/20 space-y-1">
                <h4 className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <MousePointer className="w-3.5 h-3.5" /> 1. 平滑旋转算法
                </h4>
                <p className="text-gray-400">
                  模型随鼠标在屏幕上的X轴位置实时平滑旋转，采用插值阻尼 (Lerp) 消除抖动，呈现行云流水的3D视差效果。
                </p>
              </div>

              <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/20 space-y-1">
                <h4 className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5" /> 2. 线性缩放算法
                </h4>
                <p className="text-gray-400">
                  按住鼠标中键滚轮并上下滑动（或直接滚动滚轮），平滑控制模型的 Scale 缩放，采用线性阻尼算法保证逻辑无抖动。
                </p>
              </div>

              <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/20 space-y-1">
                <h4 className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> 3. 点云形态重构 (Morph)
                </h4>
                <p className="text-gray-400">
                  点击画布任意位置，{(particleParams.count).toLocaleString()}个自定义 Shader 粒子在“混沌星云”与“3D OBJ 实体网格”之间进行三阶平滑重构。
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setShowHelpModal(false)}
                className="w-full py-2.5 rounded-xl bg-cyan-500 text-black font-mono font-bold text-xs hover:bg-cyan-400 transition-colors"
              >
                掌握控制，开始交互
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
