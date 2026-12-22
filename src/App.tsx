import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppStage, CameraPresetId, GalaxyGiftConfig } from './types';
import { DEFAULT_GALAXY_CONFIG, STORAGE_KEY } from './data/defaultContent';
import { sanitizeGalaxyConfig } from './utils/galaxyMath';
import { isStudioRoute } from './utils/povLinks';
import { romanticAudio } from './utils/audio';
import {
  createGalaxyScene,
  type GalaxySceneController,
} from './three/createGalaxyScene';
import { MemoryModal } from './components/MemoryModal';
import { ControlDock } from './components/ControlDock';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import { HeartQrModal } from './components/HeartQrModal';
import { RomanticQuestionScreen } from './components/RomanticQuestionScreen';
import { GalaxyLoadingScreen } from './components/GalaxyLoadingScreen';
import { CreatorStudioPanel } from './components/CreatorStudioPanel';

type OpeningStep = 'loading' | 'question' | 'studio' | 'done';

function loadInitialConfig(): GalaxyGiftConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_GALAXY_CONFIG;
    return sanitizeGalaxyConfig(JSON.parse(raw));
  } catch {
    return DEFAULT_GALAXY_CONFIG;
  }
}

function getQueryFlag(name: string): boolean {
  try {
    return new URLSearchParams(window.location.search).get(name) === '1';
  } catch {
    return false;
  }
}

const SPEED_STEPS = [0.6, 1, 1.8];

