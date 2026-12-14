/*
 * Capa de aplicación · FachadaClientes (bloques A y B): CU-01, CU-03, CU-04, CU-05, CU-06, CU-07 y CU-15.
 * Misma idea que PD-03: una operación por petición de la interfaz; las reglas, en el dominio.
 */
(function (T) {
  'use strict';
  const {
    FachadaBase, Permisos, ErrorNegocio, Dinero, Fecha, Cliente, Contacto, Tarea, ExcepcionComercial, ImportacionCSV, Suscripcion,
    SolicitudDescuento, RevisionTarifaAnual, FiltroGuardado, EstadoCliente, EstadoTarea, TipoExcepcion, EstadoFila, EstadoSuscripcion,
    SinProrrateo, PrimerMesGratis, ProrrateoEstandar, CategoriaNotificacion, TipoDescuento,
  } = T;

  class FachadaClientes extends FachadaBase {
    /* =========================================================== CU-15 búsqueda y listado (UI-04) */
    buscarClientes(c = {}) {
      const u = this._comprobar('clientes.consultar');
      const t = String(c.texto || '').trim().toLowerCase();
      const favs = this.almacen.favoritosDe(u.id);
      return this._clientesVisibles(u).map((cl) => {
        const facturas = this.almacen.lista('facturas').filter((f) => f.idCliente === cl.id);
        const pendientes = facturas.filter((f) => f.estaPendienteDeCobro());
        const vencidas = pendientes.filter((f) => f.estaVencida(this.hoy));
        const estadoCobro = vencidas.length ? 'IMPAGADA' : pendientes.length ? 'PENDIENTE' : 'AL_DIA';
        return { cliente: cl, responsable: this.nombreUsuario(cl.idResponsable), favorito: favs.includes(cl.id), pendiente: Dinero.sumarTodos(pendientes.map((f) => f.saldoPendiente), cl.moneda), estadoCobro };
      }).filter(({ cliente: cl, favorito, estadoCobro }) =>
        (!t || [cl.nombreComercial, cl.razonSocial, cl.identificadorFiscal, ...cl.contactos.map((x) => x.nombre + ' ' + x.correo)].join(' ').toLowerCase().includes(t)
          || this.almacen.lista('facturas').some((f) => f.idCliente === cl.id && f.numero && f.numero.toLowerCase().includes(t)))
        && (!c.sector || cl.sector === c.sector) && (!c.etiqueta || cl.etiquetas.includes(c.etiqueta)) && (!c.estado || cl.estado === c.estado)
        && (!c.estadoCobro || estadoCobro === c.estadoCobro) && (!c.soloFavoritos || favorito) && (!c.idResponsable || cl.idResponsable === c.idResponsable))
        .sort((a, b) => (b.favorito - a.favorito) || a.cliente.nombreComercial.localeCompare(b.cliente.nombreComercial));
    }
    opcionesFiltro() {
      const u = this._comprobar('clientes.consultar');
      const cs = this._clientesVisibles(u);
      return {
        sectores: [...new Set(cs.map((c) => c.sector).filter(Boolean))].sort(),
        etiquetas: [...new Set(cs.flatMap((c) => c.etiquetas))].sort(),
        responsables: this.almacen.lista('usuarios').filter((x) => x.estado === T.EstadoUsuario.ACTIVO).map((x) => ({ id: x.id, nombre: x.nombre, rol: x.rol })),
        centros: this.almacen.lista('centrosCoste').filter((x) => x.activo).map((x) => ({ id: x.id, nombre: x.nombre })),
      };
    }
    /** UR-07, FR-28: buscador global (clientes, contactos, NIF, facturas, incidencias), respetando los permisos. */
    busquedaGlobal(q) {
      const u = this._comprobar('clientes.consultar');
      const t = String(q || '').trim().toLowerCase();
      if (t.length < 2) return [];
      const r = [];
      this._clientesVisibles(u).forEach((c) => {
        const contacto = c.contactos.find((x) => (x.nombre + ' ' + x.correo).toLowerCase().includes(t));
        if ([c.nombreComercial, c.razonSocial, c.identificadorFiscal].join(' ').toLowerCase().includes(t) || contacto)
          r.push({ grupo: 'Clientes', texto: c.nombreComercial, detalle: (c.identificadorFiscal || 'sin NIF') + (contacto ? ' · ' + contacto.nombre : ''), ruta: '#/clientes/' + c.id });
        this.almacen.lista('facturas').filter((f) => f.idCliente === c.id && f.numero && f.numero.toLowerCase().includes(t))
          .forEach((f) => r.push({ grupo: 'Facturas', texto: f.numero, detalle: c.nombreComercial + ' · ' + f.total.conMoneda(), ruta: '#/facturas/' + f.id }));
        this.almacen.lista('incidencias').filter((i) => i.idCliente === c.id && (i.codigo + ' ' + i.descripcion).toLowerCase().includes(t))
          .forEach((i) => r.push({ grupo: 'Incidencias', texto: i.codigo, detalle: c.nombreComercial, ruta: '#/incidencias/' + i.id }));
      });
      if (u.rango >= Permisos.ADMIN) this.almacen.lista('usuarios').filter((x) => (x.nombre + ' ' + x.correoCorporativo).toLowerCase().includes(t))
        .forEach((x) => r.push({ grupo: 'Usuarios', texto: x.nombre, detalle: x.rol, ruta: '#/usuarios' }));
      return r.slice(0, 20);
    }
    alternarFavorito(idCliente) {
      const u = this._comprobar('clientes.consultar');
      this._comprobarCliente(u, this._cliente(idCliente)); // FR-44: el acceso rápido no sustituye a los permisos
      const l = this.almacen.favoritosDe(u.id);
      const i = l.indexOf(idCliente);
      if (i >= 0) l.splice(i, 1); else l.push(idCliente);
      this._guardar();
      return i < 0;
    }
    filtrosGuardados(ambito = 'clientes') { const u = this._comprobar('clientes.consultar'); return this.almacen.lista('filtros').filter((f) => f.idUsuario === u.id && f.ambito === ambito); }
    guardarFiltro(nombre, criterios, ambito = 'clientes') {
      const u = this._comprobar('clientes.consultar');
      if (!String(nombre || '').trim()) throw new ErrorNegocio('Ponle un nombre al filtro.', 'nombre');
      const f = this.almacen.agregar('filtros', new FiltroGuardado({ id: this.almacen.nuevoId('fg'), idUsuario: u.id, ambito, nombre: String(nombre).trim(), criterios }));
      this._guardar();
      return f;
    }
    borrarFiltro(id) { const u = this._comprobar('clientes.consultar'); const f = this.almacen.buscar('filtros', id); if (f && f.idUsuario === u.id) { this.almacen.quitar('filtros', f); this._guardar(); } }

    /* =========================================================== UI-05 ficha */
    obtenerFicha(id) {
      const u = this._comprobar('clientes.consultar');
      const c = this._comprobarCliente(u, this._cliente(id));
      const facturas = this.almacen.lista('facturas').filter((f) => f.idCliente === c.id)
        .sort((a, b) => String(b.fechaEmision || b.fechaCreacion).localeCompare(String(a.fechaEmision || a.fechaCreacion)));
      const pendientes = facturas.filter((f) => f.estaPendienteDeCobro());
      return {
        cliente: c, responsable: this.almacen.usuario(c.idResponsable), favorito: this.almacen.favoritosDe(u.id).includes(c.id),
        suscripciones: this.almacen.suscripcionesDe(c.id).map((s) => ({ suscripcion: s, resumen: this._resumenSuscripcion(s) })),
        facturas: facturas.map((f) => ({ factura: f, estado: f.estadoVisible(this.hoy) })),
        pendiente: Dinero.sumarTodos(pendientes.map((f) => f.saldoPendiente), c.moneda),
        vencido: Dinero.sumarTodos(pendientes.filter((f) => f.estaVencida(this.hoy)).map((f) => f.saldoPendiente), c.moneda),
        descuentos: this.almacen.lista('solicitudesDescuento').filter((d) => d.idCliente === c.id),
        revisiones: this.almacen.lista('revisionesTarifa').filter((r) => r.idCliente === c.id),
        incidencias: this.almacen.lista('incidencias').filter((i) => i.idCliente === c.id),
        centroCoste: c.idCentroCoste ? this.almacen.buscar('centrosCoste', c.idCentroCoste) : null,
        duplicado: c.comprobarDuplicado(this.almacen.lista('clientes')),
        excepciones: c.excepciones.map((x) => ({ excepcion: x, estado: x.pendiente ? 'PENDIENTE' : x.aprobada ? 'APROBADA' : 'RECHAZADA', solicitante: this.nombreUsuario(x.idSolicitante), aprobador: x.idAprobador ? this.nombreUsuario(x.idAprobador) : '' })),
        puede: { revisarTarifa: Permisos.puede(u, 'tarifas.revisar'), cambiarResponsable: Permisos.puede(u, 'usuarios.gestionar') },
      };
    }
    _resumenSuscripcion(s) {
      const p = [];
      if (s.fechaInicio > this.hoy) p.push('Empieza el ' + Fecha.formatear(s.fechaInicio));
      if (s.fechaInicioPausa) p.push('Pausa ' + (s.fechaInicioPausa > this.hoy ? 'programada desde ' : 'desde ') + Fecha.formatear(s.fechaInicioPausa) + (s.fechaReactivacionPrevista ? ' hasta ' + Fecha.formatear(s.fechaReactivacionPrevista) : '') + ' · ' + s.motivoPausa);
      if (s.fechaBaja) p.push('Baja ' + (s.fechaBaja > this.hoy ? 'programada para el ' : 'desde el ') + Fecha.formatear(s.fechaBaja) + ' · ' + s.motivoBaja);
      if (!(s.politica instanceof ProrrateoEstandar)) p.push('Primer periodo: ' + s.politica.nombre.toLowerCase());
      return p.join(' · ');
    }

    /* =========================================================== CU-01 alta y edición (UI-06) */
    /** FR-11: muestra el cálculo del primer periodo antes de confirmar; FR-27: avisa de duplicados. */
    previsualizarAlta(d) {
      this._comprobar('clientes.gestionar');
      const errores = { ...Cliente.validar(d), ...this._erroresSuscripcion(d) };
      const dup = d.identificadorFiscal ? this.almacen.lista('clientes').find((c) => c.id !== d.id && c.identificadorFiscal === String(d.identificadorFiscal).trim().toUpperCase()) : null;
      let calculo = null;
      if (d.plan && !errores.precioVigente && !errores.fechaInicio && d.precioVigente) {
        const inicio = d.excepcion === TipoExcepcion.INICIO_FUTURO && Fecha.valida(d.fechaInicioFutura) ? d.fechaInicioFutura : d.fechaInicio;
        const s = new Suscripcion({ plan: d.plan, precioVigente: Dinero.de(d.precioVigente, d.moneda || 'EUR'), fechaInicio: inicio, moneda: d.moneda || 'EUR' });
        const periodo = Fecha.periodo(inicio);
        const estandar = s.calcularProrrateo(periodo);
        const dm = Fecha.diasDelMes(inicio);
        calculo = { periodo, nombrePeriodo: Fecha.nombrePeriodo(periodo), dias: dm - Fecha.dia(inicio) + 1, diasMes: dm, estandar, mensualidad: s.precioVigente, siguiente: Fecha.nombrePeriodo(Fecha.periodoSiguiente(periodo)) };
        if (d.excepcion === TipoExcepcion.SIN_PRORRATEO || d.excepcion === TipoExcepcion.PRIMER_MES_GRATIS) {
          s.asignarPolitica(d.excepcion === TipoExcepcion.SIN_PRORRATEO ? new SinProrrateo() : new PrimerMesGratis());
          calculo.conExcepcion = s.calcularProrrateo(periodo);
          calculo.nombreExcepcion = s.politica.nombre;
        }
      }
      return { errores, duplicado: dup ? { id: dup.id, nombre: dup.nombreComercial } : null, calculo };
    }
    _erroresSuscripcion(d) {
      if (!d.plan && !d.precioVigente) return {};
      const e = Suscripcion.validar({ plan: d.plan, precioVigente: d.precioVigente, fechaInicio: d.fechaInicio });
      if (d.excepcion === TipoExcepcion.INICIO_FUTURO && (!Fecha.valida(d.fechaInicioFutura) || d.fechaInicioFutura <= this.hoy)) e.fechaInicioFutura = 'Fecha futura posterior a hoy.';
      return e;
    }
    darDeAltaCliente(d) {
      const u = this._comprobar('clientes.gestionar');
      const pv = this.previsualizarAlta(d);
      const e = { ...pv.errores, ...Contacto.validar({ nombre: d.nombreContacto, correo: d.correoContacto }) };
      if (e.nombre) { e.nombreContacto = e.nombre; delete e.nombre; }
      if (e.correo) { e.correoContacto = e.correo; delete e.correo; }
      const campo = Object.keys(e)[0];
      if (campo) throw new ErrorNegocio(e[campo], campo);
      if (pv.duplicado && !d.confirmarDuplicado) throw new ErrorNegocio('Ya existe ' + pv.duplicado.nombre + ' con el mismo NIF. Revisa si es el mismo cliente; no se fusionan automáticamente (FR-27).', 'identificadorFiscal');
      const idResponsable = u.rango >= Permisos.ADMIN && d.idResponsable ? d.idResponsable : u.id;
      const futuro = d.excepcion === TipoExcepcion.INICIO_FUTURO;
      const inicio = futuro ? d.fechaInicioFutura : (d.fechaInicio || this.hoy);
      const c = new Cliente({ ...d, id: this.almacen.nuevoId('c'), idResponsable, fechaInicio: inicio, estado: futuro ? EstadoCliente.PENDIENTE_ACTIVACION : EstadoCliente.ACTIVO, etiquetas: d.etiquetas ? String(d.etiquetas).split(',').map((x) => x.trim()).filter(Boolean) : [] });
      c.agregarContacto(new Contacto({ id: this.almacen.nuevoId('ct'), nombre: d.nombreContacto, correo: d.correoContacto, idioma: d.idiomaContacto || c.idioma, consentimientoWhatsApp: !!d.whatsapp, tipos: ['FACTURACION', 'IMPAGOS'] }));
      c.registrarEvento(this.hoy, 'Alta del cliente' + (c.datosFiscalesIncompletos ? ' (datos fiscales incompletos)' : ''));
      this.almacen.agregar('clientes', c);
      if (d.plan) {
        const s = this.almacen.agregar('suscripciones', new Suscripcion({ id: this.almacen.nuevoId('s'), idCliente: c.id, plan: d.plan, precioVigente: Dinero.de(d.precioVigente, c.moneda), fechaInicio: inicio, moneda: c.moneda }));
        s.actualizarEstado(this.hoy);
      }
      if (d.excepcion) {
        const x = new ExcepcionComercial({ id: this.almacen.nuevoId('x'), tipo: d.excepcion, fechaInicioFutura: futuro ? inicio : null, idSolicitante: u.id, fechaSolicitud: this.reloj.ahora() });
        c.agregarExcepcion(x);
        c.registrarEvento(this.hoy, 'Excepción comercial «' + d.excepcion.toLowerCase().replace(/_/g, ' ') + '» registrada' + (x.efectoEconomico ? ', pendiente de aprobación' : ''));
        if (x.efectoEconomico) this._notificarAdministradores(CategoriaNotificacion.APROBACIONES, 'Excepción «' + d.excepcion.toLowerCase().replace(/_/g, ' ') + '» de ' + c.nombreComercial + ' pendiente de aprobación', { tipo: 'Cliente', id: c.id }, u.id);
      }
      this._auditar('Alta de cliente', 'Cliente', c.id, null, { nombre: c.nombreComercial, nif: c.identificadorFiscal, responsable: this.nombreUsuario(idResponsable) });
      this._guardar();
      return c;
    }
    editarCliente(id, d) {
      const u = this._comprobar('clientes.gestionar');
      const c = this._comprobarCliente(u, this._cliente(id));
      const e = Cliente.validar({ ...c, ...d });
      const campo = Object.keys(e)[0];
      if (campo) throw new ErrorNegocio(e[campo], campo);
      const antes = { nombreComercial: c.nombreComercial, identificadorFiscal: c.identificadorFiscal, domicilioFiscal: c.domicilioFiscal, vencimientoPactadoDias: c.vencimientoPactadoDias };
      const nif = String(d.identificadorFiscal || '').trim().toUpperCase();
      const dup = nif && this.almacen.lista('clientes').find((x) => x.id !== c.id && x.identificadorFiscal === nif);
      if (dup && !d.confirmarDuplicado) throw new ErrorNegocio('Ya existe ' + dup.nombreComercial + ' con el mismo NIF (FR-27).', 'identificadorFiscal');
      c.editar(d);
      if (d.etiquetas !== undefined) c.etiquetas = String(d.etiquetas).split(',').map((x) => x.trim()).filter(Boolean);
      if (d.idCentroCoste !== undefined) c.idCentroCoste = d.idCentroCoste || null;
      c.registrarEvento(this.hoy, 'Datos del cliente modificados por ' + u.nombre);
      this._auditar('Editar cliente', 'Cliente', c.id, antes, { nombreComercial: c.nombreComercial, identificadorFiscal: c.identificadorFiscal, domicilioFiscal: c.domicilioFiscal, vencimientoPactadoDias: c.vencimientoPactadoDias });
      this._guardar();
      return c;
    }
    /** Aprobación de una excepción con efecto económico (CU-01 FA-4 → CU-08): asigna la estrategia (PD-08). */
    aprobarExcepcion(idCliente, idExcepcion) {
      const u = this._comprobar('aprobaciones.decidir');
      const c = this._cliente(idCliente);
      const x = c.excepciones.find((e) => e.id === idExcepcion);
      if (!x || !x.pendiente) throw new ErrorNegocio('La excepción no está pendiente.');
      if (x.idSolicitante === u.id) throw new T.ErrorPermiso('quien aprueba no puede ser quien hizo la solicitud (BR-12)');
      x.aprobar(u);
      const politica = x.tipo === TipoExcepcion.SIN_PRORRATEO ? new SinProrrateo() : new PrimerMesGratis();
      this.almacen.suscripcionesDe(c.id).filter((s) => !this.almacen.facturaDelPeriodo(s.id, Fecha.periodo(s.fechaInicio))).forEach((s) => s.asignarPolitica(politica));
      c.registrarEvento(this.hoy, 'Excepción «' + x.tipo.toLowerCase().replace(/_/g, ' ') + '» aprobada por ' + u.nombre);
      this._notificar(x.idSolicitante, CategoriaNotificacion.APROBACIONES, 'Excepción de ' + c.nombreComercial + ' aprobada', { tipo: 'Cliente', id: c.id });
      this._auditar('Aprobar excepción comercial', 'Cliente', c.id, null, { tipo: x.tipo, politica: politica.nombre });
      this._guardar();
    }
    rechazarExcepcion(idCliente, idExcepcion, motivo) {
      const u = this._comprobar('aprobaciones.decidir');
      const c = this._cliente(idCliente);
      const x = c.excepciones.find((e) => e.id === idExcepcion);
      if (!x || !x.pendiente) throw new ErrorNegocio('La excepción no está pendiente.');
      if (x.idSolicitante === u.id) throw new T.ErrorPermiso('no puedes decidir tu propia solicitud (BR-12)');
      x.rechazar(motivo, u);
      c.registrarEvento(this.hoy, 'Excepción «' + x.tipo.toLowerCase().replace(/_/g, ' ') + '» rechazada: ' + motivo);
      this._notificar(x.idSolicitante, CategoriaNotificacion.APROBACIONES, 'Excepción de ' + c.nombreComercial + ' rechazada: ' + motivo, { tipo: 'Cliente', id: c.id });
      this._auditar('Rechazar excepción comercial', 'Cliente', c.id, null, { tipo: x.tipo, motivo });
      this._guardar();
    }

    /* =========================================================== contactos, etiquetas y tareas (CU-01, CU-04) */
    agregarContacto(idCliente, d) {
      const u = this._comprobar('clientes.gestionar');
      const c = this._comprobarCliente(u, this._cliente(idCliente));
      const e = Contacto.validar(d); const campo = Object.keys(e)[0];
      if (campo) throw new ErrorNegocio(e[campo], campo);
      const ct = new Contacto({ ...d, id: this.almacen.nuevoId('ct'), consentimientoWhatsApp: !!d.whatsapp, tipos: d.tipos && d.tipos.length ? d.tipos : ['FACTURACION'] });
      c.agregarContacto(ct);
      c.registrarEvento(this.hoy, 'Contacto añadido: ' + ct.nombre);
      this._guardar();
      return ct;
    }
    desactivarContacto(idCliente, idContacto) {
      const u = this._comprobar('clientes.gestionar');
      const c = this._comprobarCliente(u, this._cliente(idCliente));
      const ct = c.contacto(idContacto); if (!ct) throw new ErrorNegocio('Contacto no encontrado.');
      ct.desactivar();
      c.registrarEvento(this.hoy, 'Contacto desactivado: ' + ct.nombre + ' (se conserva el histórico, BR-19)');
      this._guardar();
    }
    etiquetar(idCliente, etiqueta) {
      const u = this._comprobar('clientes.gestionar');
      const c = this._comprobarCliente(u, this._cliente(idCliente));
      c.etiquetar(etiqueta); this._guardar();
    }
    quitarEtiqueta(idCliente, etiqueta) {
      const u = this._comprobar('clientes.gestionar');
      const c = this._comprobarCliente(u, this._cliente(idCliente));
      c.quitarEtiqueta(etiqueta); this._guardar();
    }
    agregarTarea(idCliente, descripcion, fechaPrevista) {
      const u = this._comprobar('clientes.tareas');
      const c = this._comprobarCliente(u, this._cliente(idCliente));
      if (!String(descripcion || '').trim()) throw new ErrorNegocio('Describe la tarea.', 'descripcion');
      if (!Fecha.valida(fechaPrevista)) throw new ErrorNegocio('Fecha no válida.', 'fechaPrevista');
      const t = new Tarea({ id: this.almacen.nuevoId('t'), descripcion: String(descripcion).trim(), fechaPrevista });
      c.agregarTarea(t);
      this._guardar();
      return t;
    }
    completarTarea(idCliente, idTarea) {
      const u = this._comprobar('clientes.tareas');
      const c = this._comprobarCliente(u, this._cliente(idCliente));
      const t = c.tarea(idTarea); if (!t) throw new ErrorNegocio('Tarea no encontrada.');
      t.completar(u.id, this.reloj.ahora());
      c.registrarEvento(this.hoy, 'Tarea completada: ' + t.descripcion);
      this._guardar();
    }
    /** FR-32: las tareas son del cliente; cada usuario ve las de sus clientes. */
    misTareas() {
      const u = this._comprobar('clientes.tareas');
      return this.almacen.lista('clientes').filter((c) => c.idResponsable === u.id)
        .flatMap((c) => c.tareas.filter((t) => t.estado === EstadoTarea.PENDIENTE).map((t) => ({ tarea: t, cliente: c })))
        .sort((a, b) => a.tarea.fechaPrevista.localeCompare(b.tarea.fechaPrevista));
    }

    /* =========================================================== CU-03 importar CSV (UI-07) */
    previsualizarImportacion(nombreArchivo, texto) {
      const u = this._comprobar('clientes.importar');
      const imp = new ImportacionCSV({ id: this.almacen.nuevoId('imp'), nombreArchivo, fecha: this.reloj.ahora(), idUsuario: u.id });
      imp.previsualizar(texto, this.almacen.lista('clientes'));
      this.almacen.agregar('importaciones', imp);
      this._guardar();
      return imp;
    }
    _importacion(id) { const u = this._comprobar('clientes.importar'); const i = this.almacen.buscar('importaciones', id); if (!i || i.idUsuario !== u.id) throw new ErrorNegocio('Importación no encontrada.'); return i; }
    obtenerImportacion(id) { return this._importacion(id); }
    corregirFila(id, numeroFila, datos) { const i = this._importacion(id); i.corregir(numeroFila, datos, this.almacen.lista('clientes')); this._guardar(); return i; }
    excluirFila(id, numeroFila) { const i = this._importacion(id); i.excluir(numeroFila); this._guardar(); return i; }
    marcarFilaComoActualizacion(id, numeroFila) { const i = this._importacion(id); i.marcarComoActualizacion(numeroFila, this.almacen.lista('clientes')); this._guardar(); return i; }
    cancelarImportacion(id) { const i = this._importacion(id); i.cancelar(); this._guardar(); }
    confirmarImportacion(id) {
      const u = this._comprobar('clientes.importar');
      const imp = this._importacion(id);
      imp.validar(this.almacen.lista('clientes'));
      const filas = imp.confirmar();
      filas.forEach((f) => {
        const d = f.datos;
        if (f.marcadaComoActualizacion && f.idClienteExistente) {
          const c = this.almacen.cliente(f.idClienteExistente);
          if (!Permisos.veCliente(u, c)) { f.estado = EstadoFila.ERROR; f.motivoError = 'Sin permiso sobre el cliente existente'; return; }
          c.editar(Object.fromEntries(Object.entries(d).filter(([k, v]) => v && k in c)));
          c.registrarEvento(this.hoy, 'Actualizado por importación CSV (' + imp.nombreArchivo + ')');
          imp.actualizados += 1;
          return;
        }
        const c = new Cliente({ ...d, id: this.almacen.nuevoId('c'), idResponsable: u.id, fechaInicio: this.hoy });
        if (d.correoContacto) c.agregarContacto(new Contacto({ id: this.almacen.nuevoId('ct'), nombre: d.nombreContacto || 'Facturación', correo: d.correoContacto, tipos: ['FACTURACION'] }));
        c.registrarEvento(this.hoy, 'Alta por importación CSV (' + imp.nombreArchivo + ')');
        this.almacen.agregar('clientes', c);
        imp.creados += 1;
      });
      imp.rechazados = imp.filas.length - imp.creados - imp.actualizados;
      this._auditar('Importar CSV', 'ImportacionCSV', imp.id, null, { archivo: imp.nombreArchivo, creados: imp.creados, actualizados: imp.actualizados, rechazados: imp.rechazados });
      this._guardar();
      return imp;
    }

    /* =========================================================== CU-05 baja y pausa (UI-08) */
    _suscripcion(id) { const s = this.almacen.suscripcion(id); if (!s) throw new ErrorNegocio('Suscripción no encontrada.'); return s; }
    pausarSuscripcion(idSuscripcion, motivo, desde, reactivacion) {
      const u = this._comprobar('suscripciones.bajaPausa');
      const s = this._suscripcion(idSuscripcion);
      const c = this._comprobarCliente(u, this._cliente(s.idCliente));
      if (desde < this.hoy) throw new ErrorNegocio('La pausa no puede empezar en el pasado.', 'desde');
      s.pausar(motivo, desde, reactivacion || null);
      s.actualizarEstado(this.hoy);
      c.registrarEvento(this.hoy, 'Pausa de ' + s.plan + ' desde el ' + Fecha.formatear(desde) + (reactivacion ? ' hasta el ' + Fecha.formatear(reactivacion) : '') + ': ' + motivo);
      this._auditar('Pausar suscripción', 'Suscripcion', s.id, null, { motivo, desde, reactivacion });
      this._guardar();
      return s;
    }
    reactivarSuscripcion(idSuscripcion) {
      const u = this._comprobar('suscripciones.bajaPausa');
      const s = this._suscripcion(idSuscripcion);
      const c = this._comprobarCliente(u, this._cliente(s.idCliente));
      if (s.fechaBaja && s.fechaBaja <= this.hoy) throw new ErrorNegocio('Una suscripción dada de baja no se reactiva; crea una nueva.');
      s.reactivar(); s.fechaBaja = null; s.motivoBaja = null; s.actualizarEstado(this.hoy);
      c.registrarEvento(this.hoy, 'Suscripción ' + s.plan + ' reactivada');
      this._auditar('Reactivar suscripción', 'Suscripcion', s.id);
      this._guardar();
    }
    darDeBajaSuscripcion(idSuscripcion, fecha, motivo) {
      const u = this._comprobar('suscripciones.bajaPausa');
      const s = this._suscripcion(idSuscripcion);
      const c = this._comprobarCliente(u, this._cliente(s.idCliente));
      if (fecha < this.hoy) throw new ErrorNegocio('La baja no puede ser anterior a hoy.', 'fecha');
      s.darDeBaja(fecha, motivo);
      s.actualizarEstado(this.hoy);
      if (this.almacen.suscripcionesDe(c.id).every((x) => x.fechaBaja && x.fechaBaja <= this.hoy)) c.darDeBaja(fecha);
      const pend = this.almacen.lista('facturas').filter((f) => f.idCliente === c.id && f.estaPendienteDeCobro());
      c.registrarEvento(this.hoy, 'Baja de ' + s.plan + ' ' + (fecha > this.hoy ? 'programada para el ' : 'el ') + Fecha.formatear(fecha) + ': ' + motivo + (pend.length ? '. El recobro de ' + pend.length + ' facturas pendientes sigue activo (BR-14)' : ''));
      this._auditar('Baja de suscripción', 'Suscripcion', s.id, null, { fecha, motivo });
      this._guardar();
      return { suscripcion: s, facturasPendientes: pend.length };
    }

    /* =========================================================== CU-07 solicitar descuento (UI-09) */
    solicitarDescuento(idCliente, d) {
      const u = this._comprobar('descuentos.solicitar');
      const c = this._comprobarCliente(u, this._cliente(idCliente));
      const s = this._suscripcion(d.idSuscripcion);
      if (s.idCliente !== c.id) throw new ErrorNegocio('La suscripción no es de este cliente.');
      const e = SolicitudDescuento.validar(d); const campo = Object.keys(e)[0];
      if (campo) throw new ErrorNegocio(e[campo], campo);
      if (this.almacen.lista('solicitudesDescuento').some((x) => x.idSuscripcion === s.id && x.abierta)) throw new ErrorNegocio('Ya hay una solicitud abierta para esta suscripción.');
      const sol = this.almacen.agregar('solicitudesDescuento', new SolicitudDescuento({ ...d, id: this.almacen.nuevoId('d'), idCliente: c.id, idSolicitante: u.id, fechaSolicitud: this.reloj.ahora() }));
      const supera = sol.superaUmbral(s.precioVigente); // umbral leído del Singleton (PD-05)
      if (supera) sol.escalar();
      const msg = 'Descuento de ' + sol.descripcion() + ' para ' + c.nombreComercial + ' pendiente' + (supera ? ' (supera el umbral: decide el Superadministrador)' : '');
      this._notificarAdministradores(CategoriaNotificacion.APROBACIONES, msg, { tipo: 'SolicitudDescuento', id: sol.id }, u.id, supera ? Permisos.SUPER : Permisos.ADMIN);
      c.registrarEvento(this.hoy, 'Solicitado descuento de ' + sol.descripcion() + ' (' + sol.motivo + ')');
      this._auditar('Solicitar descuento', 'SolicitudDescuento', sol.id, null, { valor: sol.descripcion(), superaUmbral: supera });
      this._guardar();
      return { solicitud: sol, superaUmbral: supera, umbral: T.ConfiguracionSistema.obtenerInstancia().umbralDescuento };
    }
    /** Vista previa del efecto del descuento sobre la mensualidad (UI-09). */
    previsualizarDescuento(idSuscripcion, tipo, valor) {
      this._comprobar('descuentos.solicitar');
      const s = this._suscripcion(idSuscripcion);
      const e = SolicitudDescuento.validar({ tipo, valor, motivo: 'x', fechaVigencia: this.hoy });
      if (e.valor || e.tipo) return { error: e.valor || e.tipo };
      const sol = new SolicitudDescuento({ tipo, valor, idSuscripcion: s.id });
      const desc = sol.importeSobre(s.precioVigente);
      return { mensualidad: s.precioVigente, descuento: desc, resultado: s.precioVigente.restar(desc), superaUmbral: sol.superaUmbral(s.precioVigente), umbral: T.ConfiguracionSistema.obtenerInstancia().umbralDescuento };
    }

    /* =========================================================== CU-06 revisión de tarifa anual */
    proponerRevisionTarifa(idSuscripcion, facturacionAnual) {
      this._comprobar('tarifas.revisar');
      const s = this._suscripcion(idSuscripcion);
      const fa = Dinero.parsear(facturacionAnual);
      if (!fa || fa.esNegativo()) throw new ErrorNegocio('Facturación anual no válida.', 'facturacionAnual');
      const rango = RevisionTarifaAnual.proponerRango(this.almacen.lista('rangosTarifa'), fa);
      return { rango, precioAnterior: s.precioVigente, precioNuevo: rango ? rango.precio : null };
    }
    crearRevisionTarifa(idSuscripcion, facturacionAnual) {
      const u = this._comprobar('tarifas.revisar');
      const s = this._suscripcion(idSuscripcion);
      const p = this.proponerRevisionTarifa(idSuscripcion, facturacionAnual);
      if (!p.rango) throw new ErrorNegocio('No hay ningún rango de tarifa para esa facturación.', 'facturacionAnual');
      if (p.precioNuevo.igual(s.precioVigente)) throw new ErrorNegocio('El rango propuesto tiene el mismo precio: no hay cambio que aprobar.');
      const r = this.almacen.agregar('revisionesTarifa', new RevisionTarifaAnual({ id: this.almacen.nuevoId('rv'), idCliente: s.idCliente, idSuscripcion: s.id, fechaRevision: this.hoy, facturacionAnualVerificada: Dinero.parsear(facturacionAnual), precioAnterior: s.precioVigente, precioNuevo: p.precioNuevo, idSolicitante: u.id }));
      this._notificarAdministradores(CategoriaNotificacion.APROBACIONES, 'Cambio de tarifa de ' + this.nombreCliente(s.idCliente) + ': ' + s.precioVigente.conMoneda() + ' → ' + p.precioNuevo.conMoneda(), { tipo: 'RevisionTarifaAnual', id: r.id }, u.id);
      this._auditar('Proponer revisión de tarifa', 'Suscripcion', s.id, { precio: s.precioVigente.aDecimal() }, { precio: p.precioNuevo.aDecimal() });
      this._guardar();
      return r;
    }
  }

  T.FachadaClientes = FachadaClientes;
  void EstadoSuscripcion; void TipoDescuento;
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
