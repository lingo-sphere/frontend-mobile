/** Listening practice uses untimed count-up elapsed tracking (no countdown expiration lock). */
export function listeningTimeState(
  _group: { untimed?: boolean; timeSeconds?: number } | undefined,
  _spent: number,
  _totalSeconds: number,
) {
  return { remaining: 0, expired: false }
}
