/* UI-01 Inicio de sesión · UI-02 Recuperar contraseña · activación de invitaciones (UI-24) */
'use strict';

const BRAND = '<div class="brand"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span class="brand-name">Turbine<b>H</b></span></div>';
const MAX_TRIES = 5;
const CODE_FIELD = () => T.field({ label: 'Código de verificación', name: 'code', ph: '6 dígitos', hint: 'Tu cuenta tiene activado el doble factor. En esta demostración el código es 123456.', attrs: ' inputmode="numeric" maxlength="6" autocomplete="one-time-code"' });

T.views.login = {
  render() {
    const st = T.ui.login || {};
    const u = st.email && T.db.users.find((x) => x.email === st.email.toLowerCase());
    return `<div class="auth-wrap"><form class="auth-card glass" data-submit="login" novalidate>
      ${BRAND}
      <h1>Iniciar sesión</h1>
      <p class="lead">Facturación y cobros de TurbineH</p>
      <div id="login-err" role="alert">${st.err ? '<div class="alert e"><div>' + st.err + '</div></div>' : ''}</div>
      ${T.field({ label: 'Correo corporativo', name: 'email', type: 'email', value: st.email || '', req: true, ph: 'nombre@turbineh.com', attrs: ' autocomplete="username" autocapitalize="off"', on: 'emailInput' })}
      <div class="pwd">${T.field({ label: 'Contraseña', name: 'password', type: 'password', req: true, attrs: ' autocomplete="current-password"' })}<button type="button" class="showpwd" data-act="showPwd" aria-label="Mostrar contraseña" aria-pressed="false">Mostrar</button></div>
      <div id="twofa">${u && u.twofa ? CODE_FIELD() : ''}</div>
      <div class="auth-links"><label class="check"><input type="checkbox" class="sw" role="switch" name="remember" checked> Recordarme</label><a href="#/recuperar">He olvidado mi contraseña</a></div>
      <button class="btn p" type="submit">Entrar</button>
      <div class="demo"><p class="demo-h" id="demo-h">Selecciona una cuenta de demostración para rellenar el acceso <span>(contraseña Turbine2026!)</span></p>
        <div class="demo-list" role="group" aria-labelledby="demo-h">${T.db.users.filter((x) => x.estado === 'ACTIVO').map((x) => '<button type="button" data-act="fill" data-email="' + x.email + '"><span class="av sm" aria-hidden="true">' + T.initials(x.name) + '</span><span class="dn"><b>' + x.name + '</b><small>' + T.ROLES[x.role] + (x.twofa ? ' · pide código de verificación' : '') + '</small></span>' + T.icon('chevron') + '</button>').join('')}</div>
      </div>
    </form></div>`;
  },
  acts: {
    fill(el) {
      const f = el.closest('form');
      f.email.value = el.dataset.email;
      f.password.value = 'Turbine2026!';
      T.views.login.acts.emailInput(f.email);
      (f.code || f.querySelector('.btn.p')).focus();
    },
    showPwd(el) {
      const i = el.closest('.pwd').querySelector('input');
      const show = i.type === 'password';
      i.type = show ? 'text' : 'password';
      el.textContent = show ? 'Ocultar' : 'Mostrar';
      el.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
      el.setAttribute('aria-pressed', String(show));
    },
    emailInput(el) {
      const f = el.closest('form');
      const u = T.db.users.find((x) => x.email === el.value.trim().toLowerCase());
      const box = f.querySelector('#twofa');
      const need = !!(u && u.twofa);
      if (need && !f.code) box.innerHTML = CODE_FIELD();
      if (!need) box.innerHTML = '';
    },
    login(form) {
      T.clearErrors(form);
      const errBox = form.querySelector('#login-err');
      const showErr = (m) => { errBox.innerHTML = '<div class="alert e"><div>' + m + '</div></div>'; };
      errBox.innerHTML = '';
      const email = form.email.value.trim().toLowerCase();
      const pwd = form.password.value;
      if (!email) return T.fieldError(form.email, 'Escribe tu correo corporativo.');
      if (!T.isEmail(email)) return T.fieldError(form.email, 'El formato del correo no es válido.');
      if (!pwd) return T.fieldError(form.password, 'Escribe tu contraseña.');
      const L = (T.db.login[email] = T.db.login[email] || { fails: 0, until: null });
      if (L.until && Date.now() < L.until) {
        const min = Math.ceil((L.until - Date.now()) / 60000);
        return showErr('Cuenta bloqueada temporalmente por demasiados intentos. Vuelve a intentarlo en ' + min + ' min.');
      }
      const u = T.db.users.find((x) => x.email === email);
      if (u && u.estado === 'INVITADO') return showErr('Esta cuenta aún no está activada. Usa el enlace de la invitación que recibiste por correo.');
      if (!u || u.password !== pwd || u.estado !== 'ACTIVO') {
        L.fails += 1;
        const left = MAX_TRIES - L.fails;
        if (left <= 0) { L.until = Date.now() + 15 * 60000; L.fails = 0; T.save(); return showErr('Has agotado los intentos. La cuenta queda bloqueada 15 minutos.'); }
        T.save();
        // Mensaje genérico: no revela si el correo existe.
        showErr('Correo o contraseña incorrectos. Te quedan ' + left + ' intento' + (left === 1 ? '' : 's') + ' antes del bloqueo temporal.');
        form.password.value = '';
        form.password.focus();
        return;
      }
      if (u.twofa) {
        if (!form.code) { form.querySelector('#twofa').innerHTML = CODE_FIELD(); form.code.focus(); return; }
        const code = form.code.value.trim();
        if (!/^\d{6}$/.test(code)) return T.fieldError(form.code, 'Escribe el código de 6 dígitos.');
        if (code !== '123456') return T.fieldError(form.code, 'El código no es correcto o ha caducado.');
      }
      L.fails = 0; L.until = null;
      T.db.session = u.id;
      T.ui = {};
      T.audit('Iniciar sesión', 'Usuario ' + u.email, '', []);
      T.save();
      location.hash = '#/trabajo';
      T.toast('Hola, ' + u.name.split(' ')[0] + '.');
    },
  },
};

