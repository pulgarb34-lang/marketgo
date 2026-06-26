/* ==========================================================================
   MARKETGO — detalle.js (lógica de detalle.html, conectado a Supabase)
   ========================================================================== */

import { supabase } from '../supabase.js';

(function () {
  'use strict';

  const contenido = document.getElementById('contenido-detalle');
  const breadcrumb = document.getElementById('breadcrumb');

  function obtenerUsuarioActual() {
    const raw = sessionStorage.getItem('usuarioActual');
    return raw ? JSON.parse(raw) : null;
  }

  function formatoCLP(valor) {
    if (window.MarketGo && typeof window.MarketGo.formatoCLP === 'function') {
      return window.MarketGo.formatoCLP(valor);
    }
    return '$' + Number(valor).toLocaleString('es-CL');
  }

  function renderRating(rating, conTexto) {
    if (window.MarketGo && typeof window.MarketGo.renderRating === 'function') {
      return window.MarketGo.renderRating(rating || 0, conTexto);
    }
    return '';
  }

  function iconoPin() {
    return (window.MarketGo && window.MarketGo.icons && window.MarketGo.icons.pin) || '';
  }

  function iconoHeart() {
    return (window.MarketGo && window.MarketGo.icons && window.MarketGo.icons.heart) || '♡';
  }

  function iniciales(nombre) {
    if (window.MarketGo && typeof window.MarketGo.iniciales === 'function') {
      return window.MarketGo.iniciales(nombre);
    }
    return (nombre || '').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  }

  function notificar(mensaje, tipo) {
    if (window.MarketGo && typeof window.MarketGo.toast === 'function') {
      window.MarketGo.toast(mensaje, tipo);
    } else {
      alert(mensaje);
    }
  }

  const IMAGEN_PLACEHOLDER = 'https://placehold.co/600x450?text=Sin+foto';

  function imagenesDe(producto) {
    return (Array.isArray(producto.imagenes) && producto.imagenes.length) ? producto.imagenes : [IMAGEN_PLACEHOLDER];
  }

  function noEncontrado() {
    contenido.innerHTML = `
      <div class="empty-state">
        <span class="sello sello--ghost"><span>404</span></span>
        <h2 class="empty-state__title">No encontramos este producto</h2>
        <p class="empty-state__text">Puede que ya se haya vendido o que el enlace esté incompleto.</p>
        <a href="index.html" class="btn btn--primary">Volver al inicio</a>
      </div>
    `;
  }

  function tarjetaRelacionada(p) {
    const imagen = imagenesDe(p)[0];
    return `
      <a class="product-card" href="detalle.html?id=${encodeURIComponent(p.pub_id)}">
        <div class="product-card__media">
          <img src="${imagen}" alt="${p.titulo}" loading="lazy">
        </div>
        <div class="product-card__body">
          <div class="product-card__title">${p.titulo}</div>
          <div class="product-card__price">${formatoCLP(p.precio)}</div>
        </div>
      </a>
    `;
  }

  function tarjetaResena(r) {
    const fecha = r.fecha_eval ? new Date(r.fecha_eval).toLocaleDateString('es-CL') : '';
    return `
      <div class="review-card">
        <div class="review-card__head">
          <span class="review-card__author">${r.autorNombre || 'Usuario'}</span>
          <span class="review-card__date">${fecha}</span>
        </div>
        ${renderRating(r.calificacion)}
        <p class="review-card__text" style="margin-top:6px;">${r.comentario || ''}</p>
      </div>
    `;
  }

  // --- Funciones de datos contra Supabase ---

  async function getProductoPorId(id) {
    const { data, error } = await supabase
      .from('publicacion')
      .select('*')
      .eq('pub_id', id)
      .single();
    if (error) return null;
    return data;
  }

  async function getVendedor(userId) {
    if (!userId) return null;
    const { data, error } = await supabase
      .from('usuario')
      .select('user_id, nombre, email, telefono')
      .eq('user_id', userId)
      .single();
    if (error) return null;
    return data;
  }

  async function getResenas(pubId) {
    const { data, error } = await supabase
      .from('evaluacion')
      .select('*')
      .eq('pub_id', pubId)
      .order('fecha_eval', { ascending: false });
    if (error || !data) return [];

    const idsEvaluadores = [...new Set(data.map((r) => r.evaluador_id))];
    let nombres = {};
    if (idsEvaluadores.length) {
      const { data: usuarios } = await supabase
        .from('usuario')
        .select('user_id, nombre')
        .in('user_id', idsEvaluadores);
      (usuarios || []).forEach((u) => { nombres[u.user_id] = u.nombre; });
    }

    return data.map((r) => ({ ...r, autorNombre: nombres[r.evaluador_id] }));
  }

  async function getProductosRelacionados(producto) {
    const { data, error } = await supabase
      .from('publicacion')
      .select('*')
      .eq('categoria', producto.categoria)
      .neq('pub_id', producto.pub_id)
      .limit(4);
    if (error) return [];
    return data || [];
  }

  function formularioResena(producto, usuario) {
    if (!usuario) {
      return `<p class="text-muted">Debes <a href="login.html">iniciar sesión</a> para dejar una evaluación.</p>`;
    }
    if (usuario.user_id === producto.user_id) {
      return ''; // no te puedes evaluar a ti mismo
    }
    return `
      <form id="form-resena" class="review-form" style="margin-top: var(--sp-3);">
        <div class="field" id="campo-resena-rating">
          <label class="field__label">Tu calificación</label>
          <div class="radio-row">
            ${[1, 2, 3, 4, 5].map((n) => `
              <label class="radio-pill"><input type="radio" name="resena-rating" value="${n}"> ${n}</label>
            `).join('')}
          </div>
          <span class="field__error">Selecciona una calificación.</span>
        </div>
        <div class="field" id="campo-resena-comentario">
          <label class="field__label" for="resena-comentario">Comentario</label>
          <textarea class="textarea" id="resena-comentario" placeholder="Cuenta tu experiencia con este producto o vendedor..."></textarea>
          <span class="field__error">Escribe un comentario.</span>
        </div>
        <button class="btn btn--primary" type="submit">Publicar evaluación</button>
      </form>
    `;
  }

  async function render() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) { noEncontrado(); return; }

    const producto = await getProductoPorId(id);
    if (!producto) { noEncontrado(); return; }

    document.title = `${producto.titulo} — MarketGo`;

    const nombreCategoria = producto.categoria || 'Sin categoría';
    breadcrumb.innerHTML = `
      <a href="index.html">Inicio</a> /
      <a href="index.html?categoria=${encodeURIComponent(producto.categoria || '')}">${nombreCategoria}</a> /
      <span>${producto.titulo}</span>
    `;

    const [vendedor, resenas, relacionados] = await Promise.all([
      getVendedor(producto.user_id),
      getResenas(producto.pub_id),
      getProductosRelacionados(producto),
    ]);

    const imagenes = imagenesDe(producto);
    const condicion = producto.condicion || 'usado';
    const usuarioActual = obtenerUsuarioActual();

    contenido.innerHTML = `
      <div class="detail-grid">
        <div class="gallery">
          <div class="gallery__main"><img id="img-principal" src="${imagenes[0]}" alt="${producto.titulo}"></div>
          <div class="gallery__thumbs" id="gallery-thumbs">
            ${imagenes.map((src, i) => `
              <button class="gallery__thumb${i === 0 ? ' is-active' : ''}" data-src="${src}" aria-label="Ver imagen ${i + 1}">
                <img src="${src}" alt="">
              </button>
            `).join('')}
          </div>
        </div>

        <div class="detail-info">
          <span class="badge detail-info__category">${nombreCategoria}</span>
          <h1 class="detail-info__title">${producto.titulo}</h1>
          <div class="detail-info__price">${formatoCLP(producto.precio)}</div>
          <div class="detail-info__badges">
            <span class="badge badge--${condicion}">${condicion === 'nuevo' ? 'Nuevo' : 'Usado'}</span>
            ${renderRating(0, true)}
          </div>
          <div class="detail-info__location">${iconoPin()}${producto.ubicacion || ''}</div>

          <div class="detail-info__actions">
            <button class="btn btn--primary" id="btn-contactar">Contactar al vendedor</button>
            <button class="btn btn--outline btn--icon" id="btn-guardar" aria-label="Guardar producto">${iconoHeart()}</button>
          </div>

          ${vendedor ? `
            <div class="seller-card">
              <span class="seller-card__avatar">${iniciales(vendedor.nombre)}</span>
              <div>
                <div class="seller-card__name">${vendedor.nombre}</div>
                ${renderRating(0, true)}
              </div>
            </div>
          ` : ''}
        </div>
      </div>

      <section class="section--tight detail-description">
        <h2>Descripción</h2>
        <p>${producto.descripcion || ''}</p>
      </section>

      <section class="section--tight reviews">
        <h2>Evaluaciones</h2>
        <div id="lista-resenas">
          ${resenas.length ? resenas.map(tarjetaResena).join('') : '<p class="text-muted">Este producto todavía no tiene evaluaciones.</p>'}
        </div>
        <div id="resena-form-wrap">
          ${formularioResena(producto, usuarioActual)}
        </div>
      </section>

      ${relacionados.length ? `
        <section class="section related">
          <h2>También te puede interesar</h2>
          <div class="product-grid">${relacionados.map(tarjetaRelacionada).join('')}</div>
        </section>
      ` : ''}
    `;

    document.querySelectorAll('.gallery__thumb').forEach((thumb) => {
      thumb.addEventListener('click', () => {
        document.getElementById('img-principal').src = thumb.dataset.src;
        document.querySelectorAll('.gallery__thumb').forEach((t) => t.classList.toggle('is-active', t === thumb));
      });
    });

    document.getElementById('btn-contactar').addEventListener('click', () => {
      if (!usuarioActual) {
        notificar('Debes iniciar sesión para contactar al vendedor.', 'error');
        window.location.href = 'login.html';
        return;
      }
      if (usuarioActual.user_id === producto.user_id) {
        notificar('No puedes contactarte a ti mismo.', 'error');
        return;
      }
      window.location.href = `mensajes.html?con=${encodeURIComponent(producto.user_id)}`;
    });
    document.getElementById('btn-guardar').addEventListener('click', (e) => {
      e.currentTarget.style.color = 'var(--accent-gold-bright)';
      notificar('Producto guardado en tus favoritos.');
    });

    // --- Envío del formulario de evaluación ---
    const formResena = document.getElementById('form-resena');
    if (formResena) {
      formResena.addEventListener('submit', async (e) => {
        e.preventDefault();

        const ratingInput = formResena.querySelector('input[name="resena-rating"]:checked');
        const comentario = document.getElementById('resena-comentario').value.trim();

        const ratingOk = !!ratingInput;
        const comentarioOk = comentario.length > 0;
        document.getElementById('campo-resena-rating').classList.toggle('has-error', !ratingOk);
        document.getElementById('campo-resena-comentario').classList.toggle('has-error', !comentarioOk);
        if (!ratingOk || !comentarioOk) return;

        const boton = formResena.querySelector('button[type="submit"]');
        boton.disabled = true;
        boton.textContent = 'Publicando...';

        const { error } = await supabase
          .from('evaluacion')
          .insert([{
            evaluador_id: usuarioActual.user_id,
            evaluado_id: producto.user_id,
            pub_id: producto.pub_id,
            calificacion: Number(ratingInput.value),
            comentario,
            fecha_eval: new Date().toISOString()
          }]);

        if (error) {
          notificar('No se pudo publicar tu evaluación: ' + error.message, 'error');
          boton.disabled = false;
          boton.textContent = 'Publicar evaluación';
          return;
        }

        notificar('¡Gracias por tu evaluación!', 'success');
        render(); // recarga todo para mostrar la nueva reseña
      });
    }
  }

  if (window.MarketGo && typeof window.MarketGo.montarLayout === 'function') {
    window.MarketGo.montarLayout('');
  }
  render();
}());