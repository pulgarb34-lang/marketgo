/* ==========================================================================
   MARKETGO — components.js
   Componentes y utilidades que se repiten en todas las páginas:
   navbar, footer, toasts, iconos SVG y helpers de formato.
   ========================================================================== */

window.MarketGo = window.MarketGo || {};

(function (MarketGo) {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Iconos SVG (trazo simple, sin librerías externas)                   */
  /* ------------------------------------------------------------------ */
  MarketGo.icons = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3" stroke-linecap="round"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-7-6.1-7-11a7 7 0 1 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M3 12h18M3 18h18" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 5l14 14M19 5L5 19" stroke-linecap="round"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7.5-4.6-9.6-9.3C1 7.4 3 4 6.6 4c2 0 3.5 1.1 4.4 2.6.9-1.5 2.4-2.6 4.4-2.6C19 4 21 7.4 19.6 10.7 17.5 15.4 12 20 12 20z"/></svg>',
  };

  /* ------------------------------------------------------------------ */
  /* Formato                                                             */
  /* ------------------------------------------------------------------ */
  MarketGo.formatoCLP = function (valor) {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(valor);
  };

  MarketGo.iniciales = function (nombre) {
    if (!nombre) return '?';
    return nombre.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  };

  MarketGo.renderRating = function (rating, conValor) {
    rating = Number(rating) || 0;
    const llenos = Math.round(rating);
    let dots = '';
    for (let i = 1; i <= 5; i++) {
      dots += `<span class="rating__dot${i <= llenos ? ' rating__dot--full' : ''}"></span>`;
    }
    return `<span class="rating"><span class="rating__dots">${dots}</span>${conValor ? `<span class="rating__value">${rating.toFixed(1)}</span>` : ''}</span>`;
  };

  /* ------------------------------------------------------------------ */
  /* Toasts                                                              */
  /* ------------------------------------------------------------------ */
  MarketGo.toast = function (mensaje, tipo) {
    let cont = document.querySelector('.toast-container');
    if (!cont) {
      cont = document.createElement('div');
      cont.className = 'toast-container';
      document.body.appendChild(cont);
    }
    const el = document.createElement('div');
    el.className = `toast${tipo ? ` toast--${tipo}` : ''}`;
    el.textContent = mensaje;
    cont.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 200ms ease';
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  };

  /* ------------------------------------------------------------------ */
  /* Navbar                                                              */
  /* ------------------------------------------------------------------ */
  function plantillaNavbar(paginaActual) {
    const usuario = MarketGo.auth.getUsuarioActual();

    const linkActivo = (pagina) => (paginaActual === pagina ? ' style="color: var(--text-primary)"' : '');

    const accionesUsuario = usuario
      ? `
        <a href="publicar.html" class="btn btn--outline btn--sm">Publicar</a>
        <a href="mensajes.html" class="btn btn--outline btn--sm">Mensajes</a>
        <a href="perfil.html" class="navbar__user" style="text-decoration:none; color:inherit;">
          <span class="navbar__avatar">${MarketGo.iniciales(usuario.nombre)}</span>
          <span class="navbar__user-name">${usuario.nombre.split(' ')[0]}</span>
        </a>
        <button class="btn btn--ghost btn--sm" id="btn-cerrar-sesion">Salir</button>
      `
      : `
        <a href="publicar.html" class="btn btn--outline btn--sm">Publicar</a>
        <a href="login.html" class="btn btn--primary btn--sm">Iniciar sesión</a>
      `;

    return `
      <div class="container navbar__inner">
        <a href="index.html" class="navbar__logo">Market<span>Go</span></a>
        <div class="navbar__search" id="navbar-search-wrap">
          <form action="index.html" method="get" role="search">
            ${MarketGo.icons.search}
            <input type="search" name="buscar" placeholder="Buscar productos..." aria-label="Buscar productos" value="${paginaActual === 'inicio' ? '' : ''}">
          </form>
        </div>
        <button class="navbar__menu-toggle" id="navbar-menu-toggle" aria-label="Abrir menú">${MarketGo.icons.menu}</button>
        <div class="navbar__actions is-collapsed" id="navbar-actions">
          ${accionesUsuario}
        </div>
      </div>
    `;
  }

  function plantillaFooter() {
    return `
      <div class="container">
        <div class="footer__top">
          <div>
            <div class="footer__brand">Market<span>Go</span></div>
            <p class="footer__tagline">Un lugar de confianza para comprar y vender entre personas, en todo Chile.</p>
          </div>
          <div class="footer__cols">
            <div class="footer__col">
              <div class="footer__col-title">Explorar</div>
              <a href="index.html">Inicio</a>
              <a href="publicar.html">Publicar producto</a>
            </div>
            <div class="footer__col">
              <div class="footer__col-title">Cuenta</div>
              <a href="login.html">Iniciar sesión</a>
              <a href="login.html#registro">Crear cuenta</a>
            </div>
          </div>
        </div>
        <div class="footer__bottom">
          <span>© ${new Date().getFullYear()} MarketGo — Proyecto académico INACAP</span>
          <span class="font-mono">Hecho con HTML, CSS y JS</span>
        </div>
      </div>
    `;
  }

  MarketGo.montarLayout = function (paginaActual) {
    const navRoot = document.getElementById('navbar-root');
    const footerRoot = document.getElementById('footer-root');
    if (navRoot) navRoot.innerHTML = plantillaNavbar(paginaActual);
    if (footerRoot) footerRoot.innerHTML = plantillaFooter();

    const toggle = document.getElementById('navbar-menu-toggle');
    const acciones = document.getElementById('navbar-actions');
    const searchWrap = document.getElementById('navbar-search-wrap');
    if (toggle) {
      toggle.addEventListener('click', () => {
        acciones.classList.toggle('is-collapsed');
        searchWrap.classList.toggle('is-open');
      });
    }

    const btnSalir = document.getElementById('btn-cerrar-sesion');
    if (btnSalir) {
      btnSalir.addEventListener('click', () => {
        MarketGo.auth.cerrarSesion();
        MarketGo.toast('Sesión cerrada.');
        setTimeout(() => { window.location.href = 'index.html'; }, 500);
      });
    }
  };

}(window.MarketGo));