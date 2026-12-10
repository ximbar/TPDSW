import { Router } from 'express'
import { crearPreferencia, confirmarPago, cancelarPago } from './pago.controller.js'

export const pagoRouter = Router()

pagoRouter.post('/mercadopago/preferencia', crearPreferencia)
pagoRouter.post('/mercadopago/confirmar', confirmarPago)
pagoRouter.post('/mercadopago/cancelar', cancelarPago)