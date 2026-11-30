/** Pakistan CNIC: XXXXX-XXXXXXX-X (13 digits). Mobile: 03XX-XXXXXXX (11 digits). */

export function digitsOnly(value: string) {
  return (value || '').replace(/\D/g, '')
}

/** Live mask while typing — keeps partial values usable in drafts. */
export function formatCnicInput(value: string) {
  const d = digitsOnly(value).slice(0, 13)
  if (d.length <= 5) return d
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`
}

export function isPlaceholderCnic(value?: string | null) {
  if (!value) return true
  if (value.toUpperCase().startsWith('TMP')) return true
  const d = digitsOnly(value)
  return !d || /^0+$/.test(d)
}

export function formatCnicDisplay(value?: string | null) {
  if (isPlaceholderCnic(value)) return '—'
  const formatted = formatCnicInput(value || '')
  return formatted || '—'
}

export function isValidCnic(value?: string | null) {
  if (!value || isPlaceholderCnic(value)) return false
  return /^\d{5}-\d{7}-\d$/.test(formatCnicInput(value))
}

/**
 * Accepts 03XXXXXXXXX, 03XX-XXXXXXX, +92 3XX XXXXXXX, 923XXXXXXXXX.
 * Canonical store/display: 03XX-XXXXXXX.
 */
export function formatPkMobileInput(value: string) {
  let d = digitsOnly(value)
  if (d.startsWith('92') && d.length >= 12) {
    d = `0${d.slice(2)}`
  }
  if (d.startsWith('3') && d.length <= 10) {
    d = `0${d}`
  }
  d = d.slice(0, 11)
  if (d.length <= 4) return d
  return `${d.slice(0, 4)}-${d.slice(4)}`
}

export function formatPkMobileDisplay(value?: string | null) {
  if (!value || !digitsOnly(value)) return '—'
  const formatted = formatPkMobileInput(value)
  return formatted || '—'
}

export function isValidPkMobile(value?: string | null) {
  if (!value || !digitsOnly(value)) return false
  return /^03\d{2}-\d{7}$/.test(formatPkMobileInput(value))
}

/** International display helper (same underlying number). */
export function formatPkMobileIntl(value?: string | null) {
  if (!isValidPkMobile(value)) return formatPkMobileDisplay(value)
  const d = digitsOnly(formatPkMobileInput(value || ''))
  return `+92 ${d.slice(1, 4)} ${d.slice(4)}`
}
