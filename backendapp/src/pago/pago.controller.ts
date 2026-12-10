import { Request, Response } from 'express'
import { MercadoPagoConfig, Preference, Payment } from 'mercadopago'
import { orm } from '../shared/db/orm.js'
import { Pedido, EstadoPedido } from '../pedido/pedido.entity.js'

const getMpClient = () => {
  const accessToken = process.env.MP_ACCESS_TOKEN
  if (!accessToken) {
    throw new Error('Falta configurar MP_ACCESS_TOKEN en el archivo .env')
  }
  return new MercadoPagoConfig({ accessToken })
}

// 1. Genera el link de pago de Mercado Pago para un pedido ya creado
export async function crearPreferencia(req: Request, res: Response) {
  try {
    const { pedidoId } = req.body

    if (!pedidoId) {
      return res.status(400).json({ message: 'Falta el pedidoId' })
    }

    const em = orm.em
    const pedido = await em.findOne(Pedido, { id: Number(pedidoId) })

    if (!pedido) {
      return res.status(404).json({ message: 'Pedido no encontrado' })
    }

    const client = getMpClient()
    const preference = new Preference(client)
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'

    const response = await preference.create({
      body: {
        items: [
          {
            id: String(pedido.id),
            title: `Pedido #${pedido.id} - UTN Eat`,
            quantity: 1,
            unit_price: Number(pedido.total),
            currency_id: 'ARS',
          },
        ],
        external_reference: String(pedido.id),
        back_urls: {
          success: `${frontendUrl}/pago/exito`,
          failure: `${frontendUrl}/pago/error`,
          pending: `${frontendUrl}/pago/pendiente`,
        },
        auto_return: 'approved',
      },
    })

    return res.status(200).json({
      data: {
        id: response.id,
        init_point: response.init_point,
        sandbox_init_point: response.sandbox_init_point,
      },
    })
  } catch (error: any) {
    console.error('Error al crear preferencia de Mercado Pago:', error)
    return res.status(500).json({
      message: 'Error al generar el link de pago con Mercado Pago',
      error: error.message,
    })
  }
}

// 2. Verifica el pago cuando el cliente vuelve de Mercado Pago y pasa el pedido a EN_PREPARACION
export async function confirmarPago(req: Request, res: Response) {
  try {
    const { paymentId, pedidoId } = req.body

    if (!pedidoId) {
      return res.status(400).json({ message: 'Falta el pedidoId' })
    }

    const em = orm.em
    const pedido = await em.findOne(Pedido, { id: Number(pedidoId) })

    if (!pedido) {
      return res.status(404).json({ message: 'Pedido no encontrado' })
    }

    if (paymentId) {
      const client = getMpClient()
      const payment = new Payment(client)
      const paymentData = await payment.get({ id: String(paymentId) })

      if (paymentData.status !== 'approved') {
        return res.status(400).json({
          message: `El pago no fue aprobado (estado: ${paymentData.status})`,
          status: paymentData.status,
        })
      }
    }

    if (pedido.estado === EstadoPedido.PENDIENTE) {
      pedido.estado = EstadoPedido.EN_PREPARACION
      await em.flush()
    }

    return res.status(200).json({
      message: 'Pago confirmado. Tu pedido pasó a preparación.',
      data: pedido,
    })
  } catch (error: any) {
    console.error('Error al confirmar pago de Mercado Pago:', error)
    return res.status(500).json({
      message: 'Error al confirmar el pago',
      error: error.message,
    })
  }
}

// 3. Si el pago falla o se cancela, pasa el pedido a CANCELADO y devuelve el stock
export async function cancelarPago(req: Request, res: Response) {
  try {
    const { pedidoId } = req.body

    if (!pedidoId) {
      return res.status(400).json({ message: 'Falta el pedidoId' })
    }

    const em = orm.em
    const pedido = await em.findOne(
      Pedido,
      { id: Number(pedidoId) },
      { populate: ['detalles', 'detalles.producto'] }
    )

    if (!pedido) {
      return res.status(404).json({ message: 'Pedido no encontrado' })
    }

    if (pedido.estado === EstadoPedido.PENDIENTE) {
      pedido.estado = EstadoPedido.CANCELADO
      for (const detalle of pedido.detalles) {
        if (detalle.producto && typeof detalle.producto.stock === 'number') {
          detalle.producto.stock = Number(detalle.producto.stock) + Number(detalle.cantidad)
        }
      }
      await em.flush()
    }

    return res.status(200).json({
      message: 'Pago cancelado y stock restaurado.',
      data: pedido,
    })
  } catch (error: any) {
    console.error('Error al cancelar pago de Mercado Pago:', error)
    return res.status(500).json({
      message: 'Error al cancelar el pago',
      error: error.message,
    })
  }
}