/* ==========================================================================
   MARKETGO — publicar.js (lógica de publicar.html, conectado a Supabase)
   Sirve tanto para CREAR una publicación nueva como para EDITAR una existente
   (si la URL llega con ?id=PUB_ID).
   ========================================================================== */

import { supabase } from '../supabase.js';

(function () {
  'use strict';

  const contenido = document.getElementById('contenido-publicar');
  let fotos = []; // array de dataURLs en memoria, antes de enviar

  const CATEGORIAS = ['Tecnología', 'Servicios', 'Deportes', 'Educación', 'Hogar', 'Moda', 'Otros'];
  const UBICACIONES = ['Santiago', 'Providencia', 'Ñuñoa', 'Las Condes', 'Maipú', 'Puente Alto', 'La Florida', 'San Bernardo', 'Viña del Mar', 'Concepción', 'Chillán', 'Los Ángeles', 'Temuco'];

  // Si la URL trae ?id=, estamos editando una publicación existente
  const params = new URLSearchParams(window.location.search);
  const idEdicion = params.get('id');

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
        <h2 class="auth-guard__title">Debes iniciar sesión para publicar</h2>
        <p class="auth-guard__text">Crea una cuenta o inicia sesión para poder publicar productos en MarketGo.</p>
        <a href="login.html" class="btn btn--primary">Iniciar sesión</a>
      </div>
    `;
  }

  function vistaNoAutorizado() {
    contenido.innerHTML = `
      <div class="auth-guard">
        <span class="sello sello--ghost"><span>403</span></span>
        <h2 class="auth-guard__title">No puedes editar esta publicación</h2>
        <p class="auth-guard__text">Solo el usuario que la creó puede editarla.</p>
        <a href="index.html" class="btn btn--primary">Volver al inicio</a>
      </div>
    `;
  }

  async function obtenerPublicacion(id) {
    const { data, error } = await supabase.from('publicacion').select('*').eq('pub_id', id).single();
    if (error) return null;
    return data;
  }

  function vistaFormulario(productoExistente) {
    const iconoCamara = (window.MarketGo && window.MarketGo.icons && window.MarketGo.icons.camera) || '';
    const editando = !!productoExistente;

    // Si estamos editando, precargamos las fotos que ya tenía
    if (editando && Array.isArray(productoExistente.imagenes)) {
      fotos = [...productoExistente.imagenes];
    }

    const v = productoExistente || {};
    const condicionNuevo = v.condicion === 'nuevo' ? 'checked' : '';
    const condicionUsado = v.condicion !== 'nuevo' ? 'checked' : '';

    contenido.innerHTML = `
      <div class="publish-header">
        <h1 class="publish-header__title font-display">${editando ? 'Editar producto' : 'Publicar un producto'}</h1>
        <p class="publish-header__text">${editando ? 'Actualiza los datos de tu publicación.' : 'Completa los datos. Mientras más claros sean, más rápido se vende.'}</p>
      </div>

      <form class="publish-form" id="form-publicar" novalidate>
        <div class="form-section">
          <span class="eyebrow form-section__eyebrow">01 — Detalles</span>
          <h2 class="form-section__title">¿Qué estás vendiendo?</h2>

          <div class="field" id="campo-titulo">
            <label class="field__label" for="titulo">Título del producto</label>
            <input class="input" type="text" id="titulo" placeholder="Ej: Notebook Lenovo i5 11va Gen" maxlength="80" value="${v.titulo || ''}" required>
            <span class="field__error">Escribe un título de al menos 5 caracteres.</span>
          </div>

          <div class="form-row">
            <div class="field" id="campo-categoria">
              <label class="field__label" for="categoria">Categoría</label>
              <select class="select" id="categoria" required>
                <option value="">Selecciona una categoría</option>
                ${CATEGORIAS.map((c) => `<option value="${c}" ${v.categoria === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
              <span class="field__error">Selecciona una categoría.</span>
            </div>
            <div class="field">
              <label class="field__label">Condición</label>
              <div class="radio-row">
                <label class="radio-pill"><input type="radio" name="condicion" value="nuevo" ${condicionNuevo}> Nuevo</label>
                <label class="radio-pill"><input type="radio" name="condicion" value="usado" ${condicionUsado}> Usado</label>
              </div>
            </div>
          </div>
        </div>

        <div class="form-section">
          <span class="eyebrow form-section__eyebrow">02 — Precio y ubicación</span>
          <h2 class="form-section__title">¿Cuánto y dónde?</h2>

          <div class="form-row">
            <div class="field" id="campo-precio">
              <label class="field__label" for="precio">Precio (CLP)</label>
              <div class="input-prefix">
                <span class="input-prefix__symbol">$</span>
                <input type="number" id="precio" min="1" step="1" placeholder="50000" value="${v.precio || ''}" required>
              </div>
              <span class="field__error">Ingresa un precio válido.</span>
            </div>
            <div class="field" id="campo-ubicacion">
              <label class="field__label" for="ubicacion">Ubicación</label>
              <select class="select" id="ubicacion" required>
                <option value="">Selecciona una comuna o ciudad</option>
                ${UBICACIONES.map((u) => `<option value="${u}" ${v.ubicacion === u ? 'selected' : ''}>${u}</option>`).join('')}
              </select>
              <span class="field__error">Selecciona tu ubicación.</span>
            </div>
          </div>
        </div>

        <div class="form-section">
          <span class="eyebrow form-section__eyebrow">03 — Fotos</span>
          <h2 class="form-section__title">Muestra tu producto</h2>

          <div class="dropzone" id="dropzone" tabindex="0">
            ${iconoCamara}
            <p><strong>Arrastra tus fotos aquí</strong> o haz clic para elegirlas</p>
            <p class="field__hint">JPG o PNG, hasta 5 fotos (opcional)</p>
          </div>
          <input type="file" id="input-fotos" accept="image/*" multiple hidden>
          <div class="photo-grid" id="photo-grid"></div>
        </div>

        <div class="form-section">
          <span class="eyebrow form-section__eyebrow">04 — Descripción</span>
          <h2 class="form-section__title">Cuenta los detalles</h2>
          <div class="field" id="campo-descripcion" style="margin-bottom:0;">
            <label class="field__label" for="descripcion">Descripción</label>
            <textarea class="textarea" id="descripcion" placeholder="Estado, tiempo de uso, motivo de venta, accesorios incluidos..." required>${v.descripcion || ''}</textarea>
            <span class="field__error">Cuéntanos un poco más (mínimo 20 caracteres).</span>
          </div>
        </div>

        <button class="btn btn--primary btn--block" type="submit" id="btn-publicar">${editando ? 'Guardar cambios' : 'Publicar producto'}</button>
      </form>
    `;

    inicializarFormulario(productoExistente);
  }

  function inicializarFormulario(productoExistente) {
    const dropzone = document.getElementById('dropzone');
    const inputFotos = document.getElementById('input-fotos');
    const photoGrid = document.getElementById('photo-grid');

    dropzone.addEventListener('click', () => inputFotos.click());
    dropzone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') inputFotos.click(); });

    ['dragover', 'dragleave', 'drop'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.toggle('is-dragover', evt === 'dragover');
      });
    });
    dropzone.addEventListener('drop', (e) => manejarArchivos(e.dataTransfer.files));
    inputFotos.addEventListener('change', (e) => manejarArchivos(e.target.files));

    function manejarArchivos(lista) {
      const archivos = Array.from(lista).filter((f) => f.type.startsWith('image/'));
      const disponibles = 5 - fotos.length;
      archivos.slice(0, disponibles).forEach((archivo) => {
        const lector = new FileReader();
        lector.onload = (e) => {
          fotos.push(e.target.result);
          renderFotos();
        };
        lector.readAsDataURL(archivo);
      });
    }

    function renderFotos() {
      photoGrid.innerHTML = fotos.map((src, i) => `
        <div class="photo-thumb">
          <img src="${src}" alt="Foto ${i + 1} del producto">
          <button type="button" class="photo-thumb__remove" data-i="${i}" aria-label="Quitar foto">✕</button>
        </div>
      `).join('');
      photoGrid.querySelectorAll('.photo-thumb__remove').forEach((btn) => {
        btn.addEventListener('click', () => {
          fotos.splice(Number(btn.dataset.i), 1);
          renderFotos();
        });
      });
    }

    renderFotos(); // muestra las fotos precargadas si estamos editando

    const form = document.getElementById('form-publicar');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const titulo = document.getElementById('titulo').value.trim();
      const categoria = document.getElementById('categoria').value;
      const precio = Number(document.getElementById('precio').value);
      const ubicacion = document.getElementById('ubicacion').value;
      const descripcion = document.getElementById('descripcion').value.trim();
      const condicionInput = form.querySelector('input[name="condicion"]:checked');
      const condicion = condicionInput ? condicionInput.value : 'usado';

      const validaciones = [
        ['campo-titulo', titulo.length >= 5],
        ['campo-categoria', categoria !== ''],
        ['campo-precio', precio > 0],
        ['campo-ubicacion', ubicacion !== ''],
        ['campo-descripcion', descripcion.length >= 20],
      ];

      let valido = true;
      validaciones.forEach(([id, ok]) => {
        document.getElementById(id).classList.toggle('has-error', !ok);
        valido = valido && ok;
      });

      if (!valido) return;

      const usuario = obtenerUsuarioActual();
      if (!usuario) {
        notificar('Tu sesión expiró, inicia sesión de nuevo.', 'error');
        window.location.href = 'login.html';
        return;
      }

      const boton = document.getElementById('btn-publicar');
      boton.disabled = true;
      boton.textContent = productoExistente ? 'Guardando...' : 'Publicando...';

      const datos = { titulo, descripcion, precio, ubicacion, categoria, condicion, imagenes: fotos };

      let resultado, error;
      if (productoExistente) {
        // --- Actualizar publicación existente ---
        ({ data: resultado, error } = await supabase
          .from('publicacion')
          .update(datos)
          .eq('pub_id', productoExistente.pub_id)
          .select()
          .single());
      } else {
        // --- Crear publicación nueva ---
        ({ data: resultado, error } = await supabase
          .from('publicacion')
          .insert([{ ...datos, user_id: usuario.user_id, fecha_pub: new Date().toISOString() }])
          .select()
          .single());
      }

      if (error) {
        notificar('No se pudo guardar: ' + error.message, 'error');
        boton.disabled = false;
        boton.textContent = productoExistente ? 'Guardar cambios' : 'Publicar producto';
        return;
      }

      notificar(productoExistente ? '¡Cambios guardados!' : '¡Producto publicado con éxito!', 'success');
      setTimeout(() => { window.location.href = `detalle.html?id=${encodeURIComponent(resultado.pub_id)}`; }, 700);
    });
  }

  async function init() {
    if (window.MarketGo && typeof window.MarketGo.montarLayout === 'function') {
      window.MarketGo.montarLayout('publicar');
    }

    const usuario = obtenerUsuarioActual();
    if (!usuario) { vistaSinSesion(); return; }

    if (idEdicion) {
      const producto = await obtenerPublicacion(idEdicion);
      if (!producto) { vistaNoAutorizado(); return; }
      if (producto.user_id !== usuario.user_id) { vistaNoAutorizado(); return; }
      vistaFormulario(producto);
    } else {
      vistaFormulario(null);
    }
  }

  init();
}());