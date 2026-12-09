import { useEffect, useState } from 'react'
import { api } from '../api/client.js'
import { getUsuarioGuardado } from '../api/session.js'

export default function AdminUsuarios() {
  const usuarioActual = getUsuarioGuardado()

  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [filtroRol, setFiltroRol] = useState('')
  const [busqueda, setBusqueda] = useState('')

  // Formulario
  const [usuarioEnEdicion, setUsuarioEnEdicion] = useState(null)
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rol, setRol] = useState('CLIENTE')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')

  const cargarUsuarios = async () => {
    setCargando(true)
    setError('')
    try {
      const data = await api.getUsuarios()
      setUsuarios(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los usuarios')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarUsuarios()
  }, [])

  const limpiarFormulario = () => {
    setUsuarioEnEdicion(null)
    setNombre('')
    setEmail('')
    setPassword('')
    setRol('CLIENTE')
    setError('')
    setExito('')
  }

  const handleEditar = (u) => {
    setUsuarioEnEdicion(u)
    setNombre(u.nombre || '')
    setEmail(u.email || '')
    setPassword('')
    setRol(u.rol || 'CLIENTE')
    setError('')
    setExito('')
  }

  const handleGuardar = async (e) => {
    e.preventDefault()
    setError('')
    setExito('')
    setEnviando(true)

    try {
      const payload = {
        nombre: nombre.trim(),
        email: email.trim(),
        rol,
      }

      if (password.trim() !== '') {
        payload.password = password.trim()
      }

      if (usuarioEnEdicion) {
        await api.actualizarUsuario(usuarioEnEdicion.id, payload)
        setExito('Usuario actualizado correctamente.')
      } else {
        if (!payload.password) {
          setError('La contraseña es obligatoria al crear un usuario nuevo.')
          setEnviando(false)
          return
        }
        await api.crearUsuario(payload)
        setExito('Usuario creado correctamente.')
      }

      setUsuarioEnEdicion(null)
      setNombre('')
      setEmail('')
      setPassword('')
      setRol('CLIENTE')
      await cargarUsuarios()
    } catch (err) {
      setError(err.message || 'Error al guardar usuario')
    } finally {
      setEnviando(false)
    }
  }

  const handleEliminar = async (u) => {
    if (!window.confirm(`¿Seguro que querés eliminar a "${u.nombre}" (${u.email})?`)) return
    setError('')
    setExito('')
    try {
      await api.eliminarUsuario(u.id)
      if (usuarioEnEdicion && usuarioEnEdicion.id === u.id) {
        limpiarFormulario()
      }
      setExito('Usuario eliminado correctamente.')
      await cargarUsuarios()
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el usuario')
    }
  }

  const totalClientes = usuarios.filter((u) => u.rol === 'CLIENTE').length
  const totalAdmins = usuarios.filter((u) => u.rol === 'ADMINISTRADOR').length

  const usuariosFiltrados = usuarios.filter((u) => {
    const coincideRol = filtroRol ? u.rol === filtroRol : true
    const q = busqueda.trim().toLowerCase()
    const coincideTexto =
      !q ||
      String(u.nombre || '').toLowerCase().includes(q) ||
      String(u.email || '').toLowerCase().includes(q)
    return coincideRol && coincideTexto
  })

  return (
    <div>
      <div className="barra-superior-admin">
        <h2 className="titulo-seccion">Gestión de Usuarios (Clientes y Administradores)</h2>
        <button type="button" className="boton-nuevo" onClick={limpiarFormulario}>
          + Nuevo Usuario
        </button>
      </div>

      {/* Resumen rápido */}
      <div style={{ display: 'flex', gap: '0.8rem', marginBottom: '1.2rem', flexWrap: 'wrap' }}>
        <span style={{ background: '#1e293b', color: '#e2e8f0', padding: '0.4rem 0.9rem', borderRadius: '6px', fontSize: '0.85rem', border: '1px solid #334155' }}>
          Total: <strong>{usuarios.length}</strong>
        </span>
        <span style={{ background: '#1e3a8a', color: '#bfdbfe', padding: '0.4rem 0.9rem', borderRadius: '6px', fontSize: '0.85rem' }}>
          Clientes: <strong>{totalClientes}</strong>
        </span>
        <span style={{ background: '#14532d', color: '#bbf7d0', padding: '0.4rem 0.9rem', borderRadius: '6px', fontSize: '0.85rem' }}>
          Administradores: <strong>{totalAdmins}</strong>
        </span>
      </div>

      <div className="disposicion-admin">
        {/* LISTADO */}
        <section className="seccion-lista-admin">
          <div className="filtro-admin" style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Buscar por nombre o email..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="selector-filtro"
              style={{ flex: 1, minWidth: '180px' }}
            />
            <select
              value={filtroRol}
              onChange={(e) => setFiltroRol(e.target.value)}
              className="selector-filtro"
            >
              <option value="">Todos los roles</option>
              <option value="CLIENTE">Solo Clientes</option>
              <option value="ADMINISTRADOR">Solo Administradores</option>
            </select>
          </div>

          <div className="contenedor-lista-admin">
            {cargando ? (
              <p className="estado-vacio">Cargando usuarios...</p>
            ) : usuariosFiltrados.length === 0 ? (
              <p className="estado-vacio">No hay usuarios para mostrar.</p>
            ) : (
              <ul className="lista-cuadricula-admin">
                {usuariosFiltrados.map((u) => {
                  const esMiCuenta = usuarioActual && usuarioActual.id === u.id
                  const esAdmin = u.rol === 'ADMINISTRADOR'

                  return (
                    <li key={u.id} className="tarjeta-item-admin">
                      <div className="info-item">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <strong className="nombre-item">{u.nombre}</strong>
                          {esMiCuenta && (
                            <span style={{ fontSize: '0.72rem', background: '#475569', color: '#fff', padding: '2px 6px', borderRadius: '4px' }}>
                              Tu cuenta
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: '0.85rem', color: '#9ca3af', wordBreak: 'break-all' }}>
                          {u.email}
                        </span>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 'bold',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            marginTop: '4px',
                            display: 'inline-block',
                            width: 'fit-content',
                            background: esAdmin ? '#14532d' : '#1e3a8a',
                            color: esAdmin ? '#86efac' : '#93c5fd',
                          }}
                        >
                          {esAdmin ? 'ADMINISTRADOR' : 'CLIENTE'}
                        </span>
                      </div>

                      <div className="acciones-item">
                        <button
                          type="button"
                          className="boton-accion editar"
                          onClick={() => handleEditar(u)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="boton-accion borrar"
                          disabled={esMiCuenta}
                          title={esMiCuenta ? 'No podés eliminar tu propia cuenta' : 'Eliminar usuario'}
                          style={esMiCuenta ? { opacity: 0.4, cursor: 'not-allowed' } : undefined}
                          onClick={() => handleEliminar(u)}
                        >
                          Borrar
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>

        {/* FORMULARIO ALTA / EDICIÓN */}
        <section className="seccion-formulario-admin">
          <div className="tarjeta-formulario-admin">
            <h3>
              {usuarioEnEdicion
                ? `Editando Usuario #${usuarioEnEdicion.id}`
                : 'Crear Nuevo Usuario'}
            </h3>

            <form className="formulario-admin" onSubmit={handleGuardar}>
              <div className="campo">
                <label>Nombre completo</label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                  placeholder="Ej: María Pérez"
                />
              </div>

              <div className="campo">
                <label>Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Ej: maria@utn.edu.ar"
                />
              </div>

              <div className="campo">
                <label>Rol</label>
                <select value={rol} onChange={(e) => setRol(e.target.value)} required>
                  <option value="CLIENTE">Cliente (Alumno)</option>
                  <option value="ADMINISTRADOR">Administrador</option>
                </select>
              </div>

              <div className="campo">
                <label>
                  {usuarioEnEdicion ? 'Nueva contraseña (opcional)' : 'Contraseña'}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required={!usuarioEnEdicion}
                  placeholder={
                    usuarioEnEdicion
                      ? 'Dejar vacío para mantener la actual'
                      : 'Ingresá una contraseña'
                  }
                />
              </div>

              {error && <p className="mensaje-error">{error}</p>}
              {exito && (
                <p style={{ color: '#86efac', background: '#14532d', padding: '0.6rem', borderRadius: '6px', fontSize: '0.88rem', margin: '0.4rem 0' }}>
                  {exito}
                </p>
              )}

              <div className="acciones-formulario">
                {usuarioEnEdicion && (
                  <button type="button" className="boton-cancelar" onClick={limpiarFormulario}>
                    Cancelar
                  </button>
                )}
                <button type="submit" className="boton-guardar" disabled={enviando}>
                  {enviando
                    ? 'Guardando...'
                    : usuarioEnEdicion
                      ? 'Actualizar Usuario'
                      : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  )
}
