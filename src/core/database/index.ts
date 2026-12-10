import { Platform } from 'react-native';
import type { IWortiDatabase } from './types';

// Platform-specific modules (.native.ts / .web.ts) are resolved by Metro automatically;
// this barrel provides a clean TypeScript export.
export type { IWortiDatabase } from './types';
export { DEFAULT_SETTINGS } from './types';

// eslint-disable-next-line @typescript-eslint/no-require-imports
export const database: IWortiDatabase =
  Platform.OS === 'web'
    ? require('./database.web').database
    : require('./database.native').database;
