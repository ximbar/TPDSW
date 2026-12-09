import { useLocation, useNavigate } from 'react-router-dom'

export default function Header({ usuario, cartCount, onOpenCart, onLogout }) {
  const location = useLocation()
  const navigate = useNavigate()

  const esAdmin = usuario?.rol === 'ADMINISTRADOR'
  const enAdmin = location.pathname.startsWith('/admin')
  const enMisPedidos = location.pathname === '/mis-pedidos'
  const enMenu = !enAdmin && !enMisPedidos

  return (
    <header className="header">
      <p className="logo" style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
        UTN <span>Eat</span>
      </p>

      <div className="header-right">
        {esAdmin && (
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${!enAdmin ? 'active' : ''}`}
              onClick={() => navigate('/')}
            >
              Menú
            </button>
            <button
              className={`view-toggle-btn ${enAdmin ? 'active' : ''}`}
              onClick={() => navigate('/admin/productos')}
            >
              Administrar
            </button>
          </div>
        )}

        <span className="header-user">Hola, {usuario?.nombre}</span>

        {!enAdmin && (
          <button
            onClick={() => navigate(enMisPedidos ? '/' : '/mis-pedidos')}
            style={{
              background: enMisPedidos ? '#eab308' : 'transparent',
              color: enMisPedidos ? '#000' : '#eab308',
              border: '1px solid #eab308',
              padding: '0.4rem 0.8rem',
              borderRadius: '20px',
              cursor: 'pointer',
              fontWeight: 'bold',
              marginRight: '0.5rem',
            }}
          >
            {enMisPedidos ? '← Volver al Menú' : '📦 Mis Pedidos'}
          </button>
        )}

        {enMenu && (
          <button className="cart-button" onClick={onOpenCart}>
            Tu pedido
            <span className="cart-count">{cartCount}</span>
          </button>
        )}

        <button className="logout-btn" onClick={onLogout}>
          Salir
        </button>
      </div>
    </header>
  )
}
