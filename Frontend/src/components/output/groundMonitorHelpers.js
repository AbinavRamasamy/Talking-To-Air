export function getAQIColor(val, minVal, maxVal) {
  if (val == null || isNaN(val)) return '#94a3b8'
  const range = maxVal - minVal
  const ratio = range > 0 ? Math.max(0, Math.min(1, (val - minVal) / range)) : 0.5
  if (ratio < 0.25) return '#10b981'
  if (ratio < 0.5) return '#f59e0b'
  if (ratio < 0.75) return '#f97316'
  return '#ef4444'
}

export function normalizeParam(r) {
  if (!r) return { key: 'OTHER', label: 'Other', defaultUnit: '' }
  const rawParam = String(r.parameter || r.parameter_name || r.pollutant || r.param_name || '').trim()
  const rawCode = String(r.parameter_code || r.param_code || '').trim()
  const p = rawParam.toUpperCase()

  if (rawCode === '44201' || p === 'O3' || p === 'OZONE') {
    return { key: 'O3', label: 'Ozone (O₃)', defaultUnit: r.units || 'PPB' }
  }
  if (rawCode === '88101' || rawCode === '88502' || p === 'PM25' || p === 'PM2.5' || p.includes('PM2.5')) {
    return { key: 'PM25', label: 'PM₂.₅', defaultUnit: r.units || 'UG/M3' }
  }
  if (rawCode === '81102' || p === 'PM10' || p.includes('PM10')) {
    return { key: 'PM10', label: 'PM₁₀', defaultUnit: r.units || 'UG/M3' }
  }
  if (rawCode === '42602' || p === 'NO2' || p.includes('NITROGEN DIOXIDE')) {
    return { key: 'NO2', label: 'NO₂', defaultUnit: r.units || 'PPB' }
  }
  if (rawCode === '42401' || p === 'SO2' || p.includes('SULFUR DIOXIDE')) {
    return { key: 'SO2', label: 'SO₂', defaultUnit: r.units || 'PPB' }
  }
  if (rawCode === '42101' || p === 'CO' || p.includes('CARBON MONOXIDE')) {
    return { key: 'CO', label: 'CO', defaultUnit: r.units || 'PPM' }
  }

  const key = rawParam || rawCode || 'Other'
  return { key, label: key, defaultUnit: r.units || '' }
}
