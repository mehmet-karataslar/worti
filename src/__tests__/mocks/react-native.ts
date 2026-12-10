export const Platform = {
  OS: 'web',
  select: <T,>(specifics: { web?: T; default?: T }): T | undefined =>
    specifics.web ?? specifics.default,
};
