/** `−3°`, with a real minus sign. */
export function degrees(temperature: number): string {
  return `${String(Math.round(temperature)).replace('-', '−')}°`
}
