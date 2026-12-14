/* UI-01 Inicio de sesión · UI-02 Recuperar contraseña · enlaces de nueva contraseña y de activación (CU-30, CU-31). */
(function () {
  'use strict';
  const V = window.V;
  const MARCA = '<div class="brand"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span class="brand-name">Turbine<b>H</b></span></div>';
  const CAMPO_CODIGO = () => V.campo({ label: 'Código de verificación', name: 'codigo', ph: '6 dígitos', hint: 'Tu cuenta tiene activado el doble factor. En esta demostración el código es 123456.', attrs: ' inputmode="numeric" maxlength="6" autocomplete="one-time-code"' });

  V.vistas.login = {
    render() {
      const st = V.ui.login || {};
      return `<div class="auth-wrap"><form class="auth-card glass" data-submit="entrar" novalidate>
        ${MARCA}
        <h1>Iniciar sesión</h1>
        <p class="lead">Facturación y cobros de TurbineH</p>
        <div id="login-err" role="alert">${st.error ? V.alerta('e', V.esc(st.error)) : ''}</div>
        ${V.campo({ label: 'Correo corporativo', name: 'correo', type: 'email', value: st.correo || '', req: true, ph: 'nombre@turbineh.com', attrs: ' autocomplete="username" autocapitalize="off"', on: 'correo' })}
        <div class="pwd">${V.campo({ label: 'Contraseña', name: 'contrasena', type: 'password', req: true, attrs: ' autocomplete="current-password"' })}<button type="button" class="showpwd" data-act="verClave" aria-pressed="false">Mostrar</button></div>
        <div id="dobleFactor">${st.dobleFactor ? CAMPO_CODIGO() : ''}</div>
        <div class="auth-links"><span></span><a href="#/recuperar">He olvidado mi contraseña</a></div>
        <button class="btn p" type="submit">Entrar</button>
        <div class="demo"><p class="demo-h" id="demo-h">Selecciona una cuenta de demostración para rellenar el acceso <span>(contraseña Turbine2026!)</span></p>
          <div class="demo-list" role="group" aria-labelledby="demo-h">${V.F.sesion.cuentasDemostracion().map((x) => '<button type="button" data-act="rellenar" data-correo="' + x.correo + '"><span class="av sm" aria-hidden="true">' + V.iniciales(x.nombre) + '</span><span class="dn"><b>' + V.esc(x.nombre) + '</b><small>' + x.rol + (x.dobleFactor ? ' · pide código de verificación' : '') + '</small></span>' + V.icono('chevron') + '</button>').join('')}</div>
        </div>
      </form></div>`;
    },
    acts: {
      rellenar(el) {
        const f = el.closest('form');
        f.correo.value = el.dataset.correo; f.contrasena.value = 'Turbine2026!';
        V.vistas.login.acts.correo(f.correo);
        (f.codigo || f.querySelector('.btn.p')).focus();
      },
      verClave(el) { const i = el.closest('.pwd').querySelector('input'); const ver = i.type === 'password'; i.type = ver ? 'text' : 'password'; el.textContent = ver ? 'Ocultar' : 'Mostrar'; el.setAttribute('aria-pressed', String(ver)); },
      correo(el) {
        const caja = el.closest('form').querySelector('#dobleFactor');
        const necesita = V.F.sesion.necesitaDobleFactor(el.value.trim());
        if (necesita && !caja.innerHTML) caja.innerHTML = CAMPO_CODIGO();
        if (!necesita) caja.innerHTML = '';
      },
      entrar(form) {
        V.limpiarErrores(form);
        const caja = form.querySelector('#login-err');
        caja.innerHTML = '';
        const Tb = window.Turbine;
        try {
          const r = V.F.sesion.iniciarSesion(form.correo.value.trim(), form.contrasena.value);
          if (r.dobleFactor) {
            if (!form.codigo) { form.querySelector('#dobleFactor').innerHTML = CAMPO_CODIGO(); form.codigo.focus(); return; }
            V.F.sesion.verificarDobleFactor(form.codigo.value);
          }
          V.ui = {};
          const u = V.usuario();
          location.hash = '#/trabajo';
          V.aviso('Hola, ' + u.nombre.split(' ')[0] + '. Sesión iniciada como ' + u.rol + '.');
        } catch (e) {
          if (!(e instanceof Tb.ErrorNegocio || e instanceof Tb.ErrorPermiso)) throw e;
          if (e.campo === 'correo' || e.campo === 'codigo') V.errorCampo(form[e.campo], e.message);
          else { caja.innerHTML = V.alerta('e', V.esc(e.message)); form.contrasena.value = ''; form.contrasena.focus(); }
        }
      },
    },
  };

  V.vistas.recuperar = {
    render() {
      const st = V.ui.recuperar || {};
      return `<div class="auth-wrap"><form class="auth-card glass" data-submit="enviar" novalidate>
        ${MARCA}
        <h1>Recuperar contraseña</h1>
        <p class="lead">Te enviaremos un enlace para crear una contraseña nueva.</p>
        ${st.mensaje ? V.alerta('ok', V.esc(st.mensaje) + (st.enlace ? '<br><span class="small">Simulación del correo: <a href="' + st.enlace + '">abrir el enlace recibido</a></span>' : '')) : ''}
        ${V.campo({ label: 'Correo corporativo', name: 'correo', type: 'email', req: true, ph: 'nombre@turbineh.com', value: st.correo || '' })}
        <button class="btn p" type="submit">Enviar enlace</button>
        <div class="auth-links"><a href="#/login">Volver a iniciar sesión</a></div>
      </form></div>`;
    },
    acts: {
      enviar(form) {
        V.limpiarErrores(form);
        const r = V.ejecutar(() => V.F.sesion.solicitarRecuperacion(form.correo.value.trim()), form);
        if (!r.ok) return;
        V.ui.recuperar = { mensaje: r.valor.mensaje, enlace: r.valor.enlaceSimulado, correo: form.correo.value.trim() };
        V.refrescar();
      },
    },
  };

  /** Pantalla común para «nueva contraseña» (UI-02) y «activar cuenta» (invitación de UI-24). */
  const nuevaClave = (tipo) => ({
    render(p) {
      const r = V.ejecutar(() => V.F.sesion.comprobarEnlace(p.token, tipo));
      const titulo = tipo === 'ACTIVACION' ? 'Activar tu cuenta' : 'Crear una contraseña nueva';
      if (!r.ok) return `<div class="auth-wrap"><div class="auth-card glass">${MARCA}<h1>${titulo}</h1>${V.alerta('e', 'El enlace no es válido o ha caducado.')}<div class="auth-links"><a href="#/recuperar">Solicitar otro enlace</a></div></div></div>`;
      return `<div class="auth-wrap"><form class="auth-card glass" data-submit="guardar" novalidate>
        ${MARCA}<h1>${titulo}</h1><p class="lead">Hola, ${V.esc(r.valor.nombre)}.</p>
        ${V.campo({ label: 'Contraseña nueva', name: 'nueva', type: 'password', req: true, hint: 'Al menos 8 caracteres, con letras y números.' })}
        ${V.campo({ label: 'Repite la contraseña', name: 'repetida', type: 'password', req: true })}
        <button class="btn p" type="submit">Guardar contraseña</button></form></div>`;
    },
    acts: {
      guardar(form) {
        V.limpiarErrores(form);
        if (form.nueva.value !== form.repetida.value) return V.errorCampo(form.repetida, 'Las contraseñas no coinciden.');
        const r = V.ejecutar(() => V.F.sesion.restablecerContrasena(V.actual.params.token, form.nueva.value, tipo), form);
        if (!r.ok) return;
        if (!form.querySelector('.is-err')) { location.hash = '#/login'; V.aviso(tipo === 'ACTIVACION' ? 'Cuenta activada. Ya puedes iniciar sesión.' : 'Contraseña cambiada. Ya puedes iniciar sesión.'); }
      },
    },
  });
  V.vistas.nuevaClave = nuevaClave('RECUPERACION');
  V.vistas.activar = nuevaClave('ACTIVACION');

  V.ruta('#/login', 'login', 'UI-01');
  V.ruta('#/recuperar', 'recuperar', 'UI-02');
  V.ruta('#/nueva-clave/:token', 'nuevaClave', 'UI-02');
  V.ruta('#/activar/:token', 'activar', 'UI-02');
})();
