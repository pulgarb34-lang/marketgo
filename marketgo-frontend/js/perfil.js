/* ==========================================================================
   MARKETGO — perfil.js (lógica de perfil.html, conectado a Supabase)
   ========================================================================== */

import { supabase } from '../supabase.js';

(function () {
  'use strict';

  const contenido = document.getElementById('contenido-perfil');
  const IMAGEN_PLACEHOLDER = 'https://placehold.co/400x300?text=Sin+foto';

  function obtenerUsuarioActual() {
    const raw = sessionStorage.getItem('usuarioActual');
    return raw ? JSON.parse(raw) : null;
  }

  function guardarUsuarioActual(usuario) {
    sessionStorage.setItem('usuarioActual', JSON.stringify(usuario));
  }

  function notificar(mensaje, tipo) {
    if (window.MarketGo && typeof window.MarketGo.toast === 'function') {
      window.MarketGo.toast(mensaje, tipo);
    } else {
      alert(mensaje);
    }
  }

  function formatoCLP(valor) {
    if (window.MarketGo && typeof window.MarketGo.formatoCLP === 'function') {
      return window.MarketGo.formatoCLP(valor);
    }
    return '$' + Number(valor).toLocaleString('es-CL');
  }

  function iniciales(nombre) {
    if (window.MarketGo && typeof window.MarketGo.iniciales === 'function') {
      return window.MarketGo.iniciales(nombre);
    }
    return (nombre || '').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  }

  function vistaSinSesion() {
    contenido.innerHTML = `
      <div class="auth-guard">
        <span class="sello"><span>Inicia<br>sesión</span></span>
        <h2 class="auth-guard__title">Debes iniciar sesión para ver tu perfil</h2>
        <a href="login.html" class="btn btn--primary">Iniciar sesión</a>
      </div>
    `;
  }

  async function obtenerMisPublicaciones(userId) {
    const { data, error } = await supabase
      .from('publicacion')
      .select('*')
      .eq('user_id', userId)
      .order('fecha_pub', { ascending: false });
    if (error) return [];
    return data || [];
  }

  function tarjetaMiProducto(p) {
    const imagen = (Array.isArray(p.imagenes) && p.imagenes.length) ? p.imagenes[0] : IMAGEN_PLACEHOLDER;
    return `
      <div class="product-card-wrap" style="position:relative;">
        <a class="product-card" href="detalle.html?id=${encodeURIComponent(p.pub_id)}">
          <div class="product-card__media">
            <img src="${imagen}" alt="${p.titulo}" loading="lazy">
          </div>
          <div class="product-card__body">
            <div class="product-card__title">${p.titulo}</div>
            <div class="product-card__price">${formatoCLP(p.precio)}</div>
          </div>
        </a>
        <div style="position:absolute; top:8px; right:8px; display:flex; gap:6px;">
          <a href="publicar.html?id=${p.pub_id}" class="btn btn--ghost btn--sm" style="background:rgba(0,0,0,0.6); color:white;">Editar</a>
          <button type="button" class="btn btn--ghost btn--sm btn-borrar-pub" data-id="${p.pub_id}" style="background:rgba(0,0,0,0.6); color:white;">Eliminar</button>
        </div>
      </div>
    `;
  }

  async function eliminarPublicacion(usuario, pubId) {
    const confirmar = confirm('¿Seguro que quieres eliminar esta publicación? Esta acción no se puede deshacer.');
    if (!confirmar) return;

    const { error } = await supabase.from('publicacion').delete().eq('pub_id', pubId);
    if (error) {
      notificar('No se pudo eliminar: ' + error.message, 'error');
      return;
    }
    notificar('Publicación eliminada.', 'success');
    render(usuario);
  }

  function activarBotonesBorrar(usuario) {
    document.querySelectorAll('.btn-borrar-pub').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        eliminarPublicacion(usuario, btn.dataset.id);
      });
    });
    document.querySelectorAll('.product-card-wrap a.btn').forEach((link) => {
      link.addEventListener('click', (e) => e.stopPropagation());
    });
  }

  async function render(usuario) {
    const publicaciones = await obtenerMisPublicaciones(usuario.user_id);

    contenido.innerHTML = `
      <div class="publish-header">
        <h1 class="publish-header__title font-display">Mi perfil</h1>
        <p class="publish-header__text">Administra tus datos y tus publicaciones.</p>
      </div>

      <div class="form-section" style="display:flex; gap:1rem; align-items:center; margin-bottom: var(--sp-4, 1.5rem);">
        <span class="navbar__avatar" style="width:56px; height:56px; font-size:1.3rem;">${iniciales(usuario.nombre)}</span>
        <div>
          <div style="font-weight:600; font-size:1.1rem;">${usuario.nombre}</div>
          <div class="text-muted">${usuario.email}</div>
        </div>
      </div>

      <form class="publish-form" id="form-perfil" novalidate style="margin-bottom: var(--sp-6, 2.5rem);">
        <div class="form-section">
          <span class="eyebrow form-section__eyebrow">Datos personales</span>
          <h2 class="form-section__title">Tu información</h2>

          <div class="field" id="campo-perfil-nombre">
            <label class="field__label" for="perfil-nombre">Nombre completo</label>
            <input class="input" type="text" id="perfil-nombre" value="${usuario.nombre || ''}" required>
            <span class="field__error">Ingresa tu nombre.</span>
          </div>

          <div class="field" id="campo-perfil-email">
            <label class="field__label" for="perfil-email">Correo electrónico</label>
            <input class="input" type="email" id="perfil-email" value="${usuario.email || ''}" disabled style="opacity:0.6;">
            <span class="field__hint">El correo no se puede cambiar.</span>
          </div>

          <div class="field" id="campo-perfil-telefono">
            <label class="field__label" for="perfil-telefono">Teléfono</label>
            <input class="input" type="tel" id="perfil-telefono" value="${usuario.telefono || ''}" placeholder="9 1234 5678">
          </div>

          <button class="btn btn--primary" type="submit">Guardar cambios</button>
        </div>
      </form>

      <section class="section--tight">
        <h2>Mis publicaciones</h2>
        <div class="product-grid" id="grid-mis-publicaciones">
          ${publicaciones.length ? publicaciones.map(tarjetaMiProducto).join('') : '<p class="text-muted">Todavía no has publicado nada. <a href="publicar.html">Publica tu primer producto</a>.</p>'}
        </div>
      </section>
    `;

    activarBotonesBorrar(usuario);

    document.getElementById('form-perfil').addEventListener('submit', async (e) => {
      e.preventDefault();

      const nombre = document.getElementById('perfil-nombre').value.trim();
      const telefono = document.getElementById('perfil-telefono').value.trim();

      const nombreOk = nombre.length > 1;
      document.getElementById('campo-perfil-nombre').classList.toggle('has-error', !nombreOk);
      if (!nombreOk) return;

      const boton = e.target.querySelector('button[type="submit"]');
      boton.disabled = true;
      boton.textContent = 'Guardando...';

      const { data, error } = await supabase
        .from('usuario')
        .update({ nombre, telefono: telefono || null })
        .eq('user_id', usuario.user_id)
        .select()
        .single();

      boton.disabled = false;
      boton.textContent = 'Guardar cambios';

      if (error) {
        notificar('No se pudo guardar: ' + error.message, 'error');
        return;
      }

      guardarUsuarioActual(data);
      notificar('¡Datos actualizados!', 'success');
      render(data); // refresca la vista con los datos nuevos
    });
  }

  function init() {
    const usuario = obtenerUsuarioActual();
    if (!usuario) { vistaSinSesion(); return; }

    if (window.MarketGo && typeof window.MarketGo.montarLayout === 'function') {
      window.MarketGo.montarLayout('perfil');
    }

    render(usuario);
  }

  init();
}());