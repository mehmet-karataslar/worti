export const Platform = {
  OS: 'web',
  select: <T,>(specifics: { web?: T; default?: T }): T | undefined =>
    specifics.web ?? specifics.default,
};

export const DeviceEventEmitter = {
  addListener: () => ({ remove: () => {} }),
  emit: () => {},
};

export const NativeModules: Record<string, unknown> = {};

export const AppState = {
  currentState: 'active',
  addEventListener: () => ({ remove: () => {} }),
};
