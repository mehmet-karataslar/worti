import { Platform } from 'react-native';
import type { IAudioManager } from './types';

export type { IAudioManager, PlayStep } from './types';
export { hasGermanDeviceVoice } from './speechEngine';

// eslint-disable-next-line @typescript-eslint/no-require-imports
export const audioManager: IAudioManager =
  Platform.OS === 'web'
    ? require('./audioManager.web').audioManager
    : require('./audioManager.native').audioManager;
