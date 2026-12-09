import { useEffect, useState } from 'react';
import { formatPrecio } from '../utils/format.js';

export default function ProductCard({ producto, onAdd }) {
  const stockDisponible = producto.stock !== undefined ? Number(producto.stock) : 0;
  const sinStock = stockDisponible <= 0;

  const [cantidad, setCantidad] = useState(1);

  useEffect(() => {
    if (stockDisponible > 0 && cantidad > stockDisponible) {
      setCantidad(stockDisponible);
    }
  }, [stockDisponible, cantidad]);

  const restar = () => setCantidad((c) => Math.max(1, c - 1));
  const sumar = () => setCantidad((c) => Math.min(stockDisponible, c + 1));

  const agregar = () => {
    if (sinStock) return;
    onAdd(producto, cantidad);
    setCantidad(1);
  };

  const fotoFallback =
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=600';

  const imagenUrl =
    producto.imagen && producto.imagen.trim() !== ''
      ? producto.imagen
      : fotoFallback;

  const estiloStock = sinStock
    ? { background: '#7f1d1d', color: '#fca5a5' }
    : stockDisponible <= 3
      ? { background: '#78350f', color: '#fde68a' }
      : { background: '#14532d', color: '#86efac' };

  const textoStock = sinStock
    ? 'Sin stock'
    : stockDisponible <= 3
      ? `¡Últimas ${stockDisponible} u.!`
      : `Stock: ${stockDisponible}`;

  return (
    <article className="card" style={sinStock ? { opacity: 0.7 } : undefined}>
      <img
        src={imagenUrl}
        alt={producto.nombre}
        className="card-image"
        referrerPolicy="no-referrer"
        crossOrigin="anonymous"
        onError={(e) => {
          e.target.onerror = null;
          e.target.src = fotoFallback;
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
        <h3 className="card-name" style={{ margin: 0 }}>{producto.nombre}</h3>
        <span
          style={{
            ...estiloStock,
            fontSize: '0.75rem',
            fontWeight: 'bold',
            padding: '2px 7px',
            borderRadius: '4px',
            whiteSpace: 'nowrap',
          }}
        >
          {textoStock}
        </span>
      </div>

      {producto.descripcion && <p className="card-desc">{producto.descripcion}</p>}

      <div className="card-footer">
        <span className="card-price">{formatPrecio(producto.precio)}</span>
        <div className="qty-control">
          <button
            className="qty-btn"
            onClick={restar}
            disabled={sinStock || cantidad <= 1}
            aria-label="Restar cantidad"
          >
            −
          </button>
          <span className="qty-value">{sinStock ? 0 : cantidad}</span>
          <button
            className="qty-btn"
            onClick={sumar}
            disabled={sinStock || cantidad >= stockDisponible}
            aria-label="Sumar cantidad"
          >
            +
          </button>
        </div>
      </div>

      <button
        className="add-btn"
        onClick={agregar}
        disabled={sinStock}
        style={sinStock ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
      >
        {sinStock ? 'Sin stock' : 'Agregar'}
      </button>
    </article>
  );
}
