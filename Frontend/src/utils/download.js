export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function filenameFromDisposition(disposition, fallback) {
  const match = /filename="?([^";]+)"?/i.exec(disposition || '')
  return match?.[1]?.trim() || fallback
}

export function sanitizeFilename(value, fallback = 'chart', { keepUnderscore = false } = {}) {
  const pattern = keepUnderscore ? /[^a-z0-9_-]+/g : /[^a-z0-9]+/g
  return String(value || fallback)
    .toLowerCase()
    .replace(pattern, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || fallback
}
