/*
 * Piezas comunes de la capa de aplicación: Reloj (fecha de trabajo de la demostración),
 * ResultadoOperacion (resultado explícito de SEC_04) y FachadaBase (sesión, permisos, auditoría y guardado).
 */
(function (T) {
  'use strict';
  const { Permisos, EventoAuditoria, Notificacion, ErrorNegocio } = T;

  /** Fecha de trabajo: por defecto la de los bocetos (8/12/2026). Se puede avanzar para ver el planificador. */
  class Reloj {
    constructor(almacen, horaFija = null) { this.almacen = almacen; this.horaFija = horaFija; }
    hoy() { return this.almacen.estado.hoy; }
    ahora() {
      if (this.horaFija) return this.hoy() + 'T' + this.horaFija;
      const d = new Date();
      return this.hoy() + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }
    fijar(fecha) { this.almacen.estado.hoy = fecha; }
  }

  /** Resultado explícito de una operación (SEC_04): correcto, o error con su causa e identificador. */
  class ResultadoOperacion {
    constructor(correcto, causa = '', extra = {}) { this.correcto = correcto; this.causa = causa; Object.assign(this, extra); }
    static ok(causa, extra) { return new ResultadoOperacion(true, causa, extra); }
    static error(causa, extra) { return new ResultadoOperacion(false, causa, extra); }
  }

  // Usuario que representa al Planificador del sistema (actor no humano de la Entrega 1).
  const PLANIFICADOR = Object.freeze({ id: null, nombre: 'Planificador del sistema', rango: 99, rol: 'Sistema', esAdministrador: () => true, esSuperadministrador: () => true });

  class FachadaBase {
    /** @param ctx { almacen, reloj, sistema } compartido por todas las fachadas */
    constructor(ctx) { this.ctx = ctx; }
    get almacen() { return this.ctx.almacen; }
    get reloj() { return this.ctx.reloj; }
    get hoy() { return this.ctx.reloj.hoy(); }

    /** Usuario con sesión iniciada (o el Planificador cuando la tarea la lanza el sistema). */
    _actor() {
      if (this.ctx.comoSistema) return PLANIFICADOR;
      const id = this.almacen.estado.sesion;
      const u = id && this.almacen.usuario(id);
      return u && u.estado === T.EstadoUsuario.ACTIVO ? u : null;
    }
    /** Comprueba el perfil para la operación (NFR-07). Lanza ErrorPermiso «Sin permiso…». */
    _comprobar(operacion) { return Permisos.comprobar(this._actor(), operacion); }
    _comprobarCliente(usuario, cliente) { Permisos.comprobarCliente(usuario, cliente); return cliente; }
    _cliente(id) { const c = this.almacen.cliente(id); if (!c) throw new ErrorNegocio('Cliente no encontrado.'); return c; }
    _factura(id) { const f = this.almacen.factura(id); if (!f) throw new ErrorNegocio('Factura no encontrada.'); return f; }
    _clientesVisibles(u) { return this.almacen.lista('clientes').filter((c) => Permisos.veCliente(u, c)); }

    _auditar(accion, entidad, idEntidad, anteriores = null, nuevos = null, idError = null) {
      const u = this._actor();
      this.almacen.agregar('auditoria', new EventoAuditoria({
        id: this.almacen.nuevoId('a'), fechaHora: this.reloj.ahora(), accion, entidad, idEntidad,
        valoresAnteriores: anteriores, valoresNuevos: nuevos, idError, idAutor: u ? u.id : null,
      }));
    }
    _notificar(idUsuario, categoria, mensaje, elemento = null, requiereAccion = false) {
      const u = this.almacen.usuario(idUsuario);
      if (!u) return null;
      return this.almacen.agregar('notificaciones', new Notificacion({
        id: this.almacen.nuevoId('n'), idDestinatario: idUsuario, categoria, mensaje, elementoRelacionado: elemento,
        fecha: this.reloj.ahora(), requiereAccion, canales: u.canalesPara(categoria),
      }));
    }
    _notificarAdministradores(categoria, mensaje, elemento, excepto = null, minimo = Permisos.ADMIN) {
      this.almacen.lista('usuarios').filter((u) => u.rango >= minimo && u.estado === T.EstadoUsuario.ACTIVO && u.id !== excepto)
        .forEach((u) => this._notificar(u.id, categoria, mensaje, elemento, true));
    }
    /** FE-2 de varios CU: error técnico con identificador para soporte. */
    _registrarErrorIntegracion(origen, descripcion) {
      const idError = 'E-' + this.hoy().replace(/-/g, '') + '-' + String(this.almacen.lista('erroresIntegracion').length + 1).padStart(4, '0');
      this.almacen.agregar('erroresIntegracion', { id: idError, fecha: this.reloj.ahora(), origen, descripcion });
      this._auditar('Error de integración', origen, null, null, { descripcion }, idError);
      return idError;
    }
    _guardar() { this.almacen.guardar(); }
    nombreUsuario(id) { const u = id && this.almacen.usuario(id); return u ? u.nombre : 'Sistema'; }
    nombreCliente(id) { const c = id && this.almacen.cliente(id); return c ? c.nombreComercial : '—'; }
  }

  Object.assign(T, { Reloj, ResultadoOperacion, FachadaBase, PLANIFICADOR });
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
