export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

export function formatPorcentaje(valor: number): string {
  return `${Math.round(valor)}%`;
}
