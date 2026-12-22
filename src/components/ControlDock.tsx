import {
  ChevronDown,
  ChevronUp,
  Heart,
  Pause,
  Play,
  QrCode,
  Settings2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CameraPresetId, MemoryCardData } from '../types';
import { CAMERA_PRESETS } from '../data/defaultContent';

interface ControlDockProps {
  memories: MemoryCardData[];
  activeMemoryId: string | null;
  cameraPreset: CameraPresetId;
  autoOrbit: boolean;
  orbitSpeed: number;
  audioPlaying: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectMemory: (memoryId: string) => void;
  onChangeCameraPreset: (preset: CameraPresetId) => void;
  onToggleAutoOrbit: () => void;
  onCycleSpeed: () => void;
  onToggleAudio: () => void;
  onOpenQr: () => void;
  onOpenCustomize: () => void;
  showCreatorControls?: boolean;
}

export function ControlDock({
  memories,
  activeMemoryId,
  cameraPreset,
  autoOrbit,
  orbitSpeed,
  audioPlaying,
  collapsed,
  onToggleCollapse,
  onSelectMemory,
  onChangeCameraPreset,
  onToggleAutoOrbit,
  onCycleSpeed,
  onToggleAudio,
  onOpenQr,
  onOpenCustomize,
  showCreatorControls = false,
}: ControlDockProps) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(920px,94vw)] pointer-events-none">
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Show galaxy controls' : 'Hide galaxy controls'}
        className="pointer-events-auto mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d2]/20 bg-[#140914]/90 px-4 py-1.5 text-xs font-medium text-[#fbd4e4] hover:text-white hover:border-[#ffb6d2]/40 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb3d1] whitespace-nowrap cursor-pointer"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Hide</span>
          </>
        )}
      </button>

      {!collapsed && (
        <div
          className="pointer-events-auto w-full rounded-2xl border border-[#ffb6d2]/20 bg-[#120813]/92 px-3 py-2.5 sm:px-4 sm:py-3"
          style={{
            boxShadow: '0 16px 46px rgba(0, 0, 0, 0.62)',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            {/* Memory Quick Buttons */}
            <div className="flex items-center justify-center sm:justify-start gap-1.5 overflow-x-auto">
              {memories.map((mem, idx) => {
                const isActive = mem.id === activeMemoryId;
                return (
                  <button
                    key={mem.id}
                    type="button"
                    onClick={() => onSelectMemory(mem.id)}
                    aria-label={`Open memory ${idx + 1}: ${mem.title}`}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ffb3d1] ${
                      isActive
                        ? 'bg-[#ff4e92] text-white'
                        : 'bg-white/6 text-[#f8d7e5] hover:bg-white/12 hover:text-white'
                    }`}
                  >
                    <Heart
                      className={`w-3 h-3 shrink-0 ${isActive ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">{idx + 1}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:block h-5 w-px bg-white/12 shrink-0" aria-hidden="true" />

            {/* Camera & Playback Controls */}
            <div className="flex items-center justify-center sm:justify-end gap-1.5 flex-wrap">
              <div className="flex items-center gap-0.5 rounded-lg bg-white/5 p-0.5 shrink-0">
                {CAMERA_PRESETS.map((preset) => {
                  const selected = cameraPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeCameraPreset(preset.id)}
                      className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ffb3d1] ${
                        selected
                          ? 'bg-[#ff5f9e] text-white'
                          : 'text-[#e8bfd0] hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onToggleAutoOrbit}
                aria-label={autoOrbit ? 'Pause orbit' : 'Play orbit'}
                title={autoOrbit ? 'Pause Orbit' : 'Play Orbit'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/6 text-[#ffe3ee] hover:bg-white/14 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ffb3d1]"
              >
                {autoOrbit ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onCycleSpeed}
                aria-label={`Change orbit speed, currently ${orbitSpeed}x`}
                className="inline-flex h-8 items-center justify-center rounded-lg bg-white/6 px-2 text-xs font-medium text-[#ffe3ee] hover:bg-white/14 transition-colors tabular-nums whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ffb3d1]"
              >
                {orbitSpeed}×
              </button>

              <button
                type="button"
                onClick={onToggleAudio}
                aria-label={audioPlaying ? 'Mute background music' : 'Play background music'}
                title={audioPlaying ? 'Mute Music' : 'Play Music'}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ffb3d1] ${
                  audioPlaying
                    ? 'bg-[#ff4e92]/30 text-[#ffd2e4] border border-[#ff70a8]/40'
                    : 'bg-white/6 text-[#ffe3ee] hover:bg-white/14'
                }`}
              >
                {audioPlaying ? (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>

              {showCreatorControls && (
                <>
                  <button
                    type="button"
                    onClick={onOpenQr}
                    aria-label="Open Heart QR code"
                    title="Heart QR"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#ffb6d2]/25 bg-white/6 text-[#ffe3ee] hover:bg-white/14 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ffb3d1]"
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={onOpenCustomize}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#ffb6d2]/25 bg-white/6 px-2.5 sm:px-3 text-xs font-medium text-[#ffe3ee] hover:bg-white/14 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ffb3d1]"
                  >
                    <Settings2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Customize</span>
                    <span className="sm:hidden">Edit</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
