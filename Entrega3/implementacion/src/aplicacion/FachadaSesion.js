/*
 * Capa de aplicación · FachadaSesion (CU-30) y menú por perfil.
 * Planificador: actor «Planificador del sistema» de la Entrega 1 (tareas diarias al avanzar la fecha).
 */
(function (T) {
  'use strict';
  const { FachadaBase, Permisos, ErrorNegocio, Fecha, ConfiguracionSistema, EstadoUsuario, EstadoCliente, TipoEjecucion, EjecucionTarea, CategoriaNotificacion } = T;

  const CODIGO_DOBLE_FACTOR = '123456'; // demostración: el segundo factor se simula
  const MENSAJE_GENERICO = 'Correo o contraseña incorrectos.';

  class FachadaSesion extends FachadaBase {
    /** UI-01 (solo demostración): cuentas activas para rellenar el acceso. */
    cuentasDemostracion() {
      return this.almacen.lista('usuarios').filter((u) => u.estado === EstadoUsuario.ACTIVO)
        .map((u) => ({ nombre: u.nombre, correo: u.correoCorporativo, rol: u.rol, dobleFactor: u.dobleFactorActivo }));
    }
    necesitaDobleFactor(correo) { const u = this.almacen.usuarioPorCorreo(correo); return !!(u && u.dobleFactorActivo); }
    usuarioActual() { const u = this._actor(); return u && u.id ? u : null; }
    fechaTrabajo() { return this.hoy; }

    /** FR-06: correo del dominio corporativo; bloqueo tras 5 intentos; doble factor si está activo. */
    iniciarSesion(correo, contrasena) {
      const cfg = ConfiguracionSistema.obtenerInstancia();
      if (!String(correo || '').trim() || !contrasena) throw new ErrorNegocio('Escribe el correo y la contraseña.', !String(correo || '').trim() ? 'correo' : 'contrasena');
      if (!cfg.admiteCorreo(correo)) throw new ErrorNegocio('Usa tu correo corporativo (@' + cfg.dominioCorporativo + ').', 'correo');
      const u = this.almacen.usuarioPorCorreo(correo);
      if (!u) throw new ErrorNegocio(MENSAJE_GENERICO, 'contrasena');
      const r = u.iniciarSesion(contrasena, this.reloj.ahora());
      if (!r.ok) {
        this._guardar();
        if (r.motivo === 'BLOQUEADO') throw new ErrorNegocio('Cuenta bloqueada por intentos fallidos hasta las ' + r.hasta.slice(11, 16) + '. Puedes recuperar la contraseña.', 'contrasena');
        if (r.motivo === 'CUENTA_NO_ACTIVA') throw new ErrorNegocio(u.estado === EstadoUsuario.INVITADO ? 'Tu cuenta aún no está activada: usa el enlace de la invitación.' : 'Tu cuenta está desactivada. Habla con un administrador.', 'correo');
        throw new ErrorNegocio(MENSAJE_GENERICO + (r.restantes <= 2 ? ' Te quedan ' + r.restantes + ' intentos.' : ''), 'contrasena');
      }
      if (r.dobleFactor) { this.almacen.estado.pendienteDobleFactor = u.id; this._guardar(); return { dobleFactor: true }; }
      this._abrirSesion(u);
      return { dobleFactor: false, usuario: u };
    }
    verificarDobleFactor(codigo) {
      const id = this.almacen.estado.pendienteDobleFactor;
      const u = id && this.almacen.usuario(id);
      if (!u) throw new ErrorNegocio('Vuelve a iniciar sesión.');
      if (String(codigo).trim() !== CODIGO_DOBLE_FACTOR) throw new ErrorNegocio('Código incorrecto.', 'codigo');
      this.almacen.estado.pendienteDobleFactor = null;
      this._abrirSesion(u);
      return u;
    }
    _abrirSesion(u) { this.almacen.estado.sesion = u.id; this._auditar('Iniciar sesión', 'Usuario', u.id); this._guardar(); }
    cerrarSesion() {
      const u = this.usuarioActual();
      if (u) this._auditar('Cerrar sesión', 'Usuario', u.id);
      this.almacen.estado.sesion = null; this.almacen.estado.pendienteDobleFactor = null;
      this._guardar();
    }

    /** UI-02: siempre la misma respuesta (no revela si el correo existe). El correo se simula mostrando el enlace. */
    solicitarRecuperacion(correo) {
      if (!T.esCorreo(correo)) throw new ErrorNegocio('Correo no válido.', 'correo');
      const u = this.almacen.usuarioPorCorreo(correo);
      let enlace = null;
      if (u && u.estado !== EstadoUsuario.DESACTIVADO) {
        const token = 'rec-' + u.id + '-' + Math.random().toString(36).slice(2, 8);
        this.almacen.agregar('tokens', { id: token, token, tipo: 'RECUPERACION', idUsuario: u.id, caduca: Fecha.sumarDias(this.hoy, 1), usado: false });
        enlace = '#/nueva-clave/' + token;
        this._guardar();
      }
      return { mensaje: 'Si el correo pertenece a una cuenta, recibirás un enlace válido durante 24 horas.', enlaceSimulado: enlace };
    }
    _token(token, tipo) {
      const t = this.almacen.lista('tokens').find((x) => x.token === token && x.tipo === tipo);
      if (!t || t.usado || t.caduca < this.hoy) throw new ErrorNegocio('El enlace no es válido o ha caducado. Solicita otro.');
      return t;
    }
    comprobarEnlace(token, tipo) { const t = this._token(token, tipo); return { nombre: this.nombreUsuario(t.idUsuario) }; }
    restablecerContrasena(token, nueva, tipo = 'RECUPERACION') {
      const t = this._token(token, tipo);
      const u = this.almacen.usuario(t.idUsuario);
      u.cambiarContrasena(nueva);
      t.usado = true;
      this._auditar(tipo === 'ACTIVACION' ? 'Activar cuenta' : 'Restablecer contraseña', 'Usuario', u.id);
      this._guardar();
      return u;
    }

    /** Menú según el perfil (NFR-07: el control real está en cada fachada). */
    menu() {
      const u = this.usuarioActual();
      if (!u) return [];
      const grupos = [];
      Permisos.PANTALLAS.filter((p) => p.menu && u.rango >= p.rango).forEach((p) => {
        let g = grupos.find((x) => x.nombre === p.menu);
        if (!g) grupos.push((g = { nombre: p.menu, pantallas: [] }));
        g.pantallas.push(p);
      });
      return grupos;
    }
    puedeVerPantalla(codigo) { return Permisos.puedeVerPantalla(this.usuarioActual(), codigo); }
    pantalla(codigo) { return Permisos.pantalla(codigo); }

    /* --------- demostración */
    avanzarFecha(fecha) {
      if (!this.usuarioActual()) throw new T.ErrorPermiso('inicia sesión');
      if (!Fecha.valida(fecha) || fecha <= this.hoy) throw new ErrorNegocio('Elige una fecha posterior a hoy.', 'fecha');
      if (Fecha.diasEntre(this.hoy, fecha) > 400) throw new ErrorNegocio('Como máximo, 400 días.', 'fecha');
      return this.ctx.sistema.planificador.avanzarHasta(fecha);
    }
    restablecerDemostracion() {
      const sesion = this.almacen.estado.sesion;
      this.ctx.sistema.cargarDatosIniciales();
      this.almacen.estado.sesion = sesion;
      this._guardar();
    }
  }

  /** Actor «Planificador del sistema»: ejecuta las tareas de cada día sin intervención de un usuario. */
  class Planificador {
    constructor(sistema) { this.sistema = sistema; }
    get ctx() { return this.sistema.ctx; }
    avanzarHasta(fecha) {
      const antes = { facturas: this.ctx.almacen.lista('facturas').length, avisos: this.ctx.almacen.lista('notificaciones').length };
      while (this.ctx.reloj.hoy() < fecha) {
        this.ctx.reloj.fijar(Fecha.sumarDias(this.ctx.reloj.hoy(), 1));
        this.ejecutarTareasDelDia();
      }
      this.ctx.almacen.guardar();
      return { hoy: this.ctx.reloj.hoy(), facturasNuevas: this.ctx.almacen.lista('facturas').length - antes.facturas, avisosNuevos: this.ctx.almacen.lista('notificaciones').length - antes.avisos };
    }
    ejecutarTareasDelDia() {
      const s = this.sistema, a = this.ctx.almacen, hoy = this.ctx.reloj.hoy();
      this.ctx.comoSistema = true;
      try {
        a.lista('suscripciones').forEach((x) => x.actualizarEstado(hoy));
        a.lista('clientes').filter((c) => c.estado === EstadoCliente.PENDIENTE_ACTIVACION && c.fechaInicio && c.fechaInicio <= hoy).forEach((c) => {
          c.activar(); c.registrarEvento(hoy, 'Cliente activado (inicio futuro alcanzado)');
          s.fachadaSesion._notificar(c.idResponsable, CategoriaNotificacion.TAREAS, c.nombreComercial + ' empieza hoy su suscripción', { tipo: 'Cliente', id: c.id });
        });
        a.lista('facturas').forEach((f) => { if (f.marcarVencida(hoy)) f.registrarHistorial(hoy, 'VENCIDA'); });
        if (Fecha.dia(hoy) === 1) s.fachadaFacturacion.generarRecurrentes(Fecha.periodo(hoy)); // CU-11, día 1
        s.fachadaFacturacion.ejecutarRecordatorios(); // CU-20
        s.fachadaCobros.consultarPagos(); // CU-16 FA-1
        s.fachadaAdministracion.evaluarAlertas(); // CU-23
        const e = a.agregar('ejecuciones', new EjecucionTarea({ id: a.nuevoId('ej'), tipo: TipoEjecucion.COPIA_SEGURIDAD, inicio: hoy + 'T03:00' }));
        e.terminar(hoy + 'T03:02', 'Copia diaria completa');
      } finally { this.ctx.comoSistema = false; }
    }
  }

  Object.assign(T, { FachadaSesion, Planificador, CODIGO_DOBLE_FACTOR });
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
