import { useLocation, useNavigate } from 'react-router-dom'

export default function Header({ usuario, cartCount, onOpenCart, onLogout }) {
  const location = useLocation()
  const navigate = useNavigate()

  const esAdmin = usuario?.rol === 'ADMINISTRADOR'
  const enAdmin = location.pathname.startsWith('/admin')
  const enMenu = !enAdmin && location.pathname !== '/mis-pedidos'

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