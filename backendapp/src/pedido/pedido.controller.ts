import { Request, Response } from 'express'
import { LockMode } from '@mikro-orm/core'
import { orm } from '../shared/db/orm.js'
import { Pedido, EstadoPedido } from './pedido.entity.js'
import { DetallePedido } from '../detallePedido/detallePedido.entity.js'
import { Usuario } from '../usuario/usuario.entity.js'
import { MedioDePago } from '../medioDePago/medioDePago.entity.js'
import { Producto } from '../producto/producto.entity.js'

const em = orm.em

// Error propio para devolver 400 o 404 en lugar de 500 cuando falla una validacion
class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// GET /api/pedidos -> lista todos
// GET /api/pedidos?estado=PENDIENTE -> lista filtrada por estado
export async function findAll(req: Request, res: Response) {
  try {
    const filtro = req.query.estado ? { estado: req.query.estado as EstadoPedido } : {}
    const pedidos = await em.find(Pedido, filtro, {
      populate: ['usuario', 'medioDePago', 'detalles', 'detalles.producto'],
      orderBy: { fecha: 'DESC' },
    })
    res.status(200).json({ message: 'pedidos encontrados', data: pedidos })
  } catch (error: any) {
    res.status(500).json({ message: error.message })
  }
}

export async function findOne(req: Request, res: Response) {
  try {
    const id = Number.parseInt(req.params.id)
    const pedido = await em.findOneOrFail(
      Pedido,
      { id },
      { populate: ['usuario', 'medioDePago', 'detalles', 'detalles.producto'] }
    )

    if (req.usuario!.rol !== 'ADMINISTRADOR' && pedido.usuario.id !== req.usuario!.id) {
      return res.status(403).json({ message: 'no tenes permiso para ver este pedido' })
    }

    res.status(200).json({ message: 'pedido encontrado', data: pedido })
  } catch (error: any) {
    res.status(404).json({ message: 'pedido no encontrado' })
  }
}

// GET /api/pedidos/mios -> el cliente logueado ve solo sus propios pedidos
export async function findMisPedidos(req: Request, res: Response) {
  try {
    const usuarioId = req.usuario!.id
    const pedidos = await em.find(
      Pedido,
      { usuario: usuarioId },
      { populate: ['medioDePago', 'detalles', 'detalles.producto'], orderBy: { fecha: 'DESC' } }
    )
    res.status(200).json({ message: 'pedidos encontrados', data: pedidos })
  } catch (error: any) {
    res.status(500).json({ message: error.message })
  }
}

/**
 * CASO DE USO: Realizar pedido (carrito take away)
 * Usa transaccion + bloqueo pesimista (SELECT ... FOR UPDATE) para evitar
 * sobreventa si dos clientes piden el ultimo stock al mismo tiempo.
 */
