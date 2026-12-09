import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { orm, syncSchema } from './orm.js'
import { Usuario, RolUsuario } from '../../usuario/usuario.entity.js'
import { Categoria } from '../../categoria/categoria.entity.js'
import { MedioDePago } from '../../medioDePago/medioDePago.entity.js'
import { Producto } from '../../producto/producto.entity.js'
import { Carta } from '../../carta/carta.entity.js'

function getFechaHoyLocal(): string {
  const hoy = new Date()
  const y = hoy.getFullYear()
  const m = String(hoy.getMonth() + 1).padStart(2, '0')
  const d = String(hoy.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

async function seed() {
  await syncSchema()
  const em = orm.em.fork()

  let agregados = 0

  // 1. Usuarios de prueba (no borra ni pisa los que ya tengas)
  const usuariosData = [
    {
      nombre: 'Admin Bar UTN',
      email: 'admin@utn.edu.ar',
      passwordPlano: 'admin123',
      rol: RolUsuario.ADMINISTRADOR,
    },
    {
      nombre: 'Juan Alumno',
      email: 'cliente@utn.edu.ar',
      passwordPlano: 'cliente123',
      rol: RolUsuario.CLIENTE,
    },
    {
      nombre: 'Pepe Alumno',
      email: 'pepe@utn.edu.ar',
      passwordPlano: 'cliente123',
      rol: RolUsuario.CLIENTE,
    },
  ]

  for (const u of usuariosData) {
    const existe = await em.findOne(Usuario, { email: u.email })
    if (!existe) {
      const passwordHash = await bcrypt.hash(u.passwordPlano, 10)
      em.create(Usuario, {
        nombre: u.nombre,
        email: u.email,
        password: passwordHash,
        rol: u.rol,
      })
      agregados++
    }
  }

  // 2. Medios de pago
  const mediosData = ['Efectivo', 'Mercado Pago', 'Tarjeta de Débito', 'Transferencia']

  for (const nombre of mediosData) {
    const existe = await em.findOne(MedioDePago, { nombre })
    if (!existe) {
      em.create(MedioDePago, { nombre })
      agregados++
    }
  }

  // 3. Categorías
  const categoriasData = [
    { nombre: 'Menú del Día', descripcion: 'Platos calientes elaborados en el día' },
    { nombre: 'Empanadas y Tartas', descripcion: 'Horneadas del día' },
    { nombre: 'Sándwiches', descripcion: 'Tostados y sándwiches frescos' },
    { nombre: 'Bebidas', descripcion: 'Aguas, gaseosas y jugos' },
    { nombre: 'Cafetería', descripcion: 'Infusiones y panificación' },
  ]

  const categoriasMap = new Map<string, Categoria>()
  for (const c of categoriasData) {
    let categoria = await em.findOne(Categoria, { nombre: c.nombre })
    if (!categoria) {
      categoria = em.create(Categoria, c)
      agregados++
    }
    categoriasMap.set(c.nombre, categoria)
  }

  await em.flush()

  // 4. Productos
  const productosData = [
    {
      nombre: 'Milanesa con Puré',
      descripcion: 'Milanesa de ternera con puré de papas casero',
      precio: 6500,
      stock: 10,
      categoria: 'Menú del Día',
      imagen: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600',
    },
    {
      nombre: 'Empanada de Carne',
      descripcion: 'Carne cortada a cuchillo, horneada',
      precio: 1200,
      stock: 24,
      categoria: 'Empanadas y Tartas',
      imagen: 'https://images.unsplash.com/photo-1604908554025-e477d54e85e0?w=600',
    },
    {
      nombre: 'Empanada de Jamón y Queso',
      descripcion: 'Rellena de jamón cocido y muzzarella',
      precio: 1200,
      stock: 20,
      categoria: 'Empanadas y Tartas',
      imagen: 'https://images.unsplash.com/photo-1604908554025-e477d54e85e0?w=600',
    },
    {
      nombre: 'Tostado de Jamón y Queso',
      descripcion: 'En pan de miga triple recién tostado',
      precio: 3500,
      stock: 15,
      categoria: 'Sándwiches',
      imagen: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600',
    },
    {
      nombre: 'Sándwich de Milanesa Completo',
      descripcion: 'Con lechuga, tomate, jamón y queso',
      precio: 5800,
      stock: 8,
      categoria: 'Sándwiches',
      imagen: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600',
    },
    {
      nombre: 'Agua Mineral 500ml',
      descripcion: 'Sin gas, bien fría',
      precio: 1500,
      stock: 30,
      categoria: 'Bebidas',
      imagen: 'https://images.unsplash.com/photo-1560023907-5f339617ea30?w=600',
    },
    {
      nombre: 'Gaseosa Cola 500ml',
      descripcion: 'Botella individual fría',
      precio: 2000,
      stock: 25,
      categoria: 'Bebidas',
      imagen: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=600',
    },
    {
      nombre: 'Café con Leche',
      descripcion: 'Taza grande para llevar',
      precio: 2200,
      stock: 20,
      categoria: 'Cafetería',
      imagen: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600',
    },
    {
      nombre: 'Medialuna de Manteca',
      descripcion: 'Recién horneada',
      precio: 900,
      stock: 18,
      categoria: 'Cafetería',
      imagen: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600',
    },
  ]

  const productosMap = new Map<string, Producto>()
  for (const p of productosData) {
    let producto = await em.findOne(Producto, { nombre: p.nombre })
    if (!producto) {
      const cat = categoriasMap.get(p.categoria)
      if (!cat) continue
      producto = em.create(Producto, {
        nombre: p.nombre,
        descripcion: p.descripcion,
        precio: p.precio,
        stock: p.stock,
        imagen: p.imagen,
        categoria: cat,
      })
      agregados++
    }
    productosMap.set(p.nombre, producto)
  }

  await em.flush()

  // 5. Cartas / Promos (solo crea las de ejemplo si no existen; tus cartas propias no se tocan)
  const hoy = getFechaHoyLocal()
  const cartasData = [
    {
      nombre: 'Combo Desayuno UTN',
      descuento: 15,
      productos: ['Café con Leche', 'Medialuna de Manteca'],
    },
    {
      nombre: 'Combo Almuerzo Express',
      descuento: 10,
      productos: ['Tostado de Jamón y Queso', 'Gaseosa Cola 500ml'],
    },
  ]

  for (const c of cartasData) {
    const existe = await em.findOne(Carta, { nombre: c.nombre })
    if (!existe) {
      const nuevaCarta = em.create(Carta, {
        nombre: c.nombre,
        fecha_vigencia: hoy,
        descuento: c.descuento,
      })
      for (const nombreProd of c.productos) {
        const prod = productosMap.get(nombreProd)
        if (prod) nuevaCarta.productos.add(prod)
      }
      agregados++
    }
  }

  await em.flush()

  console.log(`\n✅ Seed finalizado sin borrar datos previos. Registros nuevos agregados: ${agregados}`)
  console.log('--- Credenciales de prueba garantizadas ---')
  console.log('Admin:     admin@utn.edu.ar   / admin123')
  console.log('Cliente 1: cliente@utn.edu.ar / cliente123')
  console.log('Cliente 2: pepe@utn.edu.ar    / cliente123\n')
}

seed()
  .catch((err) => {
    console.error('❌ Error ejecutando el seed:', err)
    process.exitCode = 1
  })
  .finally(async () => {
    await orm.close(true)
  })
