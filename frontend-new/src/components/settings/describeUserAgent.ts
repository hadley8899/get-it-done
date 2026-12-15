/**
 * Turns a user agent into something readable like "Firefox on macOS". Deliberately simple:
 * it only needs to tell a person's own devices apart.
 */
export function describeUserAgent(userAgent: string): { label: string; isMobile: boolean } {
  if (!userAgent || userAgent === 'Unknown device' || userAgent === 'LaraPassport') {
    return { label: 'Unknown device', isMobile: false }
  }

  const browser =
    /Edg\//.test(userAgent) ? 'Edge'
    : /OPR\/|Opera/.test(userAgent) ? 'Opera'
    : /Firefox\/|FxiOS/.test(userAgent) ? 'Firefox'
    : /Chrome\/|CriOS/.test(userAgent) ? 'Chrome'
    : /Safari\//.test(userAgent) ? 'Safari'
    : null

  const os =
    /iPhone/.test(userAgent) ? 'iPhone'
    : /iPad/.test(userAgent) ? 'iPad'
    : /Android/.test(userAgent) ? 'Android'
    : /CrOS/.test(userAgent) ? 'ChromeOS'
    : /Mac OS X|Macintosh/.test(userAgent) ? 'macOS'
    : /Windows/.test(userAgent) ? 'Windows'
    : /Linux/.test(userAgent) ? 'Linux'
    : null

  const label = browser && os ? `${browser} on ${os}` : browser ?? os ?? userAgent.slice(0, 60)

  return { label, isMobile: /iPhone|Android|Mobile/.test(userAgent) }
}
