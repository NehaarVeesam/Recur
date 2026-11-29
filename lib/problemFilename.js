export function isProblemFilename(value) {
  return typeof value === 'string' && value.endsWith('.txt') && !/[<>:"/\\|?*\x00-\x1f]/.test(value);
}
