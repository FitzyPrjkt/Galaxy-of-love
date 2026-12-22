import type { CameraPreset, GalaxyGiftConfig } from '../types';

export const STORAGE_KEY = 'galaksi_cinta_config_v3';

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'default',
    label: 'Main',
    position: [0, 7.6, 20.5],
    target: [0, 1.5, 0],
  },
  {
    id: 'top',
    label: 'Top',
    position: [0, 22.5, 9.5],
    target: [0, 0.2, 0],
  },
  {
    id: 'closeup',
    label: 'Close',
    position: [3.2, 5.2, 12.2],
    target: [0, 3.2, 0],
  },
];

export const DEFAULT_GALAXY_CONFIG: GalaxyGiftConfig = {
  introTitle: 'A Galaxy of Love for You',
  introSubtitle: 'For you, beyond every word and star',
  enterButtonText: 'Enter Our Galaxy',
  partnerName: 'My Love',
  orbitPhrases: [
    'I Love You',
    'Forever Yours',
    'You Are My World',
    'Always With You',
    'My Whole Universe',
    'Beyond Words',
    'My Heart Is Yours',
    'Forever & Always',
    'Light of My Life',
    'Like the Moon',
    'You Are My Sun',
    'Endless Love',
    'My Soul Chose You',
    'Made of Stardust',
    'Never Fading',
    'More Than That',
  ],
  memories: [
    {
      id: 'mem-1',
      title: 'Beyond Every Word',
      message:
        'The world will never have enough words to help me describe my love for you.',
      illustration: 'embrace',
    },
    {
      id: 'mem-2',
      title: 'Written in Stardust',
      message:
        'The stars would be so proud to know their atoms created someone like you.',
      illustration: 'lanterns',
    },
    {
      id: 'mem-3',
      title: 'Like I Love the Moon',
      message:
        'I love you, like I love the moon; in all phases and absence.',
      illustration: 'moonlight',
    },
    {
      id: 'mem-4',
      title: 'My Soul Fell in Love',
      message:
        'My eyes adore you, but it’s my soul that fell in love with you.',
      illustration: 'umbrella',
    },
    {
      id: 'mem-5',
      title: 'The Sun & The Moon',
      message:
        'You are the sun, and I am the moon; what light you see in me is merely yours reflected across the length of night.',
      illustration: 'eternity',
    },
    {
      id: 'mem-6',
      title: 'Always More Than That',
      message:
        'No matter how much I say I love you, I always love you more than that.',
      illustration: 'promise',
    },
  ],
};
