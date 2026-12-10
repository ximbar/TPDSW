import { getToken } from './session.js'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

async function request(path, options = {}) {
  const token = getToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(body.message || `Error ${res.status}`)
  }
  return body.data
}

export const api = {
  // auth
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

  // menu (lectura publica)
  getCategorias: () => request('/api/categorias'),
  getProductosPorCategoria: (categoriaId) => request(`/api/productos?categoria=${categoriaId}`),
  getMediosDePago: () => request('/api/mediosDePago'),

  // Función para traer TODO el menú sin filtrar
  getProductos: () => request('/api/productos'),

  // administracion de productos (requiere admin, el token ya va solo)
  crearProducto: (payload) => request('/api/productos', { method: 'POST', body: JSON.stringify(payload) }),
  eliminarProducto: (id) => request(`/api/productos/${id}`, { method: 'DELETE' }),
  actualizarProducto: (id, payload) => request(`/api/productos/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // administracion de categorias (requiere admin, el token ya va solo)
  crearCategoria: (payload) => request('/api/categorias', { method: 'POST', body: JSON.stringify(payload) }),
  actualizarCategoria: (id, payload) => request(`/api/categorias/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  eliminarCategoria: (id) => request(`/api/categorias/${id}`, { method: 'DELETE' }),

  // pedidos
  realizarPedido: (payload) => request('/api/pedidos', { method: 'POST', body: JSON.stringify(payload) }),
  getMisPedidos: () => request('/api/pedidos/mios'),
  getPedidos: () => request('/api/pedidos'),
  cambiarEstadoPedido: (id, estado) =>
    request(`/api/pedidos/${id}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado }),
    }),

  // medios de pago (admin)
  crearMedioPago: (payload) => request('/api/mediosDePago', { method: 'POST', body: JSON.stringify(payload) }),
  actualizarMedioPago: (id, payload) => request(`/api/mediosDePago/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  eliminarMedioPago: (id) => request(`/api/mediosDePago/${id}`, { method: 'DELETE' }),

  // usuarios y clientes (admin)
  getUsuarios: (rol) =>
    request(rol ? `/api/usuarios?rol=${encodeURIComponent(rol)}` : '/api/usuarios'),
  crearUsuario: (payload) => request('/api/usuarios', { method: 'POST', body: JSON.stringify(payload) }),
  actualizarUsuario: (id, payload) => request(`/api/usuarios/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  eliminarUsuario: (id) => request(`/api/usuarios/${id}`, { method: 'DELETE' }),

  // reportes (admin)
  getCierreCaja: (fecha) =>
    request(fecha ? `/api/reportes/cierreCaja?fecha=${encodeURIComponent(fecha)}` : '/api/reportes/cierreCaja'),

  // pagos (Mercado Pago)
  crearPreferenciaMP: (pedidoId) =>
    request('/api/pagos/mercadopago/preferencia', {
      method: 'POST',
      body: JSON.stringify({ pedidoId }),
    }),
  confirmarPagoMP: (payload) =>
    request('/api/pagos/mercadopago/confirmar', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

    cancelarPagoMP: (pedidoId) =>
    request('/api/pagos/mercadopago/cancelar', {
      method: 'POST',
      body: JSON.stringify({ pedidoId }),
    }),

}
