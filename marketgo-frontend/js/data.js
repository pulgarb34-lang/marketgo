/* ==========================================================================
   MARKETGO — data.js
   --------------------------------------------------------------------------
   Este archivo simula el backend mientras tu compañero termina la base de
   datos y la API REST en Django. Todas las funciones devuelven Promesas,
   igual que lo haría un fetch() real, para que cuando llegue el momento de
   conectar, NO tengas que tocar home.js / detalle.js / login.js / publicar.js:
   solo reemplazas el contenido de las funciones de este archivo.

   Busca el comentario "🔌 CONEXIÓN FUTURA" en cada función para ver un
   ejemplo de cómo quedaría usando fetch() contra la API de Django.
   ========================================================================== */

window.MarketGo = window.MarketGo || {};

(function (MarketGo) {
  'use strict';

  // Cuando el backend esté listo, esta es la única línea que debiese cambiar
  // en la mayoría de los casos:
  const API_BASE_URL = 'http://localhost:8000/api';

  const LATENCIA_SIMULADA = 350; // ms — para que las pantallas de carga se vean reales

  /* ------------------------------------------------------------------ */
  /* Datos de prueba                                                     */
  /* ------------------------------------------------------------------ */

  const CATEGORIAS = [
    { id: 'tecnologia', nombre: 'Tecnología' },
    { id: 'hogar', nombre: 'Hogar y Jardín' },
    { id: 'vehiculos', nombre: 'Vehículos' },
    { id: 'moda', nombre: 'Moda' },
    { id: 'deportes', nombre: 'Deportes y Outdoor' },
    { id: 'musica', nombre: 'Música e Instrumentos' },
    { id: 'hobbies', nombre: 'Hobbies y Coleccionables' },
  ];

  const UBICACIONES = [
    'Santiago', 'Providencia', 'Ñuñoa', 'Las Condes', 'Maipú',
    'Viña del Mar', 'Concepción', 'Chillán', 'Los Ángeles', 'Temuco',
  ];

  const VENDEDORES = [
    { id: 'v1', nombre: 'Javiera Soto', rating: 4.8, reviews: 32, miembroDesde: 2022 },
    { id: 'v2', nombre: 'Matías Reyes', rating: 4.5, reviews: 18, miembroDesde: 2023 },
    { id: 'v3', nombre: 'Camila Pinto', rating: 4.9, reviews: 54, miembroDesde: 2021 },
    { id: 'v4', nombre: 'Diego Fuentes', rating: 4.2, reviews: 9, miembroDesde: 2024 },
    { id: 'v5', nombre: 'Florencia Vidal', rating: 4.7, reviews: 27, miembroDesde: 2022 },
  ];

  function imagenesParaProducto(seed, cantidad) {
    const imgs = [];
    for (let i = 0; i < cantidad; i++) {
      imgs.push(`https://picsum.photos/seed/marketgo-${seed}-${i}/640/480`);
    }
    return imgs;
  }

  // Convierte una referencia de imagen en la ruta final que usa el <img>.
  // - Si escribes una URL completa (https://...), se usa tal cual.
  // - Si escribes solo un nombre de archivo (ej: "notebook-1.jpg"), se asume
  //   que guardaste esa foto en la carpeta img/productos/ del proyecto.
  function resolverImagen(ref) {
    return /^https?:\/\//.test(ref) ? ref : `img/productos/${ref}`;
  }

  const PRODUCTOS_BASE = [
    { titulo: 'Notebook Lenovo IdeaPad intel i7', categoria: 'tecnologia', precio: 389990, condicion: 'usado', vendedor: 'v1', desc: 'Notebook en muy buen estado, 8GB RAM, 256GB SSD. Ideal para estudio o trabajo de oficina. Incluye cargador original y mouse.', imagenes: ['le.jpg', 'leno.jpg', 'lenovo.jpg'] },
    { titulo: 'iPhone 12 128GB', categoria: 'tecnologia', precio: 200000, condicion: 'usado', vendedor: 'v3', desc: 'Batería al 87%. Sin detalles estéticos. Se entrega con caja y cable USB-C.', imagenes: ['iphon12.jpeg', 'iph.jpeg', 'ipho.jpeg'] },
    { titulo: 'Consola PlayStation 5 + 2 controles', categoria: 'tecnologia', precio: 420000, condicion: 'usado', vendedor: 'v2', desc: 'Poco uso, mantenida en ambiente libre de humo. Incluye 2 controles originales y 3 juegos físicos.', imagenes: ['ps5.jpg'] },
    { titulo: 'Bicicleta MTB Trek aro 29', categoria: 'deportes', precio: 280000, condicion: 'usado', vendedor: 'v4', desc: 'Cuadro de aluminio talla M, suspensión delantera, frenos de disco mecánicos. Lista para salir a rodar.', imagenes: ['bici.webp'] },
    { titulo: 'Zapatillas Nike Air Max 90 (nuevas)', categoria: 'moda', precio: 40000, condicion: 'nuevo', vendedor: 'v5', desc: 'Talla 42, nunca usadas, con etiquetas y caja original.', imagenes: ['nike.jpg', 'nike air.jpg'] },
    { titulo: 'Sillón 2 cuerpos tela gris', categoria: 'hogar', precio: 35000, condicion: 'usado', vendedor: 'v1', desc: 'Cómodo y resistente, ideal para living pequeño. Se requiere retiro en domicilio.', imagenes: ['sillon.jpg'] },
    { titulo: 'Guitarra eléctrica ibanez', categoria: 'musica', precio: 90000, condicion: 'usado', vendedor: 'v2', desc: 'Sonido limpio, cuerdas nuevas. Incluye funda acolchada.', imagenes: ['guit.jpg', 'guitarra ibanez.jpg'] },
    { titulo: 'pesas  20kg', categoria: 'deportes', precio: 38990, condicion: 'nuevo', vendedor: 'v3', desc: ' ideal para entrenar en casa.', imagenes: ['pesa.jpg'] },
    { titulo: 'Canon Sx50hs', categoria: 'tecnologia', precio: 140000, condicion: 'usado', vendedor: 'v4', desc: 'Pocas tomas, sensor limpio. Incluye correa, cargador y bolso.', imagenes: ['ra.jpg', 'ri.jpg', 'cama.jpg'] },
    { titulo: 'Mesa de comedor madera maciza 8 puestos', categoria: 'hogar', precio: 165000, condicion: 'usado', vendedor: 'v5', desc: 'Madera de roble, muy buen estado. Las sillas no están incluidas.', imagenes: ['mesa.jpg'] },
    { titulo: 'Casco moto integral talla M', categoria: 'vehiculos', precio: 42000, condicion: 'nuevo', vendedor: 'v1', desc: 'Certificado, ventilación interna, visera anti-rayones. Color negro mate.', imagenes: ['casco.jpg','cascointe.jpg'] },
    { titulo: 'Skate completo profesional', categoria: 'deportes', precio: 49990, condicion: 'nuevo', vendedor: 'v2', desc: 'Tabla de arce de 8 capas, truck de aluminio, ruedas de 52mm.', imagenes: ['skat.jpg', 'sk.jpg', 's.jpg'] },
    { titulo: 'Colección de vinilos rock clásico (12 discos)', categoria: 'hobbies', precio: 60000, condicion: 'usado', vendedor: 'v3', desc: 'Buen estado de conservación, incluye Queen, Pink Floyd y The Beatles.', imagenes: ['vini.jpg'] },
    { titulo: 'Chaqueta de cuero talla m-s', categoria: 'moda', precio: 40000, condicion: 'usado', vendedor: 'v4', desc: 'Poco uso, cuero suave, forro interior en buen estado.', imagenes: ['cha.jpg'] },
    { titulo: 'Parlante Bluetooth JBL Charge 5', categoria: 'tecnologia', precio: 95000, condicion: 'nuevo', vendedor: 'v5', desc: 'Sellado, garantía vigente. Resistente al agua IP67.', imagenes: ['jbl.jpg'] },
    { titulo: 'Caña de pescar + carrete combo', categoria: 'hobbies', precio: 38000, condicion: 'usado', vendedor: 'v1', desc: 'Set completo, usado en pocas salidas. Ideal para pesca de orilla.', imagenes: ['c.jpg', 'ca.jpg', 'cañ.jpg'] },
  ];

  const PRODUCTOS = PRODUCTOS_BASE.map((p, i) => {
    const id = `p${i + 1}`;
    return {
      id,
      titulo: p.titulo,
      categoria: p.categoria,
      precio: p.precio,
      condicion: p.condicion,
      vendedorId: p.vendedor,
      descripcion: p.desc,
      ubicacion: UBICACIONES[i % UBICACIONES.length],
      imagenes: (p.imagenes && p.imagenes.length) ? p.imagenes.map(resolverImagen) : imagenesParaProducto(id, 3),
      rating: (3.6 + ((i * 7) % 14) / 10).toFixed(1) * 1,
      destacado: i < 4,
      fechaPublicacion: new Date(Date.now() - i * 86400000 * 1.4).toISOString(),
    };
  });

  const RESENAS = {
    p1: [
      { autor: 'Pablo M.', rating: 5, texto: 'Tal cual la descripción, llegó rapidísimo. Muy buena atención.', fecha: '2026-04-12' },
      { autor: 'Ignacia T.', rating: 4, texto: 'Buen estado general, un par de rayones menores que no se mencionaron.', fecha: '2026-03-02' },
    ],
    p3: [
      { autor: 'Benjamín R.', rating: 5, texto: 'Excelente vendedor, todo funcionando perfecto.', fecha: '2026-05-01' },
    ],
  };

  /* ------------------------------------------------------------------ */
  /* "Base de datos" local para productos publicados desde esta app      */
  /* (se guardan en localStorage para que el flujo de publicar se vea     */
  /* completo incluso sin backend conectado todavía)                     */
  /* ------------------------------------------------------------------ */

  const LS_KEYS = {
    productosUsuario: 'marketgo_productos_usuario',
    usuarioActual: 'marketgo_usuario_actual',
    usuariosRegistrados: 'marketgo_usuarios_registrados',
  };

  function leerLS(key, porDefecto) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : porDefecto;
    } catch (e) {
      return porDefecto;
    }
  }

  function guardarLS(key, valor) {
    localStorage.setItem(key, JSON.stringify(valor));
  }

  function obtenerProductosUsuario() {
    return leerLS(LS_KEYS.productosUsuario, []);
  }

  function todosLosProductos() {
    return [...obtenerProductosUsuario(), ...PRODUCTOS];
  }

  function simular(valor, ms = LATENCIA_SIMULADA) {
    return new Promise((resolve) => setTimeout(() => resolve(valor), ms));
  }

  /* ------------------------------------------------------------------ */
  /* API pública del módulo (lo que usan home.js, detalle.js, etc.)      */
  /* ------------------------------------------------------------------ */

  const api = {

    async getCategorias() {
      // 🔌 CONEXIÓN FUTURA:
      // const res = await fetch(`${API_BASE_URL}/categorias/`);
      // return await res.json();
      return simular(CATEGORIAS, 100);
    },

    async getProductos(filtros = {}) {
      // 🔌 CONEXIÓN FUTURA:
      // const params = new URLSearchParams(filtros);
      // const res = await fetch(`${API_BASE_URL}/productos/?${params}`);
      // if (!res.ok) throw new Error('Error al obtener productos');
      // return await res.json();

      let resultado = todosLosProductos();

      if (filtros.busqueda) {
        const q = filtros.busqueda.toLowerCase();
        resultado = resultado.filter((p) => p.titulo.toLowerCase().includes(q));
      }
      if (filtros.categoria) {
        resultado = resultado.filter((p) => p.categoria === filtros.categoria);
      }
      if (filtros.orden === 'precio-asc') resultado = [...resultado].sort((a, b) => a.precio - b.precio);
      if (filtros.orden === 'precio-desc') resultado = [...resultado].sort((a, b) => b.precio - a.precio);
      if (filtros.orden === 'rating') resultado = [...resultado].sort((a, b) => b.rating - a.rating);
      if (filtros.orden === 'recientes' || !filtros.orden) {
        resultado = [...resultado].sort((a, b) => new Date(b.fechaPublicacion) - new Date(a.fechaPublicacion));
      }

      return simular(resultado);
    },

    async getProductoPorId(id) {
      // 🔌 CONEXIÓN FUTURA:
      // const res = await fetch(`${API_BASE_URL}/productos/${id}/`);
      // if (!res.ok) return null;
      // return await res.json();
      const producto = todosLosProductos().find((p) => p.id === id) || null;
      return simular(producto);
    },

    async getProductosRelacionados(producto, limite = 4) {
      // 🔌 CONEXIÓN FUTURA:
      // const res = await fetch(`${API_BASE_URL}/productos/?categoria=${producto.categoria}&excluir=${producto.id}`);
      // return await res.json();
      const relacionados = todosLosProductos()
        .filter((p) => p.categoria === producto.categoria && p.id !== producto.id)
        .slice(0, limite);
      return simular(relacionados, 150);
    },

    async getVendedor(vendedorId) {
      // 🔌 CONEXIÓN FUTURA:
      // const res = await fetch(`${API_BASE_URL}/usuarios/${vendedorId}/`);
      // return await res.json();
      const usuarios = leerLS(LS_KEYS.usuariosRegistrados, []);
      const usuarioRegistrado = usuarios.find((u) => u.id === vendedorId);
      const vendedor = usuarioRegistrado || VENDEDORES.find((v) => v.id === vendedorId);
      return simular(vendedor || null, 100);
    },

    async getResenas(productoId) {
      // 🔌 CONEXIÓN FUTURA:
      // const res = await fetch(`${API_BASE_URL}/productos/${productoId}/evaluaciones/`);
      // return await res.json();
      return simular(RESENAS[productoId] || [], 150);
    },

    async crearProducto(datos) {
      // 🔌 CONEXIÓN FUTURA (con imágenes habría que usar FormData en vez de JSON):
      // const res = await fetch(`${API_BASE_URL}/productos/`, {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //     'Authorization': `Bearer ${MarketGo.auth.getToken()}`,
      //   },
      //   body: JSON.stringify(datos),
      // });
      // if (!res.ok) throw new Error('No se pudo publicar el producto');
      // return await res.json();

      const usuario = api.auth.getUsuarioActual();
      const nuevo = {
        id: `local-${Date.now()}`,
        titulo: datos.titulo,
        categoria: datos.categoria,
        precio: datos.precio,
        condicion: datos.condicion,
        vendedorId: usuario ? usuario.id : 'v1',
        descripcion: datos.descripcion,
        ubicacion: datos.ubicacion,
        imagenes: datos.imagenes && datos.imagenes.length ? datos.imagenes : imagenesParaProducto('nuevo', 1),
        rating: 0,
        destacado: false,
        fechaPublicacion: new Date().toISOString(),
      };
      const actuales = obtenerProductosUsuario();
      actuales.unshift(nuevo);
      guardarLS(LS_KEYS.productosUsuario, actuales);
      return simular(nuevo, 400);
    },

    /* ---------------------------------------------------------------- */
    /* Autenticación simulada                                            */
    /* Cuando exista el backend, esto se reemplaza por login real        */
    /* (ej. JWT con djangorestframework-simplejwt) guardando el token    */
    /* en lugar del objeto de usuario completo.                          */
    /* ---------------------------------------------------------------- */
    auth: {
      async login(email, password) {
        // 🔌 CONEXIÓN FUTURA:
        // const res = await fetch(`${API_BASE_URL}/auth/login/`, {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify({ email, password }),
        // });
        // if (!res.ok) throw new Error('Credenciales incorrectas');
        // const data = await res.json(); // { token, usuario }
        // localStorage.setItem('marketgo_token', data.token);
        // guardarLS(LS_KEYS.usuarioActual, data.usuario);
        // return data.usuario;

        const usuarios = leerLS(LS_KEYS.usuariosRegistrados, []);
        const cuentaDemo = { id: 'v1', nombre: 'Javiera Soto', email: 'demo@marketgo.cl', password: 'demo1234' };
        const todos = [cuentaDemo, ...usuarios];
        const encontrado = todos.find((u) => u.email === email && u.password === password);

        await simular(null, 400);
        if (!encontrado) {
          throw new Error('Correo o contraseña incorrectos. Prueba con demo@marketgo.cl / demo1234');
        }
        const sesion = { id: encontrado.id, nombre: encontrado.nombre, email: encontrado.email };
        guardarLS(LS_KEYS.usuarioActual, sesion);
        return sesion;
      },

      async registrar(nombre, email, password) {
        // 🔌 CONEXIÓN FUTURA:
        // const res = await fetch(`${API_BASE_URL}/auth/registro/`, {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify({ nombre, email, password }),
        // });
        // if (!res.ok) throw new Error('No se pudo crear la cuenta');
        // const data = await res.json();
        // return data.usuario;

        const usuarios = leerLS(LS_KEYS.usuariosRegistrados, []);
        if (usuarios.some((u) => u.email === email)) {
          await simular(null, 300);
          throw new Error('Ya existe una cuenta con ese correo.');
        }
        const nuevoUsuario = { id: `u-${Date.now()}`, nombre, email, password, rating: 0, reviews: 0, miembroDesde: new Date().getFullYear() };
        usuarios.push(nuevoUsuario);
        guardarLS(LS_KEYS.usuariosRegistrados, usuarios);

        const sesion = { id: nuevoUsuario.id, nombre: nuevoUsuario.nombre, email: nuevoUsuario.email };
        guardarLS(LS_KEYS.usuarioActual, sesion);
        await simular(null, 300);
        return sesion;
      },

      getUsuarioActual() {
        return leerLS(LS_KEYS.usuarioActual, null);
      },

      cerrarSesion() {
        localStorage.removeItem(LS_KEYS.usuarioActual);
      },
    },
  };

  MarketGo.api = api;
  MarketGo.auth = api.auth;
}(window.MarketGo));