T.views.recover = {
  render() {
    const sent = T.ui.recoverSent;
    return `<div class="auth-wrap"><form class="auth-card glass" data-submit="send" novalidate>
      ${BRAND}
      <h1>Recuperar contraseña</h1>
      <p class="lead">Te enviaremos un enlace para crear una nueva.</p>
      ${sent ? `<div class="alert ok" role="status"><div>Si el correo corresponde a una cuenta activa, recibirás un enlace válido durante 1 hora.
          ${sent.token ? '<div class="acts"><a class="btn sm" href="#/nueva-clave/' + sent.token + '">Abrir el enlace (simulación del correo)</a></div>' : ''}</div></div>` : ''}
      ${T.field({ label: 'Correo corporativo', name: 'email', type: 'email', req: true, value: sent ? sent.email : '', ph: 'nombre@turbineh.com', attrs: ' autocapitalize="off"' })}
      <button class="btn p" type="submit">Enviar enlace</button>
      <p class="r" style="margin:14px 0 0"><a href="#/login">Volver al inicio de sesión</a></p>
    </form></div>`;
  },
  acts: {
    send(form) {
      T.clearErrors(form);
      const email = form.email.value.trim().toLowerCase();
      if (!T.isEmail(email)) return T.fieldError(form.email, 'Escribe un correo válido.');
      const u = T.db.users.find((x) => x.email === email && x.estado === 'ACTIVO');
      let token = null;
      if (u) { token = T.uid('tk'); T.db.resetTokens[token] = { userId: u.id, exp: Date.now() + 3600000 }; T.save(); }
      T.ui.recoverSent = { email, token };
      T.refresh();
    },
  },
};