export default function App() {
  const [isStudioMode] = useState(() =>
    typeof window !== 'undefined' ? isStudioRoute(window.location) : false
  );
  const [config, setConfig] = useState<GalaxyGiftConfig>(() => loadInitialConfig());
  const [stage, setStage] = useState<AppStage>(() =>
    getQueryFlag('autostart') ? 'galaxy' : 'intro'
  );
  const [openingStep, setOpeningStep] = useState<OpeningStep>(() => {
    if (getQueryFlag('autostart')) return 'done';
    if (typeof window !== 'undefined' && isStudioRoute(window.location)) {
      return 'studio';
    }
    // Partner POV via Heart QR: Loading -> Question -> direct 3D Galaxy
    return 'loading';
  });
  const [homepageReady, setHomepageReady] = useState(false);
  const [activeMemoryId, setActiveMemoryId] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('default');
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<GalaxySceneController | null>(null);
  const initialConfigRef = useRef(config);
  const initialStageRef = useRef(stage);

  const orbitSpeed = SPEED_STEPS[speedIndex];

  // Keep body data attributes synced for accessibility and automated verification
  useEffect(() => {
    document.body.dataset.state = stage;
    document.body.dataset.opening = openingStep;
  }, [openingStep, stage]);

  // Mount Three.js WebGL scene once outside sibling React HUD overlays
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const controller = createGalaxyScene(
      mount,
      initialConfigRef.current,
      initialStageRef.current,
      {
        onSelectMemory: (memoryId) => {
          setActiveMemoryId(memoryId);
        },
        onEnterComplete: () => {
          setStage('galaxy');
        },
        onWebGLContextLost: () => {
          setContextLost(true);
        },
        onWebGLContextRestored: () => {
          setContextLost(false);
        },
      }
    );

    sceneRef.current = controller;

    // Mark scene ready once the underlying 3D canvas has mounted and painted its first frame
    const readyRaf = window.requestAnimationFrame(() => {
      setHomepageReady(true);
    });

    return () => {
      window.cancelAnimationFrame(readyRaf);
      controller.dispose();
      sceneRef.current = null;
      romanticAudio.dispose();
    };
  }, []);

  // Sync stage, orbit, speed, camera preset, and focus into the persistent scene
  useEffect(() => {
    sceneRef.current?.setStage(stage);
  }, [stage]);

  useEffect(() => {
    sceneRef.current?.setAutoOrbit(autoOrbit);
  }, [autoOrbit]);

  useEffect(() => {
    sceneRef.current?.setOrbitSpeed(orbitSpeed);
  }, [orbitSpeed]);

  useEffect(() => {
    sceneRef.current?.focusMemory(activeMemoryId);
  }, [activeMemoryId]);

  const activeMemoryIndex = useMemo(() => {
    if (!activeMemoryId) return -1;
    return config.memories.findIndex((m) => m.id === activeMemoryId);
  }, [activeMemoryId, config.memories]);

  const activeMemory =
    activeMemoryIndex >= 0 ? config.memories[activeMemoryIndex] : null;

  // Triggered when partner clicks YES -> smooth warp directly into the 3D Galaxy of Love
  const handleAcceptQuestion = useCallback(() => {
    setOpeningStep('done');
    setStage('entering');
    const started = romanticAudio.start();
    if (started) setAudioPlaying(true);
  }, []);

  const handlePreviewHerView = useCallback(() => {
    setStage('intro');
    setActiveMemoryId(null);
    setOpeningStep('loading');
  }, []);

  const handleEnterGalaxyFromStudio = useCallback(() => {
    setOpeningStep('done');
    setStage('entering');
  }, []);

  const handleChangeCameraPreset = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset);
    sceneRef.current?.setCameraPreset(preset);
  }, []);

  const handleToggleAudio = useCallback(() => {
    const next = romanticAudio.toggle();
    setAudioPlaying(next);
  }, []);

  const handleCycleSpeed = useCallback(() => {
    setSpeedIndex((prev) => (prev + 1) % SPEED_STEPS.length);
  }, []);

  const handleSaveConfig = useCallback((nextConfig: GalaxyGiftConfig) => {
    setConfig(nextConfig);
    sceneRef.current?.updateConfig(nextConfig);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextConfig));
    } catch {
      // Ignore quota exceeded errors gracefully
    }
  }, []);

  const handleResetConfig = useCallback(() => {
    setConfig(DEFAULT_GALAXY_CONFIG);
    sceneRef.current?.updateConfig(DEFAULT_GALAXY_CONFIG);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setCustomizeOpen(false);
  }, []);

  const handlePrevMemory = useCallback(() => {
    if (config.memories.length === 0) return;
    const prevIdx =
      (activeMemoryIndex - 1 + config.memories.length) % config.memories.length;
    setActiveMemoryId(config.memories[prevIdx].id);
  }, [activeMemoryIndex, config.memories]);

  const handleNextMemory = useCallback(() => {
    if (config.memories.length === 0) return;
    const nextIdx = (activeMemoryIndex + 1) % config.memories.length;
    setActiveMemoryId(config.memories[nextIdx].id);
  }, [activeMemoryIndex, config.memories]);

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isEditing) return;

      if (e.key === 'Escape') {
        if (qrOpen) setQrOpen(false);
        else if (customizeOpen) setCustomizeOpen(false);
        else if (activeMemoryId) setActiveMemoryId(null);
      } else if (e.key.toLowerCase() === 'h' && stage === 'galaxy') {
        setDockCollapsed((prev) => !prev);
      } else if (activeMemoryId && e.key === 'ArrowLeft') {
        handlePrevMemory();
      } else if (activeMemoryId && e.key === 'ArrowRight') {
        handleNextMemory();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMemoryId, customizeOpen, handleNextMemory, handlePrevMemory, qrOpen, stage]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#050208]">
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        data-testid="galaxy-canvas"
        aria-label="Interactive 3D love galaxy"
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050208]/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-[#ffb6d2]/25 bg-[#160a16] p-6">
            <h2 className="font-display text-xl font-semibold text-[#ffe3ee]">
              Reloading 3D view
            </h2>
            <p className="mt-2 text-sm text-[#e8bfd0]">
              The graphics context was briefly interrupted. Please refresh if it does not return shortly.
            </p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Title Badge in Galaxy Mode */}
      {stage === 'galaxy' && !dockCollapsed && (
        <header className="pointer-events-none fixed top-5 left-5 sm:top-6 sm:left-7 z-10">
          <p className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#ffe3ee]">
            {config.introTitle}
          </p>
          <p className="text-xs text-[#f2bdd4]/75 mt-0.5">
            Drag to orbit · Click a memory card
          </p>
        </header>
      )}

      {/* Partner Opening Flow: 1. Galaxy Loading -> 2. Romantic Question -> 3. Direct 3D Galaxy */}
      {openingStep === 'loading' && (
        <GalaxyLoadingScreen
          homepageReady={homepageReady}
          onComplete={() => setOpeningStep('question')}
        />
      )}
      {openingStep === 'question' && (
        <RomanticQuestionScreen onAccept={handleAcceptQuestion} />
      )}

      {/* Separate Creator Studio (strictly via ?studio=1, never visible to partner via QR) */}
      {openingStep === 'studio' && (
        <CreatorStudioPanel
          config={config}
          onOpenQr={() => setQrOpen(true)}
          onOpenCustomize={() => setCustomizeOpen(true)}
          onPreviewFlow={handlePreviewHerView}
          onEnterGalaxy={handleEnterGalaxyFromStudio}
        />
      )}

      {/* Collapsible Bottom Control Dock (creator QR/Customize controls shown strictly in ?studio=1) */}
      {stage === 'galaxy' && (
        <ControlDock
          memories={config.memories}
          activeMemoryId={activeMemoryId}
          cameraPreset={cameraPreset}
          autoOrbit={autoOrbit}
          orbitSpeed={orbitSpeed}
          audioPlaying={audioPlaying}
          collapsed={dockCollapsed}
          showCreatorControls={isStudioMode}
          onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
          onSelectMemory={(id) => setActiveMemoryId(id)}
          onChangeCameraPreset={handleChangeCameraPreset}
          onToggleAutoOrbit={() => setAutoOrbit((prev) => !prev)}
          onCycleSpeed={handleCycleSpeed}
          onToggleAudio={handleToggleAudio}
          onOpenQr={() => setQrOpen(true)}
          onOpenCustomize={() => setCustomizeOpen(true)}
        />
      )}

      {/* Memory Modal */}
      {activeMemory && (
        <MemoryModal
          memory={activeMemory}
          index={activeMemoryIndex}
          total={config.memories.length}
          onClose={() => setActiveMemoryId(null)}
          onPrev={handlePrevMemory}
          onNext={handleNextMemory}
        />
      )}

      {/* Heart QR Share Modal (Creator Studio only) */}
      {isStudioMode && qrOpen && (
        <HeartQrModal
          title={config.introTitle}
          onClose={() => setQrOpen(false)}
        />
      )}

      {/* Customize Drawer (Creator Studio only) */}
      {isStudioMode && customizeOpen && (
        <CustomizeDrawer
          config={config}
          onSave={handleSaveConfig}
          onReset={handleResetConfig}
          onClose={() => setCustomizeOpen(false)}
        />
      )}
    </main>
  );
}
