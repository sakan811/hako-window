const closedStalls = new Set<string>()

/** Canonical stall key from world coordinates, matching sim stall keys. */
export function stallKey(x: number, z: number): string {
  return `${Math.round(x)},${Math.round(z)}`
}

/** Sets whether a stall's front counter shutter is closed. */
export function setStallClosed(key: string, closed: boolean): void {
  if (closed) closedStalls.add(key)
  else closedStalls.delete(key)
}

/** Returns true when a stall's front counter shutter should be closed. */
export function getStallClosed(key: string): boolean {
  return closedStalls.has(key)
}

/** Resets all stalls to open. */
export function clearStallsClosed(): void {
  closedStalls.clear()
}
