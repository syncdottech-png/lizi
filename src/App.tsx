import React, { useState, useMemo, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { CyberCanvas } from './components/CyberCanvas';
import { Sidebar } from './components/Sidebar';
import { CyberHUD } from './components/CyberHUD';
import { ModelGroupCarousel } from './components/ModelGroupCarousel';
import { InteractionState, ModelGroup, ModelItem, ModelTransform, ParticleParams } from './types';
import { createPresetGeometry } from './utils/particleGenerator';
import {
  loadModelsFromStorage,
  saveModelToStorage,
  deleteModelFromStorage,
  loadGroupsFromStorage,
  saveGroupsToStorage
} from './utils/storageDB';

export const DEFAULT_PARTICLE_PARAMS: ParticleParams = {
  count: 180000,
  pointSize: 0.16,
  bloomStrength: 1.4,
  bloomRadius: 0.5,
  bloomThreshold: 0.2,
  morphSpeed: 2.0, // 2s dispersal and reconstruction duration
  noiseIntensity: 0.3,
  colorTheme: 'cyan-blue',
  autoRotate: true,
  rotationSpeed: 0.2, // 0.2x rotation speed
  transitionEffect: 'wave'
};

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Default Preset Models with per-model independent particleParams & initial transforms
  const initialModels = useMemo<ModelItem[]>(() => {
    return [
      {
        id: 'preset-lotus',
        name: '赛博莲花 (Cyber Lotus)',
        source: 'preset',
        vertexCount: 18400,
        geometry: createPresetGeometry('lotus'),
        active: true,
        transform: { scale: 1.0, offsetX: 0, offsetY: 0, offsetZ: 0, rotationX: 0, rotationY: 0, rotationZ: 0 },
        particleParams: { ...DEFAULT_PARTICLE_PARAMS, colorTheme: 'cyan-blue' }
      },
      {
        id: 'preset-torus',
        name: '赛博螺旋结 (Torus Knot)',
        source: 'preset',
        vertexCount: 24000,
        geometry: createPresetGeometry('torusKnot'),
        active: false,
        transform: { scale: 1.0, offsetX: 0, offsetY: 0, offsetZ: 0, rotationX: 0, rotationY: 0, rotationZ: 0 },
        particleParams: { ...DEFAULT_PARTICLE_PARAMS, colorTheme: 'neon-purple' }
      },
      {
        id: 'preset-skull',
        name: '赛博机甲面具 (Cyber Mask)',
        source: 'preset',
        vertexCount: 32000,
        geometry: createPresetGeometry('skull'),
        active: false,
        transform: { scale: 1.0, offsetX: 0, offsetY: 0, offsetZ: 0, rotationX: 0, rotationY: 0, rotationZ: 0 },
        particleParams: { ...DEFAULT_PARTICLE_PARAMS, colorTheme: 'matrix-green' }
      },
      {
        id: 'preset-star',
        name: '赛博星云核心 (Star Core)',
        source: 'preset',
        vertexCount: 12000,
        geometry: createPresetGeometry('star'),
        active: false,
        transform: { scale: 1.0, offsetX: 0, offsetY: 0, offsetZ: 0, rotationX: 0, rotationY: 0, rotationZ: 0 },
        particleParams: { ...DEFAULT_PARTICLE_PARAMS, colorTheme: 'amber-fire' }
      },
      {
        id: 'preset-helix',
        name: 'DNA双螺旋 (Cyber Helix)',
        source: 'preset',
        vertexCount: 16000,
        geometry: createPresetGeometry('helix'),
        active: false,
        transform: { scale: 1.0, offsetX: 0, offsetY: 0, offsetZ: 0, rotationX: 0, rotationY: 0, rotationZ: 0 },
        particleParams: { ...DEFAULT_PARTICLE_PARAMS, colorTheme: 'cyber-magenta' }
      },
      {
        id: 'preset-pyramid',
        name: '量子金字塔 (Quantum Pyramid)',
        source: 'preset',
        vertexCount: 15000,
        geometry: createPresetGeometry('pyramid'),
        active: false,
        transform: { scale: 1.0, offsetX: 0, offsetY: 0, offsetZ: 0, rotationX: 0, rotationY: 0, rotationZ: 0 },
        particleParams: { ...DEFAULT_PARTICLE_PARAMS, colorTheme: 'cyan-blue' }
      }
    ];
  }, []);

  const [models, setModels] = useState<ModelItem[]>(initialModels);
  const [activeModelId, setActiveModelId] = useState<string>('preset-lotus');

  // Load persisted custom models and groups from IndexedDB memory on app start
  useEffect(() => {
    async function initStorage() {
      try {
        const storedModels = await loadModelsFromStorage();
        if (storedModels && storedModels.length > 0) {
          setModels((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const newToAppend = storedModels.filter((m) => !existingIds.has(m.id));
            return [...newToAppend, ...prev];
          });
        }

        const storedGroups = await loadGroupsFromStorage();
        if (storedGroups && storedGroups.length > 0) {
          setCustomGroups(storedGroups);
        }
      } catch (err) {
        console.error('Error loading memory storage on launch:', err);
      }
    }
    initStorage();
  }, []);

  // Active Particle Parameters (initialized from preset-lotus)
  const [particleParams, setParticleParams] = useState<ParticleParams>({
    ...DEFAULT_PARTICLE_PARAMS
  });

  // Handler to update particle params and persist them onto the currently active model
  const handleSetParticleParams: React.Dispatch<React.SetStateAction<ParticleParams>> = useCallback(
    (action) => {
      setParticleParams((prev) => {
        const updated = typeof action === 'function' ? action(prev) : action;
        if (activeModelId) {
          setModels((prevModels) =>
            prevModels.map((m) => {
              if (m.id === activeModelId) {
                const updatedModel = { ...m, particleParams: updated };
                if (m.source === 'user' || m.source === 'custom_preset') {
                  saveModelToStorage(updatedModel, m.source === 'custom_preset');
                }
                return updatedModel;
              }
              return m;
            })
          );
        }
        return updated;
      });
    },
    [activeModelId]
  );

  // Dynamic Model Groups State (Supports creating custom groups, adding/removing models)
  const [customGroups, setCustomGroups] = useState<ModelGroup[]>([
    {
      id: 'group-mythology',
      name: '赛博神话与核心',
      description: '莲花、面具、基因螺旋与星核',
      modelIds: ['preset-lotus', 'preset-skull', 'preset-helix', 'preset-star']
    },
    {
      id: 'group-geometry',
      name: '前沿几何结构',
      description: '螺旋结、量子金字塔与星核',
      modelIds: ['preset-torus', 'preset-pyramid', 'preset-star', 'preset-helix']
    }
  ]);

  // Persist custom groups when changed
  const updateCustomGroups = useCallback((newGroups: ModelGroup[] | ((prev: ModelGroup[]) => ModelGroup[])) => {
    setCustomGroups((prev) => {
      const updated = typeof newGroups === 'function' ? newGroups(prev) : newGroups;
      saveGroupsToStorage(updated);
      return updated;
    });
  }, []);

  // Combined Groups (Custom Groups + "All Models" Dynamic Group)
  const allGroups = useMemo<ModelGroup[]>(() => {
    return [
      ...customGroups,
      {
        id: 'group-all',
        name: '全量模型组 (All)',
        description: '所有预设与自定义上传模型',
        modelIds: models.map((m) => m.id)
      }
    ];
  }, [customGroups, models]);

  // Create New Model Group
  const handleCreateGroup = (name: string, description?: string) => {
    const newGroup: ModelGroup = {
      id: `group-custom-${Date.now()}`,
      name,
      description: description || '自定义模型组',
      modelIds: []
    };
    updateCustomGroups((prev) => [...prev, newGroup]);
    setInteractionState((prev) => ({
      ...prev,
      activeGroupId: newGroup.id
    }));
  };

  // Add Model to a Group
  const handleAddModelToGroup = (modelId: string, groupId: string) => {
    updateCustomGroups((prev) =>
      prev.map((g) => {
        if (g.id === groupId && !g.modelIds.includes(modelId)) {
          return { ...g, modelIds: [...g.modelIds, modelId] };
        }
        return g;
      })
    );
  };

  // Remove Model from a Group
  const handleRemoveModelFromGroup = (modelId: string, groupId: string) => {
    updateCustomGroups((prev) =>
      prev.map((g) => {
        if (g.id === groupId) {
          return { ...g, modelIds: g.modelIds.filter((id) => id !== modelId) };
        }
        return g;
      })
    );
  };

  // Interaction State
  const [interactionState, setInteractionState] = useState<InteractionState>({
    currentMorphState: 'model', // starts directly as model
    transitionProgress: 0,
    scale: 1.0,
    targetScale: 1.0,
    rotationY: 0,
    targetRotationY: 0,
    isMiddleMouseDown: false,
    isDragging: false,
    activeModelId: 'preset-lotus',
    activeGroupId: 'group-mythology',
    autoCarousel: false,
    carouselInterval: 3, // 3s default model display/stay time
    carouselProgress: 0,
    fps: 60
  });

  // Current Active Model Group
  const activeGroup = useMemo(() => {
    return (
      allGroups.find((g) => g.id === interactionState.activeGroupId) ||
      allGroups[0]
    );
  }, [allGroups, interactionState.activeGroupId]);

  // Models inside active group
  const modelsInGroup = useMemo(() => {
    const groupModelIds = new Set(activeGroup.modelIds);
    const filtered = models.filter((m) => groupModelIds.has(m.id));
    return filtered.length > 0 ? filtered : models;
  }, [models, activeGroup]);

  // Get active geometry & transform for morph target
  const activeModel = useMemo(() => {
    return models.find((m) => m.id === activeModelId) || models[0];
  }, [models, activeModelId]);

  const activeGeometry = useMemo(() => {
    return activeModel?.geometry || null;
  }, [activeModel]);

  // Handle Morph Toggle ("识别鼠标点击，触发粒子形态切换逻辑")
  const handleMorphToggle = () => {
    setInteractionState((prev) => ({
      ...prev,
      currentMorphState: prev.currentMorphState === 'nebula' ? 'model' : 'nebula'
    }));
  };

  // Handle Model Selection
  const handleSelectModel = useCallback((modelId: string) => {
    setActiveModelId(modelId);
    setModels((prevModels) => {
      const target = prevModels.find((m) => m.id === modelId);
      if (target && target.particleParams) {
        setParticleParams(target.particleParams);
      }
      return prevModels;
    });
    setInteractionState((prev) => ({
      ...prev,
      activeModelId: modelId,
      currentMorphState: 'model', // Morph directly to newly selected OBJ model
      carouselProgress: 0 // reset carousel progress on manual pick
    }));
  }, []);

  // Handle Next Model in current group
  const handleNextModelInGroup = useCallback(() => {
    if (modelsInGroup.length === 0) return;
    const currentIndex = modelsInGroup.findIndex((m) => m.id === activeModelId);
    const nextIndex = (currentIndex + 1) % modelsInGroup.length;
    handleSelectModel(modelsInGroup[nextIndex].id);
  }, [modelsInGroup, activeModelId, handleSelectModel]);

  // Handle Prev Model in current group
  const handlePrevModelInGroup = useCallback(() => {
    if (modelsInGroup.length === 0) return;
    const currentIndex = modelsInGroup.findIndex((m) => m.id === activeModelId);
    const prevIndex = (currentIndex - 1 + modelsInGroup.length) % modelsInGroup.length;
    handleSelectModel(modelsInGroup[prevIndex].id);
  }, [modelsInGroup, activeModelId, handleSelectModel]);

  // Handle Model Alignment / Transform Update
  const handleUpdateModelTransform = (modelId: string, transform: ModelTransform) => {
    setModels((prev) =>
      prev.map((m) => {
        if (m.id === modelId) {
          const updated = { ...m, transform };
          if (m.source === 'user' || m.source === 'custom_preset') {
            saveModelToStorage(updated, m.source === 'custom_preset');
          }
          return updated;
        }
        return m;
      })
    );
  };

  // Auto Carousel Timer Loop (Total duration = 2.0s transition + carouselInterval stay time)
  useEffect(() => {
    if (!interactionState.autoCarousel) return;

    const intervalMs = 100;
    const transitionSec = 2.0; // 2 seconds for dispersal & reconstruction
    const totalCycleSec = transitionSec + interactionState.carouselInterval;
    const totalTicks = (totalCycleSec * 1000) / intervalMs;
    const stepProgress = 100 / totalTicks;

    const timer = setInterval(() => {
      setInteractionState((prev) => {
        if (!prev.autoCarousel) return prev;
        const newProgress = prev.carouselProgress + stepProgress;
        if (newProgress >= 100) {
          handleNextModelInGroup();
          return { ...prev, carouselProgress: 0 };
        }
        return { ...prev, carouselProgress: newProgress };
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [
    interactionState.autoCarousel,
    interactionState.carouselInterval,
    handleNextModelInGroup
  ]);

  // Handle Uploading Multi-OBJ Files with auto-save to IndexedDB memory
  const handleUploadModels = (newModels: ModelItem[], targetGroupId?: string) => {
    setModels((prev) => [...newModels, ...prev]);

    // Save to IndexedDB local storage memory
    newModels.forEach((m) => {
      saveModelToStorage(m, false);
    });

    if (targetGroupId && targetGroupId !== 'group-all') {
      newModels.forEach((m) => handleAddModelToGroup(m.id, targetGroupId));
    }
    if (newModels.length > 0) {
      handleSelectModel(newModels[0].id);
    }
  };

  // Handle Absorb / Save Model as Preset
  const handleSaveModelAsPreset = (modelId: string) => {
    setModels((prevModels) => {
      return prevModels.map((m) => {
        if (m.id === modelId) {
          const newModel: ModelItem = { ...m, source: 'custom_preset' };
          saveModelToStorage(newModel, true);
          return newModel;
        }
        return m;
      });
    });
  };

  // Handle Deleting User Uploaded Model
  const handleDeleteModel = (modelId: string) => {
    setModels((prev) => prev.filter((m) => m.id !== modelId));
    deleteModelFromStorage(modelId);
    if (activeModelId === modelId) {
      const remaining = models.filter((m) => m.id !== modelId);
      if (remaining.length > 0) {
        handleSelectModel(remaining[0].id);
      }
    }
  };

  // Reset view & scale
  const handleResetView = () => {
    setInteractionState((prev) => ({
      ...prev,
      scale: 1.0,
      targetScale: 1.0,
      rotationY: 0,
      targetRotationY: 0
    }));
  };

  return (
    <div className="relative w-full h-screen bg-[#000406] overflow-hidden select-none font-sans">
      {/* 1. Main 3D Particle Canvas */}
      <CyberCanvas
        particleParams={particleParams}
        interactionState={interactionState}
        setInteractionState={setInteractionState}
        activeGeometry={activeGeometry}
        activeModelTransform={activeModel?.transform}
        onCanvasClick={handleMorphToggle}
      />

      {/* 2. Top Header & Bottom Quick Controls HUD */}
      <CyberHUD
        interactionState={interactionState}
        particleParams={particleParams}
        setParticleParams={handleSetParticleParams}
        onMorphToggle={handleMorphToggle}
        onResetView={handleResetView}
        activeModelName={activeModel ? activeModel.name : '实体模型'}
      />

      {/* 3. Model Group Carousel & Particle Effects Switcher Floating Bar */}
      <ModelGroupCarousel
        modelGroups={allGroups}
        activeGroup={activeGroup}
        allModels={models}
        activeModelId={activeModelId}
        modelsInGroup={modelsInGroup}
        particleParams={particleParams}
        setParticleParams={handleSetParticleParams}
        interactionState={interactionState}
        setInteractionState={setInteractionState}
        onSelectModel={handleSelectModel}
        onNextModel={handleNextModelInGroup}
        onPrevModel={handlePrevModelInGroup}
        onAddModelToGroup={handleAddModelToGroup}
        onRemoveModelFromGroup={handleRemoveModelFromGroup}
        onCreateGroup={handleCreateGroup}
        onUpdateModelTransform={handleUpdateModelTransform}
      />

      {/* 4. Multi-OBJ Upload & Customization Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        models={models}
        modelGroups={allGroups}
        activeGroupId={interactionState.activeGroupId}
        activeModelId={activeModelId}
        onSelectModel={handleSelectModel}
        onUploadModels={handleUploadModels}
        onDeleteModel={handleDeleteModel}
        onSaveModelAsPreset={handleSaveModelAsPreset}
        onUpdateModelTransform={handleUpdateModelTransform}
        onCreateGroup={handleCreateGroup}
        onAddModelToGroup={handleAddModelToGroup}
        onRemoveModelFromGroup={handleRemoveModelFromGroup}
        particleParams={particleParams}
        setParticleParams={handleSetParticleParams}
        interactionState={interactionState}
        setInteractionState={setInteractionState}
      />
    </div>
  );
}
