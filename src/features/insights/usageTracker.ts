import { AppState, type AppStateStatus } from 'react-native';
import { database } from '../../core/database';
import { UsageMeter } from './usageMeter';

const FLUSH_EVERY_MS = 30 * 1000;

let started = false;

/**
 * Records how long the app is open each day, for the parents' report.
 * Stored on the device only; nothing is limited or sent anywhere.
 */
export function startUsageTracking(): void {
  if (started) return;
  started = true;

  const meter = new UsageMeter();
  const save = (keepRunning: boolean) => {
    for (const slice of meter.collect(keepRunning)) {
      void database.addUsage(slice.day, slice.ms).catch(() => {
        // A missed reading only makes the report slightly low.
      });
    }
  };

  if (AppState.currentState !== 'background' && AppState.currentState !== 'inactive') {
    meter.resume();
  }
  AppState.addEventListener('change', (state: AppStateStatus) => {
    if (state === 'active') {
      meter.resume();
    } else {
      save(false);
    }
  });
  setInterval(() => save(true), FLUSH_EVERY_MS);
}
