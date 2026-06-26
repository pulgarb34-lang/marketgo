/* ==========================================================================
   MARKETGO — auth.js
   Puente entre MarketGo.auth (usado por components.js para el navbar)
   y el usuario real guardado en sessionStorage al iniciar sesión.
   ========================================================================== */

window.MarketGo = window.MarketGo || {};

(function (MarketGo) {
  'use strict';

  MarketGo.auth = {
    getUsuarioActual: function () {
      const raw = sessionStorage.getItem('usuarioActual');
      return raw ? JSON.parse(raw) : null;
    },
    cerrarSesion: function () {
      sessionStorage.removeItem('usuarioActual');
    }
  };

}(window.MarketGo));