/*
 * Capa de aplicación · FachadaSeguimiento (bloque E): CU-23, CU-25, CU-26 y CU-29.
 */
(function (T) {
  'use strict';
  const {
    FachadaBase, Permisos, ErrorNegocio, Dinero, Fecha, Incidencia, Comentario, Informe, ConfiguracionSistema,
    EstadoMovimiento, EstadoIncidencia, TipoIncidencia, CategoriaNotificacion, EstadoUsuario, FormatoInforme,
  } = T;

  class FachadaSeguimiento extends FachadaBase {
    /* =========================================================== CU-29 trabajo diario (UI-03) */
    trabajoDiario() {
      const u = this._comprobar('trabajo.consultar');
      const hoy = this.hoy, pronto = Fecha.sumarDias(hoy, 7);
      const propio = (c) => c && c.idResponsable === u.id;
      const visibles = this.almacen.lista('facturas').map((f) => ({ factura: f, cliente: this.almacen.cliente(f.idCliente), estado: f.estadoVisible(hoy) }))
        .filter((x) => Permisos.veCliente(u, x.cliente) && x.factura.estaPendienteDeCobro());
      const cobros = this.ctx.sistema.fachadaCobros.listarMovimientos('pendientes');
      const entregas = this.almacen.lista('incidencias').filter((i) => i.abierta && i.tipo === TipoIncidencia.ENTREGA && (u.rango >= Permisos.ADMIN || i.idResponsable === u.id))
        .map((i) => ({ incidencia: i, cliente: this.almacen.cliente(i.idCliente), comunicacion: i.elemento && this.almacen.comunicacion(i.elemento.idComunicacion) }));
      return {
        hoy, usuario: u,
        vencidas: visibles.filter((x) => x.factura.estaVencida(hoy)).sort((a, b) => a.factura.fechaVencimiento.localeCompare(b.factura.fechaVencimiento)),
        vencenPronto: visibles.filter((x) => !x.factura.estaVencida(hoy) && x.factura.fechaVencimiento <= pronto && (u.rango < Permisos.ADMIN || propio(x.cliente))).sort((a, b) => a.factura.fechaVencimiento.localeCompare(b.factura.fechaVencimiento)),
        cobrosPendientes: cobros,
        problemasEntrega: entregas,
        aprobaciones: u.rango >= Permisos.ADMIN ? this.ctx.sistema.fachadaAdministracion.bandejaAprobaciones().filter((a) => a.puedeDecidir) : this._misSolicitudes(u),
        tareas: this.ctx.sistema.fachadaClientes.misTareas(),
      };
    }
    _misSolicitudes(u) {
      return [
        ...this.almacen.lista('solicitudesDescuento').filter((d) => d.idSolicitante === u.id && d.abierta).map((d) => ({ tipo: 'Descuento', texto: 'Descuento de ' + d.descripcion() + ' · ' + this.nombreCliente(d.idCliente), estado: d.estado, ruta: '#/clientes/' + d.idCliente })),
        ...this.almacen.lista('aprobaciones').filter((a) => a.idSolicitante === u.id && a.abierta).map((a) => ({ tipo: 'Factura retenida', texto: 'Factura de ' + this.nombreCliente(this.almacen.factura(a.idFactura).idCliente) + ' · ' + a.motivoRetencion, estado: a.estado, ruta: '#/facturas/' + a.idFactura })),
      ];
    }
    /** Contadores del menú. */
    contadores() {
      const u = this._actor();
      if (!u) return {};
      return {
        avisos: this.almacen.lista('notificaciones').filter((n) => n.idDestinatario === u.id && !n.leida && n.canales.app !== false).length,
        incidencias: this.almacen.lista('incidencias').filter((i) => i.abierta && i.idResponsable === u.id).length,
        cobros: this.ctx.sistema.fachadaCobros.listarMovimientos('pendientes').length,
        aprobaciones: u.rango >= Permisos.ADMIN ? this.ctx.sistema.fachadaAdministracion.bandejaAprobaciones().filter((a) => a.puedeDecidir).length : 0,
      };
    }

    /* =========================================================== CU-23 notificaciones (UI-18) */
    notificaciones(filtro = 'todas') {
      const u = this._comprobar('notificaciones.gestionar');
      return this.almacen.lista('notificaciones').filter((n) => n.idDestinatario === u.id && n.canales.app !== false
        && (filtro === 'todas' || (filtro === 'sinLeer' && !n.leida) || (filtro === 'accion' && n.requiereAccion && !n.resuelta)))
        .sort((a, b) => b.fecha.localeCompare(a.fecha));
    }
    _notificacion(id) { const u = this._comprobar('notificaciones.gestionar'); const n = this.almacen.buscar('notificaciones', id); if (!n || n.idDestinatario !== u.id) throw new ErrorNegocio('Aviso no encontrado.'); return n; }
    marcarLeida(id) { this._notificacion(id).marcarLeida(); this._guardar(); }
    marcarResuelta(id) { this._notificacion(id).marcarResuelta(); this._guardar(); }
    marcarTodasLeidas() { this.notificaciones('sinLeer').forEach((n) => n.marcarLeida()); this._guardar(); }
    preferencias() {
      const u = this._comprobar('notificaciones.gestionar');
      return Object.keys(CategoriaNotificacion).map((k) => ({ categoria: k, canales: u.canalesPara(k) }));
    }
    /** FR-24: cada usuario elige qué avisos ve en la aplicación, cuáles por correo y cuáles en el resumen diario. */
    guardarPreferencias(prefs) {
      const u = this._comprobar('notificaciones.gestionar');
      Object.entries(prefs).forEach(([k, v]) => { if (CategoriaNotificacion[k]) u.preferenciasNotificacion[k] = { app: !!v.app, email: !!v.email, resumen: !!v.resumen }; });
      this._auditar('Cambiar preferencias de avisos', 'Usuario', u.id);
      this._guardar();
    }

    /* =========================================================== CU-25 incidencias y comentarios (UI-17) */
    incidencias(f = {}) {
      const u = this._comprobar('incidencias.gestionar');
      return this.almacen.lista('incidencias').map((i) => ({ incidencia: i, cliente: this.almacen.cliente(i.idCliente), responsable: this.nombreUsuario(i.idResponsable) }))
        .filter(({ incidencia: i, cliente: c }) => (!c || Permisos.veCliente(u, c) || i.idResponsable === u.id)
          && (!f.estado || (f.estado === 'abiertas' ? i.abierta : i.estado === f.estado)) && (!f.tipo || i.tipo === f.tipo) && (!f.mias || i.idResponsable === u.id))
        .sort((a, b) => (b.incidencia.abierta - a.incidencia.abierta) || b.incidencia.fechaCreacion.localeCompare(a.incidencia.fechaCreacion));
    }
    obtenerIncidencia(id) {
      const u = this._comprobar('incidencias.gestionar');
      const i = this.almacen.incidencia(id);
      if (!i) throw new ErrorNegocio('Incidencia no encontrada.');
      const c = this.almacen.cliente(i.idCliente);
      if (c && !Permisos.veCliente(u, c) && i.idResponsable !== u.id) throw new T.ErrorPermiso('la incidencia es de un cliente que no tienes asignado');
      const com = i.elemento && i.elemento.idComunicacion ? this.almacen.comunicacion(i.elemento.idComunicacion) : null;
      return {
        incidencia: i, cliente: c, responsable: this.nombreUsuario(i.idResponsable), comunicacion: com,
        factura: i.elemento && i.elemento.idFactura ? this.almacen.factura(i.elemento.idFactura) : null,
        contactos: c ? c.contactos.filter((x) => x.activo) : [],
        comentarios: this.almacen.lista('comentarios').filter((x) => x.idIncidencia === i.id).map((x) => ({ comentario: x, autor: this.nombreUsuario(x.idAutor) })),
        usuarios: this.almacen.lista('usuarios').filter((x) => x.estado === EstadoUsuario.ACTIVO).map((x) => ({ id: x.id, nombre: x.nombre, alias: '@' + x.correoCorporativo.split('@')[0] })),
      };
    }
    crearIncidencia(d) {
      const u = this._comprobar('incidencias.gestionar');
      const e = Incidencia.validar(d); const campo = Object.keys(e)[0];
      if (campo) throw new ErrorNegocio(e[campo], campo);
      const c = d.idCliente ? this._comprobarCliente(u, this._cliente(d.idCliente)) : null;
      const i = this.almacen.agregar('incidencias', new Incidencia({
        id: this.almacen.nuevoId('i'), codigo: this.almacen.nuevoCodigoIncidencia(), tipo: d.tipo, descripcion: d.descripcion, prioridad: d.prioridad,
        fechaCreacion: this.reloj.ahora(), idCliente: c ? c.id : null, idResponsable: d.idResponsable || (c ? c.idResponsable : u.id),
        elemento: d.idFactura ? { tipo: 'Factura', id: d.idFactura, idFactura: d.idFactura } : null, adjuntos: d.adjunto ? [d.adjunto] : [],
      }));
      if (i.idResponsable !== u.id) this._notificar(i.idResponsable, CategoriaNotificacion.TAREAS, 'Te han asignado la incidencia ' + i.codigo, { tipo: 'Incidencia', id: i.id }, true);
      this._auditar('Crear incidencia', 'Incidencia', i.id, null, { codigo: i.codigo, tipo: i.tipo });
      this._guardar();
      return i;
    }
    _incidenciaEditable(id) { const d = this.obtenerIncidencia(id); return d.incidencia; }
    asignarIncidencia(id, idUsuario) {
      const i = this._incidenciaEditable(id);
      if (!this.almacen.usuario(idUsuario)) throw new ErrorNegocio('Usuario no encontrado.');
      i.asignar(idUsuario);
      this._notificar(idUsuario, CategoriaNotificacion.TAREAS, 'Te han asignado la incidencia ' + i.codigo, { tipo: 'Incidencia', id: i.id }, true);
      this._auditar('Asignar incidencia', 'Incidencia', i.id, null, { responsable: this.nombreUsuario(idUsuario) });
      this._guardar();
    }
    cambiarEstadoIncidencia(id, estado, comentario) {
      const i = this._incidenciaEditable(id);
      const antes = i.estado;
      if (estado === EstadoIncidencia.RESUELTA) i.resolver(comentario); else i.cambiarEstado(estado);
      this._auditar('Cambiar estado de incidencia', 'Incidencia', i.id, { estado: antes }, { estado: i.estado });
      this._guardar();
    }
    cambiarPrioridad(id, prioridad) { const i = this._incidenciaEditable(id); if (!T.Prioridad[prioridad]) throw new ErrorNegocio('Prioridad no válida.'); i.prioridad = prioridad; this._guardar(); }
    adjuntar(id, nombre) { const i = this._incidenciaEditable(id); i.adjuntar(nombre); this._guardar(); }
    /** Comentario interno (BR-20). Las menciones avisan a través de PD-06 (Comentario es sujeto observable). */
    comentar(id, texto) {
      const u = this._comprobar('incidencias.gestionar');
      const i = this._incidenciaEditable(id);
      const usuarios = this.almacen.lista('usuarios').filter((x) => x.estado === EstadoUsuario.ACTIVO);
      const c = new Comentario({ id: this.almacen.nuevoId('cmt'), idIncidencia: i.id, idAutor: u.id, texto, fecha: this.reloj.ahora(), idsMencionados: Comentario.extraerMenciones(texto, usuarios) });
      this.ctx.observadores.forEach((o) => c.suscribir(o));
      c.publicar();
      this.almacen.agregar('comentarios', c);
      this._guardar();
      return c;
    }

    /* =========================================================== CU-26 informes (UI-19) */
    /** FR-25: filtros por periodo, cliente, responsable, país, sector, estado, tipo y moneda; respeta los permisos. */
    generarInforme(filtros = {}, formato = FormatoInforme.CSV) {
      const u = this._comprobar('informes.generar');
      if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) throw new ErrorNegocio('La fecha inicial es posterior a la final.', 'desde');
      const filas = this.almacen.lista('facturas').filter((f) => f.estaEmitida()).map((f) => ({ f, c: this.almacen.cliente(f.idCliente), estado: f.estadoVisible(this.hoy) }))
        .filter(({ f, c, estado }) => Permisos.veCliente(u, c)
          && (!filtros.desde || f.fechaEmision >= filtros.desde) && (!filtros.hasta || f.fechaEmision <= filtros.hasta)
          && (!filtros.idCliente || c.id === filtros.idCliente) && (!filtros.idResponsable || c.idResponsable === filtros.idResponsable)
          && (!filtros.pais || c.pais === filtros.pais) && (!filtros.sector || c.sector === filtros.sector) && (!filtros.estado || estado === filtros.estado)
          && (!filtros.tipo || f.tipo === filtros.tipo) && (!filtros.moneda || f.moneda === filtros.moneda) && (!filtros.idCentroCoste || c.idCentroCoste === filtros.idCentroCoste))
        .sort((a, b) => a.f.fechaEmision.localeCompare(b.f.fechaEmision));
      const monedas = [...new Set(filas.map((x) => x.f.moneda))];
      const resumen = {};
      monedas.forEach((m) => {
        const l = filas.filter((x) => x.f.moneda === m);
        const facturado = Dinero.sumarTodos(l.map((x) => x.f.total), m);
        const cobrado = Dinero.sumarTodos(l.map((x) => x.f.cobrado), m);
        resumen[m] = { facturas: l.length, facturado, cobrado, pendiente: Dinero.sumarTodos(l.filter((x) => x.f.estaPendienteDeCobro()).map((x) => x.f.saldoPendiente), m) };
      });
      const inf = new Informe({ id: this.almacen.nuevoId('inf'), idUsuario: u.id, filtros, formato });
      inf.generar(['Número', 'Cliente', 'Responsable', 'Emisión', 'Vencimiento', 'Tipo', 'Estado', 'Moneda', 'Total', 'Cobrado', 'Pendiente'],
        filas.map(({ f, c, estado }) => [f.numero, c.nombreComercial, this.nombreUsuario(c.idResponsable), Fecha.formatear(f.fechaEmision), Fecha.formatear(f.fechaVencimiento), f.tipo, estado, f.moneda, f.total.formatear(), f.cobrado.formatear(), f.estaPendienteDeCobro() ? f.saldoPendiente.formatear() : '0,00']),
        resumen, this.reloj.ahora(), ConfiguracionSistema.obtenerInstancia().diasConservacionInformes);
      this.almacen.agregar('informes', inf);
      this._auditar('Generar informe', 'Informe', inf.id, null, { filas: inf.filas.length, formato });
      this._guardar();
      return inf;
    }
    informesGenerados() {
      const u = this._comprobar('informes.generar');
      return this.almacen.lista('informes').filter((i) => i.idUsuario === u.id).map((i) => ({ informe: i, caducado: i.caducado(this.hoy) })).sort((a, b) => b.informe.fechaGeneracion.localeCompare(a.informe.fechaGeneracion));
    }
    obtenerInforme(id) {
      const u = this._comprobar('informes.generar');
      const i = this.almacen.buscar('informes', id);
      if (!i || i.idUsuario !== u.id) throw new ErrorNegocio('Informe no encontrado.');
      return i;
    }
    exportarInforme(id) {
      const i = this.obtenerInforme(id);
      if (i.caducado(this.hoy)) throw new ErrorNegocio('El informe ha caducado; regenéralo (FR-37).');
      return i.exportar();
    }
    /** FR-37: regenera con los mismos filtros si los datos y permisos lo permiten. */
    regenerarInforme(id) { const i = this.obtenerInforme(id); return this.generarInforme(i.filtros, i.formato); }
  }

  T.FachadaSeguimiento = FachadaSeguimiento;
  void EstadoMovimiento;
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
