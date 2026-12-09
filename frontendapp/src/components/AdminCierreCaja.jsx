import { useEffect, useState } from 'react'
import { api } from '../api/client.js'
import { formatFecha, formatPrecio, getFechaHoyInput } from '../utils/format.js'

export default function AdminCierreCaja() {
  const [fecha, setFecha] = useState(getFechaHoyInput())
  const [reporte, setReporte] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const cargarReporte = async (fechaConsulta) => {
    setCargando(true)
    setError('')
    try {
      const data = await api.getCierreCaja(fechaConsulta)
      setReporte(data)
    } catch (err) {
      setError(err.message || 'No se pudo generar el cierre de caja')
      setReporte(null)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarReporte(fecha)
  }, [fecha])

  const desgloseEntries = reporte?.desglosePorMedioDePago
    ? Object.entries(reporte.desglosePorMedioDePago)
    : []

  return (
    <div style={{ background: '#1f2937', padding: '1.5rem', borderRadius: '8px', color: '#fff' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.2rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 'bold', margin: 0, color: '#22c55e' }}>
            💰 Reporte de Cierre de Caja
          </h2>
          <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.85rem', color: '#9ca3af' }}>
            Contabiliza únicamente los pedidos en estado <strong>ENTREGADO</strong> del día seleccionado.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <label htmlFor="fecha-caja" style={{ fontWeight: '600', fontSize: '0.9rem' }}>
            Fecha:
          </label>
          <input
            id="fecha-caja"
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            style={{
              padding: '0.45rem 0.6rem',
              borderRadius: '6px',
              background: '#111827',
              color: '#fff',
              border: '1px solid #4b5563',
            }}
          />
          <button
            type="button"
            onClick={() => setFecha(getFechaHoyInput())}
            style={{
              background: '#374151',
              color: '#fff',
              border: '1px solid #4b5563',
              padding: '0.45rem 0.8rem',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => cargarReporte(fecha)}
            style={{
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              padding: '0.45rem 0.9rem',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '0.85rem',
            }}
          >
            🔄 Actualizar
          </button>
        </div>
      </div>

      {error && (
        <p style={{ background: '#7f1d1d', color: '#fca5a5', padding: '0.8rem', borderRadius: '6px' }}>
          {error}
        </p>
      )}

      {cargando ? (
        <p style={{ color: '#9ca3af', padding: '1rem 0' }}>Generando reporte...</p>
      ) : (
        reporte && (
          <>
            {/* Tarjetas resumen */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1rem',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ background: '#111827', padding: '1rem', borderRadius: '8px', border: '1px solid #374151' }}>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#9ca3af' }}>Fecha consultada</p>
                <p style={{ margin: '0.4rem 0 0 0', fontSize: '1.35rem', fontWeight: 'bold', color: '#38bdf8' }}>
                  {formatFecha(reporte.fecha)}
                </p>
              </div>

              <div style={{ background: '#111827', padding: '1rem', borderRadius: '8px', border: '1px solid #374151' }}>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#9ca3af' }}>Pedidos entregados</p>
                <p style={{ margin: '0.4rem 0 0 0', fontSize: '1.35rem', fontWeight: 'bold', color: '#f59e0b' }}>
                  {reporte.cantidadPedidos}
                </p>
              </div>

              <div style={{ background: '#111827', padding: '1rem', borderRadius: '8px', border: '1px solid #15803d' }}>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#9ca3af' }}>Total recaudado</p>
                <p style={{ margin: '0.4rem 0 0 0', fontSize: '1.5rem', fontWeight: 'bold', color: '#22c55e' }}>
                  {formatPrecio(reporte.totalGeneral)}
                </p>
              </div>
            </div>

            {/* Desglose por medio de pago */}
            <h3 style={{ fontSize: '1.1rem', color: '#e5e7eb', marginBottom: '0.8rem' }}>
              Desglose por Medio de Pago
            </h3>

            {desgloseEntries.length === 0 ? (
              <p style={{ color: '#9ca3af', background: '#111827', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
                No se registraron pedidos entregados en la fecha {formatFecha(reporte.fecha)}.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: '#111827', borderBottom: '2px solid #374151' }}>
                      <th style={{ padding: '0.8rem' }}>Medio de Pago</th>
                      <th style={{ padding: '0.8rem' }}>Cantidad de Pedidos</th>
                      <th style={{ padding: '0.8rem', textAlign: 'right' }}>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {desgloseEntries.map(([medio, info]) => (
                      <tr key={medio} style={{ borderBottom: '1px solid #374151' }}>
                        <td style={{ padding: '0.8rem', fontWeight: '600' }}>{medio}</td>
                        <td style={{ padding: '0.8rem' }}>{info.cantidadPedidos}</td>
                        <td style={{ padding: '0.8rem', textAlign: 'right', color: '#22c55e', fontWeight: 'bold' }}>
                          {formatPrecio(info.total)}
                        </td>
                      </tr>
                    ))}
                    <tr style={{ background: '#111827', fontWeight: 'bold' }}>
                      <td style={{ padding: '0.8rem' }}>TOTAL GENERAL</td>
                      <td style={{ padding: '0.8rem' }}>{reporte.cantidadPedidos}</td>
                      <td style={{ padding: '0.8rem', textAlign: 'right', color: '#22c55e', fontSize: '1.1rem' }}>
                        {formatPrecio(reporte.totalGeneral)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </>
        )
      )}
    </div>
  )
}
