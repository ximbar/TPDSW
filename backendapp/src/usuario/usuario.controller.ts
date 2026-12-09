import { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import { orm } from '../shared/db/orm.js'
import { Usuario, RolUsuario } from './usuario.entity.js'

const em = orm.em

function sinPassword(usuario: Usuario) {
  const { password, ...resto } = usuario
  return resto
}

// GET /api/usuarios
// GET /api/usuarios?rol=CLIENTE o ?rol=ADMINISTRADOR
export async function findAll(req: Request, res: Response) {
  try {
    const rolParam = req.query.rol as string | undefined
    const filtro: Record<string, any> = {}

    if (rolParam) {
      if (!Object.values(RolUsuario).includes(rolParam as RolUsuario)) {
        return res.status(400).json({
          message: `rol invalido. valores permitidos: ${Object.values(RolUsuario).join(', ')}`,
        })
      }
      filtro.rol = rolParam as RolUsuario
    }

    const usuarios = await em.find(Usuario, filtro, { orderBy: { id: 'ASC' } })
    res.status(200).json({ message: 'usuarios encontrados', data: usuarios.map(sinPassword) })
  } catch (error: any) {
    res.status(500).json({ message: error.message })
  }
}

export async function findOne(req: Request, res: Response) {
  try {
    const id = Number.parseInt(req.params.id)
    const usuario = await em.findOne(Usuario, { id })
    if (!usuario) {
      return res.status(404).json({ message: 'usuario no encontrado' })
    }
    res.status(200).json({ message: 'usuario encontrado', data: sinPassword(usuario) })
  } catch (error: any) {
    res.status(500).json({ message: error.message })
  }
}

export async function add(req: Request, res: Response) {
  try {
    const nombre = String(req.body.nombre || '').trim()
    const email = String(req.body.email || '').trim().toLowerCase()
    const passwordPlano = String(req.body.password || '')
    const rol: RolUsuario = req.body.rol || RolUsuario.CLIENTE

    if (!nombre || !email || !passwordPlano) {
      return res.status(400).json({ message: 'nombre, email y contraseña son obligatorios' })
    }

    if (!Object.values(RolUsuario).includes(rol)) {
      return res.status(400).json({
        message: `rol invalido. valores permitidos: ${Object.values(RolUsuario).join(', ')}`,
      })
    }

    const existente = await em.findOne(Usuario, { email })
    if (existente) {
      return res.status(409).json({ message: 'ya existe un usuario registrado con ese email' })
    }

    const passwordHash = await bcrypt.hash(passwordPlano, 10)
    const usuario = em.create(Usuario, {
      nombre,
      email,
      password: passwordHash,
      rol,
    })

    await em.flush()
    res.status(201).json({ message: 'usuario creado', data: sinPassword(usuario) })
  } catch (error: any) {
    res.status(500).json({ message: error.message })
  }
}

export async function update(req: Request, res: Response) {
  try {
    const id = Number.parseInt(req.params.id)
    const usuario = await em.findOne(Usuario, { id })
    if (!usuario) {
      return res.status(404).json({ message: 'usuario no encontrado' })
    }

    const nombre = req.body.nombre !== undefined ? String(req.body.nombre).trim() : usuario.nombre
    const email =
      req.body.email !== undefined ? String(req.body.email).trim().toLowerCase() : usuario.email
    const rol: RolUsuario = req.body.rol ?? usuario.rol
    const passwordNueva = typeof req.body.password === 'string' ? req.body.password.trim() : ''

    if (!nombre || !email) {
      return res.status(400).json({ message: 'nombre y email no pueden quedar vacios' })
    }

    if (!Object.values(RolUsuario).includes(rol)) {
      return res.status(400).json({
        message: `rol invalido. valores permitidos: ${Object.values(RolUsuario).join(', ')}`,
      })
    }

    if (req.usuario && req.usuario.id === id && rol !== RolUsuario.ADMINISTRADOR) {
      return res.status(400).json({ message: 'no podes quitarte tu propio rol de administrador' })
    }

    if (email !== usuario.email) {
      const emailDuplicado = await em.findOne(Usuario, { email })
      if (emailDuplicado && emailDuplicado.id !== id) {
        return res.status(409).json({ message: 'ya existe otro usuario con ese email' })
      }
    }

    usuario.nombre = nombre
    usuario.email = email
    usuario.rol = rol

    if (passwordNueva) {
      usuario.password = await bcrypt.hash(passwordNueva, 10)
    }

    await em.flush()
    res.status(200).json({ message: 'usuario actualizado', data: sinPassword(usuario) })
  } catch (error: any) {
    res.status(500).json({ message: error.message })
  }
}

export async function remove(req: Request, res: Response) {
  try {
    const id = Number.parseInt(req.params.id)

    if (req.usuario && req.usuario.id === id) {
      return res.status(400).json({ message: 'no podes eliminar tu propia cuenta de administrador' })
    }

    const usuario = await em.findOne(Usuario, { id })
    if (!usuario) {
      return res.status(404).json({ message: 'usuario no encontrado' })
    }

    await em.removeAndFlush(usuario)
    res.status(200).json({ message: 'usuario eliminado' })
  } catch (error: any) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
      return res.status(400).json({
        message: 'no se puede eliminar este usuario porque tiene pedidos registrados',
      })
    }
    res.status(500).json({ message: error.message })
  }
}
