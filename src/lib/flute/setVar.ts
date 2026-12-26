/** Sets a CSS variable only when it changes, so idle frames do not restyle the section. */
export function setVar(element: HTMLElement | null, name: string, value: number): void {
  const next = value.toFixed(3);
  if (element && element.style.getPropertyValue(name) !== next) element.style.setProperty(name, next);
}
