/* ==========================================================================
   MARKETGO — login.js (lógica de login.html, usando la tabla "usuario")
   ========================================================================== */

import { supabase } from '../supabase.js';

(function () {
  'use strict';

  const tabLogin = document.getElementById('tab-login');
  const tabRegistro = document.getElementById('tab-registro');
  const formLogin = document.getElementById('form-login');
  const formRegistro = document.getElementById('form-registro');

  // Si ya hay un usuario guardado en esta sesión, lo mandamos directo a index.html
  if (sessionStorage.getItem('usuarioActual')) {
    window.location.href = 'index.html';
    return;
  }

  function mostrarTab(nombre) {
    const esLogin = nombre === 'login';
    tabLogin.classList.toggle('is-active', esLogin);
    tabRegistro.classList.toggle('is-active', !esLogin);
    tabLogin.setAttribute('aria-selected', String(esLogin));
    tabRegistro.setAttribute('aria-selected', String(!esLogin));
    formLogin.classList.toggle('is-active', esLogin);
    formRegistro.classList.toggle('is-active', !esLogin);
  }

  tabLogin.addEventListener('click', () => mostrarTab('login'));
  tabRegistro.addEventListener('click', () => mostrarTab('registro'));
  document.getElementById('link-ir-registro').addEventListener('click', (e) => { e.preventDefault(); mostrarTab('registro'); });
  document.getElementById('link-ir-login').addEventListener('click', (e) => { e.preventDefault(); mostrarTab('login'); });

  if (window.location.hash === '#registro') mostrarTab('registro');

  function marcarError(campoId, mostrar) {
    document.getElementById(campoId).classList.toggle('has-error', mostrar);
  }

  function emailValido(valor) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
  }

  function notificar(mensaje, tipo) {
    if (window.MarketGo && typeof window.MarketGo.toast === 'function') {
      window.MarketGo.toast(mensaje, tipo);
    } else {
      alert(mensaje);
    }
  }

  // --- Iniciar sesión ---
  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const emailOk = emailValido(email);
    const passOk = password.length > 0;
    marcarError('campo-login-email', !emailOk);
    marcarError('campo-login-password', !passOk);
    if (!emailOk || !passOk) return;

    const boton = formLogin.querySelector('button[type="submit"]');
    boton.disabled = true;
    boton.textContent = 'Ingresando...';

    // Buscamos en la tabla "usuario" un registro con ese email
    const { data: usuarios, error } = await supabase
      .from('usuario')
      .select('*')
      .eq('email', email)
      .limit(1);

    if (error) {
      notificar('Error al consultar: ' + error.message, 'error');
      boton.disabled = false;
      boton.textContent = 'Ingresar';
      return;
    }

    const usuario = usuarios && usuarios[0];

    // NOTA: comparación simple de texto. Si Nuno usa un hash real (bcrypt, etc.)
    // esta comparación directa no funcionará y habría que ajustarla.
    if (!usuario || usuario.contrasena !== password) {
      notificar('Correo o contraseña incorrectos.', 'error');
      boton.disabled = false;
      boton.textContent = 'Ingresar';
      return;
    }

    // Guardamos el usuario en sessionStorage para usarlo en otras páginas
    sessionStorage.setItem('usuarioActual', JSON.stringify(usuario));

    notificar(`¡Bienvenida/o de nuevo, ${usuario.nombre.split(' ')[0]}!`, 'success');
    setTimeout(() => { window.location.href = 'index.html'; }, 600);
  });

  // --- Crear cuenta ---
  formRegistro.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = document.getElementById('registro-nombre').value.trim();
    const email = document.getElementById('registro-email').value.trim();
    const telefono = document.getElementById('registro-telefono').value.trim();
    const password = document.getElementById('registro-password').value;

    const nombreOk = nombre.length > 1;
    const emailOk = emailValido(email);
    const passOk = password.length >= 6;
    marcarError('campo-registro-nombre', !nombreOk);
    marcarError('campo-registro-email', !emailOk);
    marcarError('campo-registro-password', !passOk);
    if (!nombreOk || !emailOk || !passOk) return;

    const boton = formRegistro.querySelector('button[type="submit"]');
    boton.disabled = true;
    boton.textContent = 'Creando cuenta...';

    // Verificamos que el correo no esté ya registrado
    const { data: existentes, error: errorBusqueda } = await supabase
      .from('usuario')
      .select('user_id')
      .eq('email', email)
      .limit(1);

    if (errorBusqueda) {
      notificar('Error al verificar correo: ' + errorBusqueda.message, 'error');
      boton.disabled = false;
      boton.textContent = 'Crear cuenta';
      return;
    }

    if (existentes && existentes.length > 0) {
      notificar('Ese correo ya está registrado.', 'error');
      boton.disabled = false;
      boton.textContent = 'Crear cuenta';
      return;
    }

    // Insertamos el nuevo usuario (telefono es opcional, va como null si no se llena)
    const { data: nuevo, error } = await supabase
      .from('usuario')
      .insert([{ nombre, email, contrasena: password, telefono: telefono || null }])
      .select()
      .single();

    if (error) {
      notificar('Error al crear cuenta: ' + error.message, 'error');
      boton.disabled = false;
      boton.textContent = 'Crear cuenta';
      return;
    }

    sessionStorage.setItem('usuarioActual', JSON.stringify(nuevo));

    notificar(`¡Cuenta creada! Bienvenida/o, ${nombre.split(' ')[0]}.`, 'success');
    setTimeout(() => { window.location.href = 'index.html'; }, 600);
  });
}());