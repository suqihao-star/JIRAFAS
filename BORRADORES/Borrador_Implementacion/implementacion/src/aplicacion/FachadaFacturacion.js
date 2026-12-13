/*
 * PD-03 Facade · FachadaFacturacion (bloque C).
 * Punto de entrada único para la facturación (CU-10 a CU-14, CU-18 a CU-21). Las vistas (y la API, si existiera)
 * solo llaman a estas operaciones; la fachada decide el orden de los pasos y las reglas siguen en el dominio.
 * Sigue SEC_03 (generación recurrente) y SEC_04 (emisión).
 */
(function (T) {
  'use strict';
  const {
    FachadaBase, ResultadoOperacion, Permisos, ErrorNegocio, ErrorPermiso, Dinero, Fecha, ConfiguracionSistema,
    Factura, FacturaRectificativa, LineaFactura, AprobacionFactura, OperacionExcepcional, EjecucionTarea, Comunicacion,
    SuspensionRecordatorios, TipoFactura, EstadoFactura, EstadoAprobacion, EstadoOperacion, TipoOperacion, TipoEjecucion,
    EstadoEjecucion, TipoComunicacion, CanalComunicacion, EstadoComunicacion, TipoIncidencia, CategoriaNotificacion,
    ProrrateoEstandar, TipoDescuento, TipoExcepcion, EstadoIncidencia,
  } = T;

  class FachadaFacturacion extends FachadaBase {
    /* =========================================================== consulta (CU-15) */
    buscarFacturas(criterios = {}) {
      const u = this._comprobar('facturas.consultar');
      const texto = String(criterios.texto || '').trim().toLowerCase();
      return this.almacen.lista('facturas')
        .map((f) => ({ factura: f, cliente: this.almacen.cliente(f.idCliente), estado: f.estadoVisible(this.hoy) }))
        .filter(({ factura: f, cliente: c, estado }) => Permisos.veCliente(u, c)
          && (!criterios.estado || estado === criterios.estado || (criterios.estado === 'RETENIDA' && f.retenida))
          && (!criterios.idCliente || f.idCliente === criterios.idCliente)
          && (!criterios.tipo || f.tipo === criterios.tipo)
          && (!criterios.desde || (f.fechaEmision || f.fechaCreacion) >= criterios.desde)
          && (!criterios.hasta || (f.fechaEmision || f.fechaCreacion) <= criterios.hasta)
          && (!texto || (f.numero || 'borrador').toLowerCase().includes(texto) || c.nombreComercial.toLowerCase().includes(texto) || c.identificadorFiscal.toLowerCase().includes(texto)))
        .sort((a, b) => String(b.factura.fechaEmision || b.factura.fechaCreacion).localeCompare(String(a.factura.fechaEmision || a.factura.fechaCreacion)) || String(b.factura.numero).localeCompare(String(a.factura.numero)));
    }

    obtenerFactura(id) {
      const u = this._comprobar('facturas.consultar');
      const f = this._factura(id);
      const cliente = this._comprobarCliente(u, this.almacen.cliente(f.idCliente));
      const aprobacion = this._aprobacionDe(f);
      return {
        factura: f, cliente, estado: f.estadoVisible(this.hoy), aprobacion,
        comunicaciones: this.almacen.lista('comunicaciones').filter((c) => c.idFactura === f.id).sort((a, b) => String(b.fechaEnvio || '').localeCompare(String(a.fechaEnvio || ''))),
        conciliaciones: this.almacen.lista('conciliaciones').filter((c) => c.idFactura === f.id).map((c) => ({ conciliacion: c, movimiento: this.almacen.movimiento(c.idMovimiento) })),
        operaciones: this.almacen.lista('operaciones').filter((o) => o.idFactura === f.id),
        rectificativas: this.almacen.lista('facturas').filter((x) => x.idFacturaOriginal === f.id),
        original: f.idFacturaOriginal ? this.almacen.factura(f.idFacturaOriginal) : null,
        contactos: cliente.contactos.filter((c) => c.activo),
        creador: this.nombreUsuario(f.idCreador),
        puede: {
          editar: f.esEditable && (f.tipo === TipoFactura.PUNTUAL || Permisos.puede(u, 'facturas.cambiarCuantia')),
          emitir: f.esEditable && !f.retenida,
          operacion: f.estaEmitida() && !f.estaCerrada() && Permisos.puede(u, 'facturas.operacionExcepcional'),
          suspender: f.estaPendienteDeCobro(),
        },
      };
    }
    documento(id) { const d = this.obtenerFactura(id); if (!d.factura.documentoPDF) throw new ErrorNegocio('La factura aún no tiene documento.'); return d.factura.documentoPDF; }

    /* =========================================================== CU-10 borrador */
    crearBorrador(idCliente) {
      const u = this._comprobar('facturas.borrador');
      const c = this._comprobarCliente(u, this._cliente(idCliente));
      const f = new Factura({ id: this.almacen.nuevoId('f'), idCliente: c.id, idSerie: this._serie().id, tipo: TipoFactura.PUNTUAL, moneda: c.moneda, fechaCreacion: this.hoy, idCreador: u.id });
      f.registrarHistorial(this.hoy, 'Borrador creado por ' + u.nombre);
      this.almacen.agregar('facturas', f);
      this._guardar();
      return f;
    }
    /** Totales en vivo para el formulario del borrador (UI-12). No guarda nada. */
    calcularTotales(lineas, moneda = 'EUR') {
      const errores = lineas.map((l) => LineaFactura.validar(l));
      const validas = lineas.map((l, i) => (Object.keys(errores[i]).length ? null : new LineaFactura({ ...l, moneda })));
      const importes = validas.map((l) => (l ? l.calcularImporte() : null));
      const base = Dinero.sumarTodos(importes.filter(Boolean), moneda);
      const impuestos = Dinero.sumarTodos(validas.filter(Boolean).map((l) => l.calcularImpuesto()), moneda);
      return { importes, errores, base, impuestos, total: base.sumar(impuestos) };
    }
    guardarBorrador(id, datos) {
      const u = this._comprobar('facturas.borrador');
      const f = this._factura(id);
      this._comprobarCliente(u, this.almacen.cliente(f.idCliente));
      if (!f.esEditable) throw new ErrorNegocio('Una factura emitida no se puede modificar (BR-09). Usa una rectificativa.');
      // CU-10: cambiar la cuantía de una mensualidad generada está reservado al Administrador y la retiene (FR-13).
      if (f.tipo === TipoFactura.RECURRENTE) Permisos.comprobar(u, 'facturas.cambiarCuantia');
      const errores = (datos.lineas || []).map((l) => LineaFactura.validar(l));
      const i = errores.findIndex((e) => Object.keys(e).length);
      if (i >= 0) throw new ErrorNegocio('Línea ' + (i + 1) + ': ' + Object.values(errores[i])[0], 'linea-' + i);
      if (!datos.lineas || !datos.lineas.length) throw new ErrorNegocio('Añade al menos una línea.');
      if (!Factura.validarDias(datos.diasVencimiento)) throw new ErrorNegocio('Vencimiento entre 1 y 180 días.', 'diasVencimiento');
      const antes = f.total;
      f.reemplazarLineas(datos.lineas.map((l) => new LineaFactura({ ...l, moneda: f.moneda })), datos.diasVencimiento);
      if (f.tipo === TipoFactura.RECURRENTE && !f.total.igual(antes)) f.importeModificadoManualmente = true;
      const ap = this._aprobacionDe(f);
      if (ap && ap.estado === EstadoAprobacion.APROBADA) { ap.estado = EstadoAprobacion.PENDIENTE; ap.idAprobador = null; } // cambió tras aprobarse
      f.registrarHistorial(this.hoy, 'Borrador guardado (' + f.total.conMoneda() + ')');
      this._auditar('Guardar borrador', 'Factura', f.id, { total: antes.aDecimal() }, { total: f.total.aDecimal() });
      this._guardar();
      return f;
    }
    /** BR-09: los borradores nunca emitidos se pueden borrar definitivamente. */
    eliminarBorrador(id) {
      const u = this._comprobar('facturas.borrador');
      const f = this._factura(id);
      this._comprobarCliente(u, this.almacen.cliente(f.idCliente));
      if (!f.esEditable || f.numero) throw new ErrorNegocio('Solo se eliminan borradores sin número.');
      const ap = this._aprobacionDe(f);
      if (ap) this.almacen.quitar('aprobaciones', ap);
      this.almacen.quitar('facturas', f);
      this._auditar('Eliminar borrador', 'Factura', f.id, { total: f.total.aDecimal() }, null);
      this._guardar();
    }

    /* =========================================================== CU-12 emitir (SEC_04) */
    /** UI-13: vista previa con lo que bloquea o retiene la emisión, sin cambiar nada. */
    previsualizarEmision(id) {
      const u = this._comprobar('facturas.emitir');
      const f = this._factura(id);
      const cliente = this._comprobarCliente(u, this.almacen.cliente(f.idCliente));
      const cfg = ConfiguracionSistema.obtenerInstancia();
      const dias = f.diasVencimiento || cliente.vencimientoPactadoDias || cfg.vencimientoGeneralDias;
      const ap = this._aprobacionDe(f);
      return {
        factura: f, cliente, faltan: f.estaEmitida() ? [] : f.validarDatosFiscales(cliente),
        causaRetencion: f.estaEmitida() ? '' : f.detectarCausaRetencion(cfg, cliente), aprobacion: ap,
        fechaEmision: this.hoy, fechaVencimiento: Fecha.sumarDias(this.hoy, dias), diasVencimiento: dias,
        origenVencimiento: f.diasVencimiento ? 'indicado en el borrador' : cliente.vencimientoPactadoDias ? 'pactado con el cliente (BR-16)' : 'general',
        contacto: cliente.contactoFacturacion(), emisor: cfg.datosEmisor,
      };
    }
    emitirFactura(id) {
      const u = this._comprobar('facturas.emitir');
      const f = this._factura(id);
      this._comprobarCliente(u, this.almacen.cliente(f.idCliente));
      const r = this._emitir(f, u);
      this._guardar();
      return r;
    }
    /** Pasos de SEC_04 en orden: datos fiscales → retención → numeración y emisión → PDF → auditoría → envío. */
    _emitir(f, u) {
      if (f.estaEmitida()) return ResultadoOperacion.ok('La factura ya estaba emitida con el número ' + f.numero + ' (no se duplica).', { factura: f }); // FE-2
      const cliente = this.almacen.cliente(f.idCliente);
      const faltan = f.validarDatosFiscales(cliente);
      if (faltan.length) return ResultadoOperacion.error('Faltan datos imprescindibles: ' + faltan.join(', ') + '.', { factura: f, faltan }); // FE-1, antes de numerar
      const cfg = ConfiguracionSistema.obtenerInstancia(); // PD-05
      const causa = f.detectarCausaRetencion(cfg, cliente);
      let ap = this._aprobacionDe(f);
      if (causa && !(ap && ap.estado === EstadoAprobacion.APROBADA)) { // FA-1 → CU-13
        if (!ap || ap.estado === EstadoAprobacion.RECHAZADA) {
          ap = this.almacen.agregar('aprobaciones', new AprobacionFactura({ id: this.almacen.nuevoId('ap'), idFactura: f.id, motivoRetencion: causa, fechaSolicitud: this.reloj.ahora(), idSolicitante: u.id }));
          this._notificarAdministradores(CategoriaNotificacion.APROBACIONES, 'Factura de ' + cliente.nombreComercial + ' retenida: ' + causa, { tipo: 'Factura', id: f.id }, u.id);
        }
        f.retenida = true;
        f.registrarHistorial(this.hoy, 'Retenida para aprobación: ' + causa);
        return ResultadoOperacion.error('Retenida para aprobación: ' + causa + '. La revisará un administrador (CU-13).', { factura: f, retenida: true });
      }
      // Sección crítica: numeración correlativa sin huecos ni duplicados (BR-10). El número queda ligado aunque falle el PDF (FE-3).
      const numero = f.numero || this._serie(f.idSerie).asignarSiguienteNumero();
      f.numero = numero;
      f.emitir(numero, this.hoy, cliente, cfg.vencimientoGeneralDias);
      try { f.generarPDF(cfg.datosEmisor); } catch (e) {
        const idError = this._registrarErrorIntegracion('PDF', 'No se pudo generar el PDF de ' + numero + ': ' + e.message);
        return ResultadoOperacion.error('Emitida con el número ' + numero + ', pero no se pudo generar el PDF (' + idError + ').', { factura: f, idError });
      }
      f.registrarHistorial(this.hoy, 'EMITIDA con el número ' + numero + (u.id ? ' por ' + u.nombre : ' por el planificador'));
      cliente.registrarEvento(this.hoy, 'Factura ' + numero + ' emitida (' + f.total.conMoneda() + ')');
      this._auditar('Emitir factura', 'Factura', f.id, null, { numero, total: f.total.aDecimal() });
      this._enviar(f, TipoComunicacion.FACTURA); // un fallo de envío no deshace la emisión (FR-46)
      return ResultadoOperacion.ok('Factura ' + numero + ' emitida y enviada.', { factura: f });
    }

    /* =========================================================== CU-13 factura retenida */
    aprobarRetenida(idAprobacion) {
      const u = this._comprobar('aprobaciones.decidir');
      const ap = this._aprobacion(idAprobacion);
      ap.aprobar(u, this.reloj.ahora()); // BR-12
      const f = this._factura(ap.idFactura);
      f.retenida = false;
      f.estado = EstadoFactura.APROBADA;
      f.registrarHistorial(this.hoy, 'APROBADA por ' + u.nombre);
      this._auditar('Aprobar factura retenida', 'Factura', f.id, { estado: 'RETENIDA' }, { estado: 'APROBADA', motivo: ap.motivoRetencion });
      const r = this._emitir(f, this.almacen.usuario(ap.idSolicitante) || u); // se completa la emisión de CU-12
      if (ap.idSolicitante) this._notificar(ap.idSolicitante, CategoriaNotificacion.APROBACIONES, 'Factura de ' + this.nombreCliente(f.idCliente) + ' aprobada por ' + u.nombre + (r.correcto ? ' y emitida (' + f.numero + ')' : ': ' + r.causa), { tipo: 'Factura', id: f.id });
      this._guardar();
      return r;
    }
    rechazarRetenida(idAprobacion, motivo) {
      const u = this._comprobar('aprobaciones.decidir');
      const ap = this._aprobacion(idAprobacion);
      ap.rechazar(u, motivo, this.reloj.ahora());
      const f = this._factura(ap.idFactura);
      f.retenida = false; f.estado = EstadoFactura.BORRADOR;
      f.registrarHistorial(this.hoy, 'Rechazada por ' + u.nombre + ': ' + motivo + '. Vuelve a borrador.');
      if (ap.idSolicitante) this._notificar(ap.idSolicitante, CategoriaNotificacion.APROBACIONES, 'Factura de ' + this.nombreCliente(f.idCliente) + ' rechazada: ' + motivo, { tipo: 'Factura', id: f.id }, true);
      this._auditar('Rechazar factura retenida', 'Factura', f.id, null, { motivo });
      this._guardar();
    }
    pedirInformacion(idAprobacion, motivo) {
      const u = this._comprobar('aprobaciones.decidir');
      const ap = this._aprobacion(idAprobacion);
      ap.solicitarInformacion(u, motivo);
      if (ap.idSolicitante) this._notificar(ap.idSolicitante, CategoriaNotificacion.APROBACIONES, u.nombre + ' pide información sobre una factura retenida: ' + motivo, { tipo: 'Factura', id: ap.idFactura }, true);
      this._auditar('Pedir información', 'AprobacionFactura', ap.id, null, { motivo });
      this._guardar();
    }

    /* =========================================================== CU-14 rectificar, anular, incobrable */
    /** Si el total supera el umbral de importe alto, la operación necesita la aprobación de otra persona (FR-45). */
    solicitarOperacion(idFactura, tipo, motivo, lineasRectificacion = null) {
      const u = this._comprobar('facturas.operacionExcepcional');
      const f = this._factura(idFactura);
      if (!TipoOperacion[tipo]) throw new ErrorNegocio('Operación no válida.');
      if (!f.estaEmitida() || f.estaCerrada()) throw new ErrorNegocio('Solo se aplica a facturas emitidas y no cerradas.');
      if (!String(motivo || '').trim()) throw new ErrorNegocio('Indica el motivo.', 'motivo');
      if (this.almacen.lista('operaciones').some((o) => o.idFactura === f.id && o.abierta)) throw new ErrorNegocio('Ya hay una operación pendiente sobre esta factura.');
      if (tipo === TipoOperacion.ANULACION && f.cobrado.esPositivo()) throw new ErrorNegocio('No se puede anular una factura con cobros: revierte antes la conciliación o emite una rectificativa.');
      let lineas = null;
      if (tipo === TipoOperacion.RECTIFICACION) {
        if (!lineasRectificacion || !lineasRectificacion.length) throw new ErrorNegocio('Indica las líneas que se rectifican.');
        lineasRectificacion.forEach((l, i) => { const e = LineaFactura.validar({ ...l, precioUnitario: String(l.precioUnitario).replace('-', '') }); if (Object.keys(e).length) throw new ErrorNegocio('Línea ' + (i + 1) + ': ' + Object.values(e)[0]); });
        lineas = lineasRectificacion;
      }
      const cfg = ConfiguracionSistema.obtenerInstancia();
      const op = this.almacen.agregar('operaciones', new OperacionExcepcional({
        id: this.almacen.nuevoId('op'), idFactura: f.id, tipo, motivo, lineasRectificacion: lineas, fecha: this.reloj.ahora(),
        idSolicitante: u.id, requiereAprobacion: f.total.mayorQue(cfg.umbralImporteAlto),
      }));
      this._auditar('Solicitar ' + tipo.toLowerCase(), 'Factura', f.id, null, { motivo, requiereAprobacion: op.requiereAprobacion });
      if (op.requiereAprobacion) {
        this._notificarAdministradores(CategoriaNotificacion.APROBACIONES, 'Pendiente de aprobar: ' + tipo.toLowerCase() + ' de ' + f.numero, { tipo: 'Factura', id: f.id }, u.id);
        this._guardar();
        return { operacion: op, ejecutada: false };
      }
      const resultado = this._ejecutarOperacion(op, u);
      this._guardar();
      return { operacion: op, ejecutada: true, resultado };
    }
    aprobarOperacion(idOperacion) {
      const u = this._comprobar('aprobaciones.decidir');
      const op = this._operacion(idOperacion);
      op.aprobar(u);
      const r = this._ejecutarOperacion(op, u);
      this._notificar(op.idSolicitante, CategoriaNotificacion.APROBACIONES, 'Aprobada la ' + op.tipo.toLowerCase() + ' de ' + this._factura(op.idFactura).numero, { tipo: 'Factura', id: op.idFactura });
      this._guardar();
      return r;
    }
    rechazarOperacion(idOperacion, motivo) {
      const u = this._comprobar('aprobaciones.decidir');
      const op = this._operacion(idOperacion);
      if (op.idSolicitante === u.id) throw new ErrorPermiso('no puedes decidir tu propia solicitud (BR-12)');
      op.rechazar(u, motivo);
      this._notificar(op.idSolicitante, CategoriaNotificacion.APROBACIONES, 'Rechazada la ' + op.tipo.toLowerCase() + ' de ' + this._factura(op.idFactura).numero + ': ' + motivo, { tipo: 'Factura', id: op.idFactura }, true);
      this._auditar('Rechazar operación', 'Factura', op.idFactura, null, { motivo });
      this._guardar();
    }
    _ejecutarOperacion(op, u) {
      const f = this._factura(op.idFactura);
      const antes = f.estado;
      let resultado = null;
      if (op.tipo === TipoOperacion.ANULACION) f.anular(op.motivo);
      else if (op.tipo === TipoOperacion.INCOBRABLE) f.declararIncobrable(op.motivo);
      else if (op.tipo === TipoOperacion.CANCELACION) f.cancelarDeuda(op.motivo);
      else {
        const r = new FacturaRectificativa({
          id: this.almacen.nuevoId('f'), idCliente: f.idCliente, idSerie: f.idSerie, moneda: f.moneda, fechaCreacion: this.hoy,
          idCreador: u.id, idFacturaOriginal: f.id, motivoRectificacion: op.motivo,
          lineas: op.lineasRectificacion.map((l) => ({ ...l, moneda: f.moneda })),
        });
        this.almacen.agregar('facturas', r);
        f.marcarRectificada(op.motivo);
        const em = this._emitir(r, u);
        if (!em.correcto) throw new ErrorNegocio('No se pudo emitir la rectificativa: ' + em.causa);
        resultado = r;
      }
      op.marcarEjecutada(resultado ? resultado.id : null);
      f.registrarHistorial(this.hoy, op.tipo + ': ' + op.motivo + (resultado ? ' (rectificativa ' + resultado.numero + ')' : ''));
      this.almacen.cliente(f.idCliente).registrarEvento(this.hoy, 'Factura ' + f.numero + ' ' + f.estado.toLowerCase());
      this._auditar(op.tipo + ' de factura', 'Factura', f.id, { estado: antes }, { estado: f.estado, motivo: op.motivo, rectificativa: resultado && resultado.numero });
      return resultado;
    }

    /* =========================================================== CU-21 recordatorios */
    suspenderRecordatorios(id, motivo, fechaRevision) {
      const u = this._comprobar('recordatorios.suspender');
      const f = this._factura(id);
      this._comprobarCliente(u, this.almacen.cliente(f.idCliente));
      if (!f.estaPendienteDeCobro()) throw new ErrorNegocio('La factura no tiene recordatorios activos.');
      if (!String(motivo || '').trim()) throw new ErrorNegocio('Indica el motivo.', 'motivo');
      if (!Fecha.valida(fechaRevision) || fechaRevision <= this.hoy) throw new ErrorNegocio('La fecha de revisión debe ser posterior a hoy.', 'fechaRevision');
      f.suspension = new SuspensionRecordatorios({ motivo, fechaRevision, idUsuario: u.id });
      f.registrarHistorial(this.hoy, 'Recordatorios suspendidos hasta el ' + Fecha.formatear(fechaRevision) + ': ' + motivo);
      this._auditar('Suspender recordatorios', 'Factura', f.id, null, { motivo, fechaRevision });
      this._guardar();
    }
    reanudarRecordatorios(id) {
      const u = this._comprobar('recordatorios.suspender');
      const f = this._factura(id);
      this._comprobarCliente(u, this.almacen.cliente(f.idCliente));
      if (!f.suspension || !f.suspension.activa) throw new ErrorNegocio('Los recordatorios no están suspendidos.');
      f.suspension.reanudar();
      f.registrarHistorial(this.hoy, 'Recordatorios reanudados');
      this._auditar('Reanudar recordatorios', 'Factura', f.id);
      this._guardar();
    }
    /** CU-20: lo ejecuta el planificador cada día. */
    ejecutarRecordatorios() {
      this._comprobar('facturas.generarRecurrentes');
      const cfg = ConfiguracionSistema.obtenerInstancia();
      const hoy = this.hoy;
      let enviados = 0;
      this.almacen.lista('facturas').filter((f) => f.estaPendienteDeCobro() && f.fechaVencimiento).forEach((f) => {
        if (f.suspension && f.suspension.activa) {
          if (f.suspension.fechaRevision > hoy) return;
          f.suspension.reanudar();
          const c = this.almacen.cliente(f.idCliente);
          this._notificar(c.idResponsable, CategoriaNotificacion.COBROS, 'Revisión de recordatorios de ' + f.numero + ': se reanudan hoy', { tipo: 'Factura', id: f.id }, true);
        }
        const r = f.recordatorios;
        let tipo = null;
        if (!r.RECORDATORIO_PREVIO && hoy >= Fecha.sumarDias(f.fechaVencimiento, -cfg.diasRecordatorioPrevio) && hoy < f.fechaVencimiento) tipo = TipoComunicacion.RECORDATORIO_PREVIO;
        else if (!r.VENCIMIENTO && hoy >= Fecha.sumarDias(f.fechaVencimiento, cfg.diasRecordatorioVencimiento)) tipo = TipoComunicacion.VENCIMIENTO;
        else if (r.VENCIMIENTO && Fecha.diasEntre(r.AVISO_IMPAGO || r.VENCIMIENTO, hoy) >= cfg.frecuenciaAvisoImpagoDias) tipo = TipoComunicacion.AVISO_IMPAGO;
        if (!tipo) return;
        r[tipo] = hoy;
        this._enviar(f, tipo);
        f.registrarHistorial(hoy, 'Enviado ' + tipo.toLowerCase().replace(/_/g, ' '));
        enviados += 1;
      });
      this._guardar();
      return enviados;
    }

    /* =========================================================== CU-18 / CU-19 comunicaciones */
    /** CU-19: corrige el destinatario (contacto existente o nuevo) y reenvía con el mismo documento y número. */
    reenviarComunicacion(idComunicacion, destino) {
      const u = this._comprobar('comunicaciones.reenviar');
      const c = this.almacen.comunicacion(idComunicacion);
      if (!c) throw new ErrorNegocio('Comunicación no encontrada.');
      const cliente = this._comprobarCliente(u, this.almacen.cliente(c.idCliente));
      let contacto = destino.idContacto ? cliente.contacto(destino.idContacto) : null;
      if (!contacto && destino.correo) {
        const err = T.Contacto.validar({ nombre: destino.nombre || 'Facturación', correo: destino.correo });
        if (Object.keys(err).length) throw new ErrorNegocio(Object.values(err)[0], Object.keys(err)[0]);
        const anterior = cliente.contactos.find((x) => x.correo === c.correoDestinatario);
        if (anterior && destino.desactivarAnterior) anterior.desactivar();
        contacto = new T.Contacto({ id: this.almacen.nuevoId('ct'), nombre: destino.nombre || (anterior ? anterior.nombre : 'Facturación'), correo: destino.correo, tipos: anterior ? anterior.tipos : undefined, idioma: anterior ? anterior.idioma : cliente.idioma });
        cliente.agregarContacto(contacto);
        cliente.registrarEvento(this.hoy, 'Contacto corregido: ' + contacto.correo);
      }
      const nueva = c.reenviar(contacto, this.almacen.nuevoId('cm'));
      this._prepararYEnviar(nueva);
      const f = this.almacen.factura(c.idFactura);
      if (f) f.registrarHistorial(this.hoy, 'Reenviada a ' + contacto.correo + ' (mismo número ' + f.numero + ')');
      const inc = this.almacen.lista('incidencias').find((i) => i.abierta && i.tipo === TipoIncidencia.ENTREGA && i.elemento && i.elemento.idFactura === c.idFactura);
      if (inc) { inc.elemento.idComunicacion = nueva.id; if (inc.estado === EstadoIncidencia.ABIERTA) inc.cambiarEstado(EstadoIncidencia.EN_CURSO); }
      this._auditar('Reenviar comunicación', 'Comunicacion', nueva.id, { destinatario: c.correoDestinatario }, { destinatario: contacto.correo });
      this._guardar();
      return nueva;
    }
    /** Aviso del proveedor de correo (webhook simulado). CanalEmail traduce el estado (PD-02). */
    procesarAvisoCorreo(idComunicacion, estadoProveedor) {
      const canal = this.ctx.fabricas.EMAIL.crearCanal();
      const c0 = this.almacen.comunicacion(idComunicacion);
      if (c0) this._suscribir(c0);
      let c;
      try { c = canal.procesarAviso(idComunicacion, estadoProveedor, this.reloj.ahora()); }
      catch (e) { const idError = this._registrarErrorIntegracion('Proveedor de correo', e.message); this._guardar(); return ResultadoOperacion.error(e.message, { idError }); }
      const f = this.almacen.factura(c.idFactura);
      if (f && c.estado === EstadoComunicacion.ENTREGADA) {
        f.notificada = true;
        const inc = this.almacen.lista('incidencias').find((i) => i.abierta && i.tipo === TipoIncidencia.ENTREGA && i.elemento && i.elemento.idFactura === c.idFactura);
        if (inc) inc.resolver('Entregada a ' + c.correoDestinatario + ' tras el reenvío');
      }
      if (f && c.estado === EstadoComunicacion.REBOTADA) { f.notificada = false; f.registrarHistorial(this.hoy, 'Correo rebotado (' + c.correoDestinatario + ')'); }
      this._guardar();
      return ResultadoOperacion.ok('Comunicación ' + c.estado.toLowerCase(), { comunicacion: c });
    }
    /** Reintenta las comunicaciones en cola (CU-18 FE-2). */
    reintentarCola() {
      this._comprobar('monitorizacion.consultar');
      const cola = this.almacen.lista('comunicaciones').filter((c) => c.estado === EstadoComunicacion.EN_COLA);
      let ok = 0;
      cola.forEach((c) => { this._suscribir(c); c.asignarFabrica(this.ctx.fabricas[c.canal]); if (c.enviar(this.reloj.ahora())) { ok += 1; const f = this.almacen.factura(c.idFactura); if (f && c.tipo === TipoComunicacion.FACTURA) f.marcarEnviada(); } });
      this._guardar();
      return { total: cola.length, enviadas: ok };
    }
    _enviar(f, tipo) {
      const cliente = this.almacen.cliente(f.idCliente);
      const contacto = cliente.contactoFacturacion();
      if (!contacto) { f.registrarHistorial(this.hoy, 'Sin contacto de facturación: no se ha enviado'); return []; }
      const canales = [CanalComunicacion.EMAIL];
      if (contacto.consentimientoWhatsApp) canales.push(CanalComunicacion.WHATSAPP_SIMULADO);
      return canales.map((canal) => {
        const pl = this._plantilla(tipo, contacto.idioma);
        const vals = { empresa: cliente.nombreComercial, contacto: contacto.nombre, numero: f.numero, importe: f.saldoPendiente.conMoneda(), vencimiento: Fecha.formatear(f.fechaVencimiento), responsable: this.nombreUsuario(cliente.idResponsable), emisor: ConfiguracionSistema.obtenerInstancia().datosEmisor };
        const txt = pl ? pl.previsualizar(vals) : { asunto: tipo + ' ' + f.numero, contenido: '' };
        const c = new Comunicacion({
          id: this.almacen.nuevoId('cm'), idFactura: f.id, idCliente: cliente.id, numeroFactura: f.numero, tipo, canal, idioma: contacto.idioma,
          correoDestinatario: contacto.correo, asunto: txt.asunto, cuerpo: txt.contenido, versionPlantilla: pl ? 'v' + pl.version + ' (' + pl.idioma + ')' : null,
        });
        this._prepararYEnviar(c);
        if (c.estado === EstadoComunicacion.ENVIADA && tipo === TipoComunicacion.FACTURA) f.marcarEnviada();
        return c;
      });
    }
    _prepararYEnviar(c) {
      this.almacen.agregar('comunicaciones', c);
      this._suscribir(c);
      c.asignarFabrica(this.ctx.fabricas[c.canal]); // PD-04: la comunicación solo conoce su fábrica
      c.enviar(this.reloj.ahora());
    }
    /** PD-06: los observadores se suscriben cuando la capa de aplicación crea o usa la comunicación. */
    _suscribir(c) { this.ctx.observadores.forEach((o) => c.suscribir(o)); }
    _plantilla(tipo, idioma) {
      const l = this.almacen.lista('plantillas').filter((p) => p.tipo === tipo && p.activa);
      return l.find((p) => p.idioma === idioma) || l.find((p) => p.idioma === 'es') || null;
    }

    /* =========================================================== CU-11 generación recurrente (SEC_03) */
    generarRecurrentes(periodo, opciones = {}) {
      const u = this._comprobar('facturas.generarRecurrentes');
      if (!/^\d{4}-\d{2}$/.test(String(periodo))) throw new ErrorNegocio('Periodo no válido (AAAA-MM).');
      const ej = this._obtenerEjecucion(TipoEjecucion.GENERACION_RECURRENTE, periodo);
      let procesadas = 0, omitidas = 0, sinImporte = 0;
      for (const s of this.almacen.lista('suscripciones')) {
        const cliente = this.almacen.cliente(s.idCliente);
        // Un alta posterior a la generación de su mes se factura en la generación siguiente (primer periodo pendiente).
        const primero = Fecha.periodo(s.fechaInicio);
        const periodos = Fecha.periodoSiguiente(primero) === periodo && s.esFacturable(primero) && !this.almacen.facturaDelPeriodo(s.id, primero)
          && !cliente.lineaTemporal.some((e) => e.texto.startsWith('Sin cargo en ' + Fecha.nombrePeriodo(primero))) ? [primero, periodo] : [periodo];
        for (const per of periodos) {
          if (!s.esFacturable(per) || s.fechaInicio > this.hoy) { omitidas += 1; continue; } // FA-1 (y no se factura antes de que empiece)
          const existente = this.almacen.facturaDelPeriodo(s.id, per);
          if (existente && existente.estaEmitida()) continue; // FA-3: no duplica
          if (opciones.interrumpirTras !== undefined && procesadas >= opciones.interrumpirTras) {
            ej.interrumpir(this.reloj.ahora()); this._guardar(); return ej;
          }
          // FA-4: una excepción con efecto económico pendiente no se aplica y se señala al responsable.
          const pendiente = cliente.excepciones.find((x) => x.efectoEconomico && x.pendiente);
          if (pendiente && s.esPrimerPeriodo(per)) this._notificar(cliente.idResponsable, CategoriaNotificacion.APROBACIONES, 'La excepción «' + pendiente.tipo.toLowerCase().replace(/_/g, ' ') + '» de ' + cliente.nombreComercial + ' sigue pendiente: se factura con el prorrateo estándar', { tipo: 'Cliente', id: cliente.id }, true);
          const f = existente || this._crearMensualidad(s, cliente, per, ej);
          if (!f) { sinImporte += 1; continue; }
          const r = this._emitir(f, u);
          if (!r.correcto) { ej.errores.push({ idFactura: f.id, cliente: cliente.nombreComercial, causa: r.causa }); this._notificar(cliente.idResponsable, CategoriaNotificacion.SISTEMA, 'Mensualidad de ' + cliente.nombreComercial + ' sin emitir: ' + r.causa, { tipo: 'Factura', id: f.id }, true); }
          procesadas += 1;
        }
      }
      ej.terminar(this.reloj.ahora(), ej.idsFacturas.length + ' facturas del periodo, ' + omitidas + ' suscripciones sin facturar (pausa, baja o inicio futuro), ' + sinImporte + ' sin importe por excepción, ' + ej.errores.length + ' errores');
      this._auditar('Generación recurrente ' + periodo, 'EjecucionTarea', ej.id, null, { resumen: ej.resumen });
      this._guardar();
      return ej;
    }
    /** El importe del periodo lo decide la suscripción con su política (PD-08); con importe 0 no hay factura. */
    _crearMensualidad(s, cliente, periodo, ej) {
      const importe = s.calcularProrrateo(periodo);
      if (importe.esCero()) {
        cliente.registrarEvento(this.hoy, 'Sin cargo en ' + Fecha.nombrePeriodo(periodo) + ' (' + s.politica.nombre.toLowerCase() + ')');
        return null;
      }
      let concepto = s.plan + ' ' + Fecha.nombrePeriodo(periodo);
      if (s.esPrimerPeriodo(periodo) && s.politica instanceof ProrrateoEstandar && Fecha.dia(s.fechaInicio) > 1) {
        const dm = Fecha.diasDelMes(s.fechaInicio);
        concepto += ' (prorrateo ' + (dm - Fecha.dia(s.fechaInicio) + 1) + '/' + dm + ' días)';
      }
      const iva = this._impuestoGeneral();
      const lineas = [new LineaFactura({ concepto, cantidad: '1', precioUnitario: importe, porcentajeImpuesto: iva, moneda: importe.moneda })];
      this.almacen.lista('solicitudesDescuento').filter((d) => d.idSuscripcion === s.id && d.vigenteEn(periodo)).forEach((d) => {
        if (d.tipo === TipoDescuento.PORCENTAJE) lineas[0].descuento = d.valor;
        else lineas.push(new LineaFactura({ concepto: 'Descuento aprobado', cantidad: '1', precioUnitario: d.importeSobre(importe).negar(), porcentajeImpuesto: iva, moneda: importe.moneda }));
      });
      const f = new Factura({
        id: this.almacen.nuevoId('f'), idCliente: cliente.id, idSerie: this._serie().id, idSuscripcion: s.id, tipo: TipoFactura.RECURRENTE,
        periodoFacturado: periodo, moneda: s.precioVigente.moneda, fechaCreacion: this.hoy, estado: EstadoFactura.APROBADA, lineas,
      });
      f.registrarHistorial(this.hoy, 'Generada desde la suscripción ' + s.plan + ' (' + s.politica.nombre.toLowerCase() + ')');
      this.almacen.agregar('facturas', f); // uq_factura_periodo
      ej.idsFacturas.push(f.id);
      return f;
    }
    _obtenerEjecucion(tipo, periodo) {
      let ej = this.almacen.lista('ejecuciones').find((e) => e.tipo === tipo && e.periodo === periodo);
      if (ej) ej.reanudar(); // CU-11 FA-3
      else ej = this.almacen.agregar('ejecuciones', new EjecucionTarea({ id: this.almacen.nuevoId('ej'), tipo, periodo, inicio: this.reloj.ahora() }));
      if (ej.estado !== EstadoEjecucion.EN_CURSO) { ej.estado = EstadoEjecucion.EN_CURSO; ej.errores = []; }
      return ej;
    }
    /** Primera vista del importe para el alta (FR-11): lo calcula la estrategia de la suscripción. */
    importePrimerPeriodo(s) { return s.calcularProrrateo(Fecha.periodo(s.fechaInicio)); }

    /* =========================================================== auxiliares */
    _serie(id) { const s = id ? this.almacen.serie(id) : this.almacen.lista('series')[0]; if (!s) throw new ErrorNegocio('No hay serie de facturación configurada.'); return s; }
    _impuestoGeneral() { const i = this.almacen.lista('impuestos')[0]; return i ? i.porcentaje : '21'; }
    _aprobacionDe(f) { const l = this.almacen.lista('aprobaciones').filter((a) => a.idFactura === f.id); return l[l.length - 1] || null; }
    _aprobacion(id) { const a = this.almacen.buscar('aprobaciones', id); if (!a) throw new ErrorNegocio('Solicitud no encontrada.'); return a; }
    _operacion(id) { const o = this.almacen.buscar('operaciones', id); if (!o) throw new ErrorNegocio('Operación no encontrada.'); return o; }
  }

  T.FachadaFacturacion = FachadaFacturacion;
  void TipoExcepcion;
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
