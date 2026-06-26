/* ==========================================================================
   MARKETGO — home.js (lógica de index.html, conectado a Supabase)
   ========================================================================== */

import { supabase } from '../supabase.js';

(function () {
  'use strict';

  const PAGINA = 8; // productos visibles por "página"
  let categoriaActiva = '';
  let textoBusqueda = '';
  let pagina = 1;

  const CATEGORIAS = ['Tecnología', 'Servicios', 'Deportes', 'Educación', 'Hogar', 'Moda', 'Otros'];
  const IMAGEN_PLACEHOLDER = 'https://placehold.co/400x300?text=Sin+foto';

  const gridDestacados = document.getElementById('grid-destacados');
  const gridProductos = document.getElementById('grid-productos');
  const chipRow = document.getElementById('chip-row');
  const selectOrden = document.getElementById('select-orden');
  const btnCargarMas = document.getElementById('btn-cargar-mas');
  const inputBusqueda = document.getElementById('input-busqueda-hero');
  const formBusqueda = document.getElementById('form-busqueda-hero');

  function obtenerUsuarioActual() {
    const raw = sessionStorage.getItem('usuarioActual');
    return raw ? JSON.parse(raw) : null;
  }

  function notificar(mensaje, tipo) {
    if (window.MarketGo && typeof window.MarketGo.toast === 'function') {
      window.MarketGo.toast(mensaje, tipo);
    } else {
      alert(mensaje);
    }
  }

  function tarjetaSkeleton() {
    return `
      <div class="product-card">
        <div class="skeleton" style="aspect-ratio:4/3;"></div>
        <div class="product-card__body">
          <div class="skeleton" style="height:14px; width:80%; border-radius:4px;"></div>
          <div class="skeleton" style="height:20px; width:50%; border-radius:4px;"></div>
        </div>
      </div>
    `;
  }

  function formatoCLP(valor) {
    if (window.MarketGo && typeof window.MarketGo.formatoCLP === 'function') {
      return window.MarketGo.formatoCLP(valor);
    }
    return '$' + Number(valor).toLocaleString('es-CL');
  }

  function iconoPin() {
    return (window.MarketGo && window.MarketGo.icons && window.MarketGo.icons.pin) || '';
  }

  function renderRating(rating) {
    if (window.MarketGo && typeof window.MarketGo.renderRating === 'function') {
      return window.MarketGo.renderRating(rating || 0, true);
    }
    return '';
  }

  function tarjetaProducto(p, usuarioActual) {
    const condicion = p.condicion || 'usado';
    const condicionLabel = condicion === 'nuevo' ? 'Nuevo' : 'Usado';
    const imagen = (Array.isArray(p.imagenes) && p.imagenes.length) ? p.imagenes[0] : IMAGEN_PLACEHOLDER;
    const esMia = usuarioActual && usuarioActual.user_id === p.user_id;

    return `
      <div class="product-card-wrap" style="position:relative;">
        <a class="product-card" href="detalle.html?id=${encodeURIComponent(p.pub_id)}">
          <div class="product-card__media">
            <img src="${imagen}" alt="${p.titulo}" loading="lazy">
            <span class="sello sello--sm product-card__sello sello--${condicion === 'nuevo' ? 'emerald' : ''}" aria-hidden="true">
              <span>${condicionLabel}</span>
            </span>
          </div>
          <div class="product-card__body">
            <div class="product-card__title">${p.titulo}</div>
            ${renderRating(0)}
            <div class="product-card__price">${formatoCLP(p.precio)}</div>
            <div class="product-card__meta">
              <span class="product-card__location">${iconoPin()}${p.ubicacion}</span>
            </div>
          </div>
        </a>
        ${esMia ? `
          <div style="position:absolute; top:8px; right:8px; display:flex; gap:6px;">
            <a href="publicar.html?id=${p.pub_id}" class="btn btn--ghost btn--sm"
              style="background:rgba(0,0,0,0.6); color:white;">
              Editar
            </a>
            <button type="button" class="btn btn--ghost btn--sm btn-borrar-pub" data-id="${p.pub_id}"
              style="background:rgba(0,0,0,0.6); color:white;">
              Eliminar
            </button>
          </div>
        ` : ''}
      </div>
    `;
  }

  function estadoVacio() {
    return `
      <div class="empty-state" style="grid-column: 1/-1;">
        <span class="sello sello--ghost"><span>Sin<br>resultados</span></span>
        <h3 class="empty-state__title">No encontramos productos</h3>
        <p class="empty-state__text">Prueba con otra palabra o quita los filtros de categoría.</p>
      </div>
    `;
  }

  async function obtenerProductos({ busqueda = '', categoria = '', orden = '' } = {}) {
    let query = supabase.from('publicacion').select('*');

    if (busqueda) {
      query = query.ilike('titulo', `%${busqueda}%`);
    }
    if (categoria) {
      query = query.eq('categoria', categoria);
    }

    if (orden === 'precio-asc') {
      query = query.order('precio', { ascending: true });
    } else if (orden === 'precio-desc') {
      query = query.order('precio', { ascending: false });
    } else {
      query = query.order('fecha_pub', { ascending: false });
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error al obtener productos:', error.message);
      return [];
    }
    return data || [];
  }

  async function eliminarPublicacion(pubId) {
    const confirmar = confirm('¿Seguro que quieres eliminar esta publicación? Esta acción no se puede deshacer.');
    if (!confirmar) return;

    const { error } = await supabase.from('publicacion').delete().eq('pub_id', pubId);
    if (error) {
      notificar('No se pudo eliminar: ' + error.message, 'error');
      return;
    }
    notificar('Publicación eliminada.', 'success');
    renderDestacados();
    renderGrid();
  }

  function activarBotonesAccion() {
    document.querySelectorAll('.btn-borrar-pub').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        eliminarPublicacion(btn.dataset.id);
      });
    });
    // Los links de "Editar" son <a> normales, pero detenemos la propagación
    // para que no se dispare también el click de la tarjeta completa.
    document.querySelectorAll('.product-card-wrap a.btn').forEach((link) => {
      link.addEventListener('click', (e) => e.stopPropagation());
    });
  }

  async function renderDestacados() {
    gridDestacados.innerHTML = Array(4).fill(tarjetaSkeleton()).join('');
    const usuarioActual = obtenerUsuarioActual();
    const productos = await obtenerProductos({ orden: 'recientes' });
    const destacados = productos.slice(0, 4);
    gridDestacados.innerHTML = destacados.length
      ? destacados.map((p) => tarjetaProducto(p, usuarioActual)).join('')
      : '<p class="text-muted">Aún no hay productos destacados.</p>';
    activarBotonesAccion();
  }

  function renderChips() {
    chipRow.innerHTML = [{ id: '', nombre: 'Todas' }, ...CATEGORIAS.map((c) => ({ id: c, nombre: c }))]
      .map((c) => `
        <li>
          <button class="chip${categoriaActiva === c.id ? ' is-active' : ''}" data-categoria="${c.id}">
            <span class="chip__dot"></span>${c.nombre}
          </button>
        </li>
      `).join('');

    chipRow.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        categoriaActiva = btn.dataset.categoria;
        pagina = 1;
        chipRow.querySelectorAll('.chip').forEach((b) => b.classList.toggle('is-active', b === btn));
        renderGrid();
      });
    });
  }

  async function renderGrid() {
    gridProductos.innerHTML = Array(8).fill(tarjetaSkeleton()).join('');
    btnCargarMas.hidden = true;

    const usuarioActual = obtenerUsuarioActual();
    const productos = await obtenerProductos({
      busqueda: textoBusqueda,
      categoria: categoriaActiva,
      orden: selectOrden.value,
    });

    if (!productos.length) {
      gridProductos.innerHTML = estadoVacio();
      return;
    }

    const visibles = productos.slice(0, pagina * PAGINA);
    gridProductos.innerHTML = visibles.map((p) => tarjetaProducto(p, usuarioActual)).join('');
    btnCargarMas.hidden = visibles.length >= productos.length;
    activarBotonesAccion();
  }

  formBusqueda.addEventListener('submit', (e) => {
    e.preventDefault();
    textoBusqueda = inputBusqueda.value.trim();
    pagina = 1;
    window.scrollTo({ top: gridProductos.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' });
    renderGrid();
  });

  selectOrden.addEventListener('change', () => { pagina = 1; renderGrid(); });
  btnCargarMas.addEventListener('click', () => { pagina += 1; renderGrid(); });

  const params = new URLSearchParams(window.location.search);
  if (params.get('buscar')) {
    textoBusqueda = params.get('buscar');
    inputBusqueda.value = textoBusqueda;
  }
  if (params.get('categoria')) {
    categoriaActiva = params.get('categoria');
  }

  if (window.MarketGo && typeof window.MarketGo.montarLayout === 'function') {
    window.MarketGo.montarLayout('inicio');
  }
  renderDestacados();
  renderChips();
  renderGrid();
}());