export async function realizarPedido(req: Request, res: Response) {
  const usuarioId = req.usuario!.id
  const { medioDePago, items } = req.body

  if (!medioDePago) {
    return res.status(400).json({ message: 'debes seleccionar un medio de pago' })
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'el pedido necesita al menos un producto (items)' })
  }

  try {
    const pedidoCreado = await em.transactional(async (tem) => {
      const usuarioEntity = await tem.findOne(Usuario, { id: usuarioId })
      if (!usuarioEntity) {
        throw new HttpError(404, 'usuario no encontrado')
      }

      const medioDePagoEntity = await tem.findOne(MedioDePago, { id: medioDePago })
      if (!medioDePagoEntity) {
        throw new HttpError(404, 'medio de pago no encontrado')
      }

      const pedido = tem.create(Pedido, {
        usuario: usuarioEntity,
        medioDePago: medioDePagoEntity,
        estado: EstadoPedido.PENDIENTE,
        fecha: new Date(),
        total: 0,
      })

      let total = 0

      // Ordenamos por ID de producto antes de bloquear filas para evitar deadlocks
      const itemsOrdenados = [...items].sort((a, b) => Number(a.producto) - Number(b.producto))

      for (const item of itemsOrdenados) {
        const producto = await tem.findOne(
          Producto,
          { id: item.producto },
          { lockMode: LockMode.PESSIMISTIC_WRITE }
        )
        if (!producto) {
          throw new HttpError(404, `producto ${item.producto} no encontrado`)
        }

        const cantidad = Number(item.cantidad)
        if (!Number.isInteger(cantidad) || cantidad <= 0) {
          throw new HttpError(400, `cantidad invalida para el producto "${producto.nombre}"`)
        }

        const stockDisponible = Number(producto.stock)
        if (stockDisponible < cantidad) {
          throw new HttpError(
            400,
            `stock insuficiente para "${producto.nombre}" (disponible: ${stockDisponible})`
          )
        }

        // Descontamos el stock (si falla un item siguiente, la transaccion revierte todo)
        producto.stock = stockDisponible - cantidad

        // Si viene con descuento desde la promo, se toma ese precio rebajado
        const precioUnitario =
          item.precioUnitario !== undefined && Number(item.precioUnitario) > 0
            ? Number(item.precioUnitario)
            : Number(producto.precio)

        const subtotal = precioUnitario * cantidad
        total += subtotal

        tem.create(DetallePedido, {
          pedido,
          producto,
          cantidad,
          precioUnitario,
        })
      }

      pedido.total = total
      await tem.flush()
      return pedido
    })

    const pedidoCompleto = await em.findOneOrFail(
      Pedido,
      { id: pedidoCreado.id },
      { populate: ['usuario', 'medioDePago', 'detalles', 'detalles.producto'] }
    )

    res.status(201).json({ message: 'pedido realizado', data: pedidoCompleto })
  } catch (error: any) {
    const status = error instanceof HttpError ? error.status : 500
    res.status(status).json({ message: error.message })
  }
}

/**
 * CASO DE USO: Cambiar estado de pedido
 * Impide modificar pedidos ya finalizados y devuelve el stock de forma segura si se cancela.
 */
export async function cambiarEstado(req: Request, res: Response) {
  try {
    const id = Number.parseInt(req.params.id)
    const nuevoEstado: EstadoPedido = req.body.estado

    if (!Object.values(EstadoPedido).includes(nuevoEstado)) {
      return res.status(400).json({
        message: `estado invalido. valores permitidos: ${Object.values(EstadoPedido).join(', ')}`,
      })
    }

    const pedidoActualizado = await em.transactional(async (tem) => {
      const pedido = await tem.findOne(
        Pedido,
        { id },
        { populate: ['usuario', 'medioDePago', 'detalles', 'detalles.producto'] }
      )

      if (!pedido) {
        throw new HttpError(404, 'pedido no encontrado')
      }

      if (pedido.estado === nuevoEstado) {
        return pedido
      }

      if (pedido.estado === EstadoPedido.CANCELADO) {
        throw new HttpError(400, 'no se puede modificar un pedido ya cancelado')
      }

      if (pedido.estado === EstadoPedido.ENTREGADO) {
        throw new HttpError(400, 'no se puede modificar un pedido ya entregado')
      }

      // Si pasa a CANCELADO, bloqueamos cada producto y devolvemos el stock
      if (nuevoEstado === EstadoPedido.CANCELADO) {
        const detallesOrdenados = [...pedido.detalles.getItems()].sort(
          (a, b) => a.producto.id - b.producto.id
        )

        for (const detalle of detallesOrdenados) {
          const productoBloqueado = await tem.findOneOrFail(
            Producto,
            { id: detalle.producto.id },
            { lockMode: LockMode.PESSIMISTIC_WRITE }
          )
          productoBloqueado.stock = Number(productoBloqueado.stock) + Number(detalle.cantidad)
        }
      }

      pedido.estado = nuevoEstado
      await tem.flush()
      return pedido
    })

    res.status(200).json({ message: 'estado actualizado', data: pedidoActualizado })
  } catch (error: any) {
    const status = error instanceof HttpError ? error.status : 500
    res.status(status).json({ message: error.message })
  }
}

export async function remove(req: Request, res: Response) {
  try {
    const id = Number.parseInt(req.params.id)
    const pedido = em.getReference(Pedido, id)
    await em.removeAndFlush(pedido)
    res.status(200).json({ message: 'pedido eliminado' })
  } catch (error: any) {
    res.status(500).json({ message: error.message })
  }
}
