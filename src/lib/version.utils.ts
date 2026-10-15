// Tiện ích so sánh và kiểm tra phiên bản ứng dụng di động theo chuẩn Semantic Versioning
export function compareVersions(versionA: string, versionB: string): number {
  const cleanA = (versionA || '0.0.0').replace(/^[^\d]+/, '')
  const cleanB = (versionB || '0.0.0').replace(/^[^\d]+/, '')

  const partsA = cleanA.split('.').map((part) => parseInt(part, 10) || 0)
  const partsB = cleanB.split('.').map((part) => parseInt(part, 10) || 0)

  const maxLength = Math.max(partsA.length, partsB.length)

  for (let i = 0; i < maxLength; i++) {
    const numA = partsA[i] ?? 0
    const numB = partsB[i] ?? 0

    if (numA > numB) return 1
    if (numA < numB) return -1
  }

  return 0
}

export function isUpdateAvailable(currentVersion: string, latestVersion: string): boolean {
  return compareVersions(currentVersion, latestVersion) < 0
}

export function isMandatoryUpdate(currentVersion: string, minVersion: string, forceUpdateFlag: boolean): boolean {
  if (forceUpdateFlag) return true
  return compareVersions(currentVersion, minVersion) < 0
}
