export function compareStrings(left: string, right: string): number {
  return left.localeCompare(right);
}

export function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort(compareStrings);
}