// Pantalla común para nueva contraseña (recuperación) y activación de una invitación.
const pwdForm = (title, lead, expired, retry) => `<div class="auth-wrap"><form class="auth-card glass" data-submit="save" novalidate>
  ${BRAND}
  <h1>${title}</h1>
  ${expired ? '<div class="alert e" role="alert"><div>El enlace ha caducado o ya se ha usado.' + retry + '</div></div>' : `
  <p class="lead">${lead}</p>
  ${T.field({ label: 'Nueva contraseña', name: 'p1', type: 'password', req: true, hint: 'Mínimo 12 caracteres, con letras y números.', attrs: ' autocomplete="new-password"' })}
  ${T.field({ label: 'Repetir contraseña', name: 'p2', type: 'password', req: true, attrs: ' autocomplete="new-password"' })}
  <button class="btn p" type="submit">Guardar contraseña</button>`}
  <p class="r" style="margin:14px 0 0"><a href="#/login">Volver al inicio de sesión</a></p>
</form></div>`;
const checkPwd = (form) => {
  T.clearErrors(form);
  const p1 = form.p1.value, p2 = form.p2.value;
  if (p1.length < 12) return T.fieldError(form.p1, 'Mínimo 12 caracteres.');
  if (!/[a-z]/i.test(p1) || !/\d/.test(p1)) return T.fieldError(form.p1, 'Debe incluir letras y números.');
  if (p1 !== p2) return T.fieldError(form.p2, 'Las contraseñas no coinciden.');
  return p1;
};

T.views.newPassword = {
  render(p) {
    const t = T.db.resetTokens[p.token];
    const expired = !t || Date.now() > t.exp;
    return pwdForm('Nueva contraseña', expired ? '' : 'Para ' + T.esc(T.user(t.userId).email), expired, '<div class="acts"><a class="btn sm" href="#/recuperar">Solicitar otro enlace</a></div>');
  },
  acts: {
    save(form) {
      const tok = T.current.params.token;
      const t = T.db.resetTokens[tok];
      if (!t || Date.now() > t.exp) return T.refresh();
      const p1 = checkPwd(form);
      if (!p1) return;
      const u = T.user(t.userId);
      u.password = p1;
      delete T.db.resetTokens[tok];
      T.db.login[u.email] = { fails: 0, until: null };
      T.audit('Cambiar contraseña', 'Usuario ' + u.email, 'Recuperación por enlace', [], null);
      T.save();
      T.ui.recoverSent = null;
      location.hash = '#/login';
      T.toast('Contraseña actualizada. Ya puedes entrar con ella.');
    },
  },
};

T.views.activate = {
  render(p) {
    const t = (T.db.invites || {})[p.token];
    const u = t && T.user(t.userId);
    const expired = !t || Date.now() > t.exp || !u || u.estado !== 'INVITADO';
    return pwdForm('Activar tu cuenta', expired ? '' : 'Hola, ' + T.esc(u.name) + '. Crea tu contraseña para entrar como ' + T.ROLES[u.role] + ' (' + T.esc(u.email) + ').', expired, ' Pide a un Administrador que te reenvíe la invitación.');
  },
  acts: {
    save(form) {
      const tok = T.current.params.token;
      const t = (T.db.invites || {})[tok];
      if (!t || Date.now() > t.exp) return T.refresh();
      const p1 = checkPwd(form);
      if (!p1) return;
      const u = T.user(t.userId);
      u.password = p1;
      u.estado = 'ACTIVO';
      delete T.db.invites[tok];
      T.audit('Activar cuenta', 'Usuario ' + u.email, 'Invitación aceptada', [{ campo: 'estado', antes: 'INVITADO', despues: 'ACTIVO' }], null);
      T.save();
      location.hash = '#/login';
      T.toast('Cuenta activada. Ya puedes iniciar sesión.');
    },
  },
};

T.route('#/login', 'login');
T.route('#/recuperar', 'recover');
T.route('#/nueva-clave/:token', 'newPassword');
T.route('#/activar/:token', 'activate');
