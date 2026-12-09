/**
 * Formatea montos con punto de miles (ej: 1500 -> "$1.500", 1500.5 -> "$1.500,50")
 */
export function formatPrecio(valor) {
  const num = Number(valor)
  if (Number.isNaN(num)) return '$0'

  const tieneDecimales = Math.abs(num % 1) > 0.001
  return (
    '$' +
    num.toLocaleString('es-AR', {
      minimumFractionDigits: tieneDecimales ? 2 : 0,
      maximumFractionDigits: 2,
    })
  )
}

/**
 * Formatea una fecha a dd/mm/aaaa evitando el desfase de un día por zona horaria UTC-3
 */
export function formatFecha(valor) {
  if (!valor) return '—'

  if (typeof valor === 'string') {
    const soloFecha = valor.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T00:00:00(?:\.000)?Z?$)/)
    if (soloFecha) {
      const [, anio, mes, dia] = soloFecha
      return `${dia}/${mes}/${anio}`
    }
  }

  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return String(valor)

  return fecha.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

/**
 * Formatea fecha y hora local (si la fecha viene solo con día sin hora, muestra dd/mm/aaaa)
 */
export function formatFechaHora(valor) {
  if (!valor) return '—'

  if (typeof valor === 'string') {
    const soloFecha = valor.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T00:00:00(?:\.000)?Z?$)/)
    if (soloFecha) {
      const [, anio, mes, dia] = soloFecha
      return `${dia}/${mes}/${anio}`
    }
  }

  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return String(valor)

  return fecha.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Devuelve la fecha local de hoy en formato YYYY-MM-DD para <input type="date" />
 */
export function getFechaHoyInput() {
  const hoy = new Date()
  const y = hoy.getFullYear()
  const m = String(hoy.getMonth() + 1).padStart(2, '0')
  const d = String(hoy.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
