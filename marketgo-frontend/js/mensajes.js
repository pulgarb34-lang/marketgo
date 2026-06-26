/* ==========================================================================
   MARKETGO — mensajes.js (lógica de mensajes.html, conectado a Supabase)
   ========================================================================== */

import { supabase } from '../supabase.js';

(function () {
  'use strict';

  const contenido = document.getElementById('contenido-mensajes');
  let usuarioActual = null;
  let contactos = []; // [{ id, nombre, ultimoMensaje, ultimaFecha }]
  let conversacionActivaId = null;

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

  function vistaSinSesion() {
    contenido.innerHTML = `
      <div class="auth-guard">
        <span class="sello"><span>Inicia<br>sesión</span></span>
        <h2 class="auth-guard__title">Debes iniciar sesión para ver tus mensajes</h2>
        <a href="login.html" class="btn btn--primary">Iniciar sesión</a>
      </div>
    `;
  }

  function formatoHora(fechaIso) {
    if (!fechaIso) return '';
    const d = new Date(fechaIso);
    return d.toLocaleString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  // Trae todos los mensajes donde el usuario actual participa, y arma la lista de contactos
  async function cargarContactos() {
    const { data, error } = await supabase
      .from('mensaje')
      .select('*')
      .or(`emisor_id.eq.${usuarioActual.user_id},receptor_id.eq.${usuarioActual.user_id}`)
      .order('fecha_envio', { ascending: false });

    if (error) {
      console.error(error.message);
      return [];
    }

    const mapaContactos = new Map();
    (data || []).forEach((m) => {
      const otroId = m.emisor_id === usuarioActual.user_id ? m.receptor_id : m.emisor_id;
      if (!mapaContactos.has(otroId)) {
        mapaContactos.set(otroId, { id: otroId, ultimoMensaje: m.contenido, ultimaFecha: m.fecha_envio });
      }
    });

    const ids = [...mapaContactos.keys()];
    if (ids.length) {
      const { data: usuarios } = await supabase.from('usuario').select('user_id, nombre').in('user_id', ids);
      (usuarios || []).forEach((u) => {
        if (mapaContactos.has(u.user_id)) {
          mapaContactos.get(u.user_id).nombre = u.nombre;
        }
      });
    }

    return [...mapaContactos.values()];
  }

  async function cargarConversacion(contactoId) {
    const { data, error } = await supabase
      .from('mensaje')
      .select('*')
      .or(
        `and(emisor_id.eq.${usuarioActual.user_id},receptor_id.eq.${contactoId}),and(emisor_id.eq.${contactoId},receptor_id.eq.${usuarioActual.user_id})`
      )
      .order('fecha_envio', { ascending: true });

    if (error) {
      console.error(error.message);
      return [];
    }
    return data || [];
  }

  async function enviarMensaje(contactoId, texto) {
    const { error } = await supabase.from('mensaje').insert([{
      emisor_id: usuarioActual.user_id,
      receptor_id: contactoId,
      contenido: texto,
      fecha_envio: new Date().toISOString()
    }]);
    if (error) {
      notificar('No se pudo enviar el mensaje: ' + error.message, 'error');
      return false;
    }
    return true;
  }

  async function obtenerNombreUsuario(id) {
    const { data } = await supabase.from('usuario').select('nombre').eq('user_id', id).single();
    return data ? data.nombre : 'Usuario';
  }

  function renderLayout() {
    contenido.innerHTML = `
      <div class="msg-layout">
        <nav class="msg-contactos" id="lista-contactos"></nav>
        <section class="msg-chat" id="panel-chat">
          <div class="msg-vacio">Selecciona una conversación para empezar.</div>
        </section>
      </div>
    `;
  }

  function renderListaContactos() {
    const lista = document.getElementById('lista-contactos');
    if (!contactos.length) {
      lista.innerHTML = '<div class="msg-vacio">Todavía no tienes conversaciones.</div>';
      return;
    }
    lista.innerHTML = contactos.map((c) => `
      <button class="msg-contacto${c.id === conversacionActivaId ? ' is-active' : ''}" data-id="${c.id}">
        <span class="msg-contacto__nombre">${c.nombre || 'Usuario'}</span>
        <span class="msg-contacto__preview">${c.ultimoMensaje || ''}</span>
      </button>
    `).join('');

    lista.querySelectorAll('.msg-contacto').forEach((btn) => {
      btn.addEventListener('click', () => abrirConversacion(Number(btn.dataset.id)));
    });
  }

  async function abrirConversacion(contactoId) {
    conversacionActivaId = contactoId;
    renderListaContactos();

    const panel = document.getElementById('panel-chat');
    panel.innerHTML = '<div class="msg-vacio">Cargando...</div>';

    let nombreContacto = (contactos.find((c) => c.id === contactoId) || {}).nombre;
    if (!nombreContacto) nombreContacto = await obtenerNombreUsuario(contactoId);

    const mensajes = await cargarConversacion(contactoId);

    panel.innerHTML = `
      <div class="msg-chat__header">${nombreContacto}</div>
      <div class="msg-chat__cuerpo" id="msg-cuerpo">
        ${mensajes.length ? mensajes.map((m) => `
          <div class="msg-bubble ${m.emisor_id === usuarioActual.user_id ? 'msg-bubble--mio' : 'msg-bubble--otro'}">
            ${m.contenido}
            <span class="msg-bubble__hora">${formatoHora(m.fecha_envio)}</span>
          </div>
        `).join('') : '<div class="msg-vacio">Aún no hay mensajes. ¡Escribe el primero!</div>'}
      </div>
      <form class="msg-chat__form" id="form-enviar">
        <input class="input" type="text" id="input-mensaje" placeholder="Escribe un mensaje..." autocomplete="off" required>
        <button class="btn btn--primary" type="submit">Enviar</button>
      </form>
    `;

    const cuerpo = document.getElementById('msg-cuerpo');
    cuerpo.scrollTop = cuerpo.scrollHeight;

    document.getElementById('form-enviar').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('input-mensaje');
      const texto = input.value.trim();
      if (!texto) return;

      input.disabled = true;
      const ok = await enviarMensaje(contactoId, texto);
      input.disabled = false;

      if (ok) {
        input.value = '';
        // Si era un contacto nuevo, lo agregamos a la lista
        if (!contactos.find((c) => c.id === contactoId)) {
          contactos.unshift({ id: contactoId, nombre: nombreContacto, ultimoMensaje: texto, ultimaFecha: new Date().toISOString() });
        } else {
          const c = contactos.find((c) => c.id === contactoId);
          c.ultimoMensaje = texto;
        }
        renderListaContactos();
        abrirConversacion(contactoId);
      }
    });
  }

  async function init() {
    usuarioActual = obtenerUsuarioActual();
    if (!usuarioActual) { vistaSinSesion(); return; }

    if (window.MarketGo && typeof window.MarketGo.montarLayout === 'function') {
      window.MarketGo.montarLayout('mensajes');
    }

    renderLayout();
    contactos = await cargarContactos();
    renderListaContactos();

    // Si llegamos con ?con=ID (ej: desde "Contactar al vendedor"), abrimos esa conversación
    const params = new URLSearchParams(window.location.search);
    const conId = params.get('con');
    if (conId) {
      abrirConversacion(Number(conId));
    }
  }

  init();
}());