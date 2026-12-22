export type AppStage = 'intro' | 'entering' | 'galaxy';

export type CameraPresetId = 'default' | 'top' | 'closeup';

export type IllustrationKey =
  | 'embrace'
  | 'moonlight'
  | 'eternity'
  | 'umbrella'
  | 'lanterns'
  | 'promise';

export interface MemoryCardData {
  id: string;
  title: string;
  message: string;
  englishQuote?: string;
  illustration: IllustrationKey;
  customImageUrl?: string;
}

export interface GalaxyGiftConfig {
  introTitle: string;
  introSubtitle: string;
  enterButtonText: string;
  partnerName: string;
  orbitPhrases: string[];
  memories: MemoryCardData[];
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}
