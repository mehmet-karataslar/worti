import { Platform } from 'react-native';

export interface ISpeechEngine {
  hasGermanDeviceVoice(): Promise<boolean>;
  speakGerman(text: string, rate?: number): Promise<boolean>;
  stopSpeech(): void;
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const impl: ISpeechEngine =
  Platform.OS === 'web'
    ? require('./speechEngine.web')
    : require('./speechEngine.native');

export const hasGermanDeviceVoice = impl.hasGermanDeviceVoice;
export const speakGerman = impl.speakGerman;
export const stopSpeech = impl.stopSpeech;
