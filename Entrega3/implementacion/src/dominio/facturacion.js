/*
 * Bloque C · Facturación.
 * Factura, LineaFactura, AprobacionFactura, FacturaRectificativa, OperacionExcepcional y FiltroGuardado.
 * Todos los importes son Dinero (céntimos enteros, NFR-06).
 */
(function (T) {
  'use strict';
  const { Dinero, Fecha, ErrorNegocio, ErrorPermiso, enumeracion, registrar } = T;

  const TipoFactura = enumeracion('PUNTUAL', 'RECURRENTE');
  const EstadoFactura = enumeracion('BORRADOR', 'APROBADA', 'EMITIDA', 'ENVIADA', 'VENCIDA', 'PAGADA', 'PARCIALMENTE_CONCILIADA', 'ANULADA', 'RECTIFICADA', 'INCOBRABLE', 'CANCELADA');
  const EstadoAprobacion = enumeracion('PENDIENTE', 'PENDIENTE_INFORMACION', 'APROBADA', 'RECHAZADA');
  const TipoOperacion = enumeracion('RECTIFICACION', 'ANULACION', 'INCOBRABLE', 'CANCELACION');
  const EstadoOperacion = enumeracion('PENDIENTE', 'APROBADA', 'RECHAZADA', 'EJECUTADA');
  const SIN_EMITIR = [EstadoFactura.BORRADOR, EstadoFactura.APROBADA];
  const CERRADAS = [EstadoFactura.PAGADA, EstadoFactura.ANULADA, EstadoFactura.RECTIFICADA, EstadoFactura.INCOBRABLE, EstadoFactura.CANCELADA];

  const esCantidad = (s) => { try { const f = Dinero.fraccion(s); return f.num > 0n; } catch (e) { return false; } };
  const porcentajeMayor = (a, b) => { const x = Dinero.fraccion(a), y = Dinero.fraccion(b); return x.num * y.den > y.num * x.den; };
  const esPorcentaje = (s) => { try { const f = Dinero.fraccion(s); return f.num >= 0n && f.num <= 100n * f.den; } catch (e) { return false; } };

  class LineaFactura {
    constructor(d) {
      this.concepto = String(d.concepto || '').trim();
      this.cantidad = String(d.cantidad ?? '1').replace(',', '.');
      this.precioUnitario = Dinero.de(d.precioUnitario, d.moneda || 'EUR');
      this.descuento = String(d.descuento ?? '0').replace(',', '.'); // %
      this.porcentajeImpuesto = String(d.porcentajeImpuesto ?? '21').replace(',', '.');
    }
    static validar(d) {
      const e = {};
      if (!String(d.concepto || '').trim()) e.concepto = 'Indica el concepto.';
      if (!esCantidad(d.cantidad)) e.cantidad = 'Cantidad mayor que 0.';
      const p = Dinero.parsear(d.precioUnitario);
      if (!p || p.esNegativo()) e.precioUnitario = 'Precio no válido.';
      if (!esPorcentaje(d.descuento ?? '0')) e.descuento = 'Entre 0 y 100.';
      if (!esPorcentaje(d.porcentajeImpuesto ?? '21')) e.porcentajeImpuesto = 'Entre 0 y 100.';
      return e;
    }
    /** Importe de la línea sin impuestos: cantidad × precio − descuento, redondeado a céntimos. */
    calcularImporte() {
      const bruto = this.precioUnitario.multiplicar(this.cantidad);
      return bruto.restar(bruto.porcentaje(this.descuento));
    }
    calcularImpuesto() { return this.calcularImporte().porcentaje(this.porcentajeImpuesto); }
    get importe() { return this.calcularImporte(); }
  }

  class Factura {
    constructor(d) {
      this.id = d.id;
      this.numero = null;
      this.tipo = d.tipo || TipoFactura.PUNTUAL;
      this.estado = d.estado || EstadoFactura.BORRADOR;
      this.idCliente = d.idCliente;
      this.idSerie = d.idSerie;
      this.idSuscripcion = d.idSuscripcion || null;
      this.periodoFacturado = d.periodoFacturado || null;
      this.moneda = d.moneda || 'EUR';
      this.fechaCreacion = d.fechaCreacion;
      this.fechaEmision = null;
      this.diasVencimiento = d.diasVencimiento ? Number(d.diasVencimiento) : null; // explícito en el borrador
      this.fechaVencimiento = null;
      this.datosFiscalesEmision = null; // se fijan al emitir (BR-09)
      this.lineas = (d.lineas || []).map((l) => (l instanceof LineaFactura ? l : new LineaFactura({ ...l, moneda: this.moneda })));
      this.baseImponible = Dinero.cero(this.moneda);
      this.impuestos = Dinero.cero(this.moneda);
      this.total = Dinero.cero(this.moneda);
      this.cobrado = Dinero.cero(this.moneda);
      this.retenida = false;
      this.documentoPDF = null;
      this.migrada = false;
      this.importeModificadoManualmente = !!d.importeModificadoManualmente;
      this.descuentoExtraordinario = !!d.descuentoExtraordinario;
      this.idCreador = d.idCreador || null;
      this.notificada = false;
      this.suspension = null; // SuspensionRecordatorios (CU-21)
      this.recordatorios = {}; // tipo -> última fecha enviada (CU-20)
      this.historial = [];
      this.calcularTotales();
    }
    static validarDias(dias) { return dias === null || dias === '' || dias === undefined || (Number.isInteger(Number(dias)) && Number(dias) >= 1 && Number(dias) <= 180); }

    calcularTotales() {
      this.baseImponible = Dinero.sumarTodos(this.lineas.map((l) => l.calcularImporte()), this.moneda);
      this.impuestos = Dinero.sumarTodos(this.lineas.map((l) => l.calcularImpuesto()), this.moneda);
      this.total = this.baseImponible.sumar(this.impuestos);
    }
    /** /saldoPendiente del diagrama: total − cobrado. */
    get saldoPendiente() { return this.total.restar(this.cobrado); }
    get esEditable() { return SIN_EMITIR.includes(this.estado); }
    estaEmitida() { return !SIN_EMITIR.includes(this.estado); }
    estaCerrada() { return CERRADAS.includes(this.estado); }
    /** Admite cobros y recordatorios: emitida y con saldo. */
    estaPendienteDeCobro() { return this.estaEmitida() && !this.estaCerrada() && this.saldoPendiente.esPositivo(); }
    estaVencida(hoy) { return this.estaPendienteDeCobro() && !!this.fechaVencimiento && this.fechaVencimiento < hoy; }
    /** Estado que se muestra: una factura emitida o enviada con el vencimiento pasado está VENCIDA. */
    estadoVisible(hoy) {
      if ([EstadoFactura.EMITIDA, EstadoFactura.ENVIADA, EstadoFactura.VENCIDA].includes(this.estado) && this.estaVencida(hoy)) return EstadoFactura.VENCIDA;
      return this.estado;
    }
    /** BR-09: solo se editan los borradores; si estaba aprobada, vuelve a borrador. */
    reemplazarLineas(lineas, diasVencimiento) {
      if (!this.esEditable) throw new ErrorNegocio('Una factura emitida no se puede modificar (BR-09). Usa una rectificativa.');
      this.lineas = lineas;
      if (diasVencimiento !== undefined) this.diasVencimiento = diasVencimiento ? Number(diasVencimiento) : null;
      this.estado = EstadoFactura.BORRADOR;
      this.calcularTotales();
    }
    /** FR-20: datos fiscales imprescindibles que faltan para emitir. */
    validarDatosFiscales(cliente) {
      const faltan = [];
      if (!cliente.razonSocial) faltan.push('razón social');
      if (!cliente.identificadorFiscal) faltan.push('identificador fiscal (NIF)');
      if (!cliente.domicilioFiscal) faltan.push('domicilio fiscal');
      if (!cliente.pais) faltan.push('país');
      if (!this.lineas.length) faltan.push('al menos una línea');
      if (!this.total.esPositivo()) faltan.push('un total mayor que 0');
      return faltan;
    }
    /** FR-13: solo los cambios sensibles retienen la factura. */
    detectarCausaRetencion(cfg, cliente) {
      const causas = [];
      if (this.importeModificadoManualmente) causas.push('importe modificado manualmente');
      if (this.descuentoExtraordinario || (this.tipo === TipoFactura.PUNTUAL && this.lineas.some((l) => porcentajeMayor(l.descuento, cfg.umbralDescuento)))) causas.push('descuento extraordinario (supera el ' + cfg.umbralDescuento + ' %)');
      const habitual = cliente.vencimientoPactadoDias || cfg.vencimientoGeneralDias;
      if (this.diasVencimiento && this.diasVencimiento > habitual) causas.push('vencimiento de ' + this.diasVencimiento + ' días, fuera de lo habitual (' + habitual + ')');
      if (this.tipo === TipoFactura.PUNTUAL && this.total.mayorQue(cfg.umbralImporteAlto)) causas.push('factura puntual de importe alto (' + this.total.conMoneda() + ' supera ' + cfg.umbralImporteAlto.conMoneda() + ')');
      return causas.join('; ');
    }
    /** BR-16: el vencimiento pactado con el cliente prevalece sobre el general. */
    emitir(numero, fecha, cliente, vencimientoGeneralDias) {
      if (this.estaEmitida()) throw new ErrorNegocio('La factura ya está emitida.');
      this.numero = numero;
      this.fechaEmision = fecha;
      const dias = this.diasVencimiento || cliente.vencimientoPactadoDias || vencimientoGeneralDias;
      this.fechaVencimiento = Fecha.sumarDias(fecha, dias);
      this.datosFiscalesEmision = {
        razonSocial: cliente.razonSocial, nombreComercial: cliente.nombreComercial, identificadorFiscal: cliente.identificadorFiscal,
        domicilioFiscal: cliente.domicilioFiscal, pais: cliente.pais, moneda: cliente.moneda,
      };
      this.retenida = false;
      this.estado = EstadoFactura.EMITIDA;
    }
    /** FR-12: documento simulado (texto con los datos que llevaría el PDF). */
    generarPDF(emisor) {
      const f = this.datosFiscalesEmision;
      this.documentoPDF = [
        'FACTURA ' + this.numero, 'Emisor: ' + emisor, 'Cliente: ' + f.razonSocial + ' · ' + f.identificadorFiscal + ' · ' + f.domicilioFiscal,
        'Fecha: ' + Fecha.formatear(this.fechaEmision) + ' · Vence: ' + Fecha.formatear(this.fechaVencimiento),
        ...this.lineas.map((l) => l.concepto + ' · ' + l.cantidad + ' × ' + l.precioUnitario.formatear() + ' = ' + l.calcularImporte().formatear()),
        'Base imponible: ' + this.baseImponible.conMoneda(), 'Impuestos: ' + this.impuestos.conMoneda(), 'Total: ' + this.total.conMoneda(),
      ].join('\n');
    }
    marcarEnviada() { if (this.estado === EstadoFactura.EMITIDA || this.estado === EstadoFactura.VENCIDA) this.estado = EstadoFactura.ENVIADA; }
    marcarVencida(hoy) { if (this.estaVencida(hoy) && [EstadoFactura.EMITIDA, EstadoFactura.ENVIADA].includes(this.estado)) { this.estado = EstadoFactura.VENCIDA; return true; } return false; }
    /** Importe positivo al conciliar y negativo al revertir (SEC_06, SEC_06b). Nunca se marca pagada de más (FR-21). */
    registrarCobro(importe, hoy) {
      const nuevo = this.cobrado.sumar(importe);
      if (nuevo.mayorQue(this.total)) throw new ErrorNegocio('El cobro supera el importe adeudado de ' + this.numero + ' (FR-21).');
      if (nuevo.esNegativo()) throw new ErrorNegocio('El cobro no puede quedar negativo.');
      this.cobrado = nuevo;
      if (this.saldoPendiente.esCero()) this.estado = EstadoFactura.PAGADA;
      else if (this.cobrado.esPositivo()) this.estado = EstadoFactura.PARCIALMENTE_CONCILIADA;
      else this.estado = this.fechaVencimiento && this.fechaVencimiento < hoy ? EstadoFactura.VENCIDA : (this.notificada || this.estado === EstadoFactura.PAGADA || this.estado === EstadoFactura.PARCIALMENTE_CONCILIADA ? EstadoFactura.ENVIADA : EstadoFactura.EMITIDA);
    }
    /** CU-14: nunca pasa a PAGADA por estas operaciones (BR-13). */
    anular(motivo) { this._cerrar(EstadoFactura.ANULADA, motivo); }
    declararIncobrable(motivo) { this._cerrar(EstadoFactura.INCOBRABLE, motivo); }
    cancelarDeuda(motivo) { this._cerrar(EstadoFactura.CANCELADA, motivo); }
    marcarRectificada(motivo) { this._cerrar(EstadoFactura.RECTIFICADA, motivo); }
    _cerrar(estado, motivo) {
      if (!this.estaEmitida()) throw new ErrorNegocio('Solo se puede aplicar a facturas emitidas.');
      if (this.estaCerrada()) throw new ErrorNegocio('La factura ya está ' + this.estado.toLowerCase() + '.');
      if (!String(motivo || '').trim()) throw new ErrorNegocio('Indica el motivo.', 'motivo');
      this.estado = estado;
    }
    registrarHistorial(fecha, texto) { this.historial.unshift({ fecha, texto }); }
  }

  /** Rectificativa vinculada a la original (FR-45, BR-09). */
  class FacturaRectificativa extends Factura {
    constructor(d) {
      super({ ...d, tipo: TipoFactura.PUNTUAL });
      this.idFacturaOriginal = d.idFacturaOriginal;
      this.motivoRectificacion = d.motivoRectificacion;
    }
    // Una rectificativa puede tener total negativo (abono).
    validarDatosFiscales(cliente) {
      return Factura.prototype.validarDatosFiscales.call(this, cliente).filter((x) => x !== 'un total mayor que 0').concat(this.total.esCero() ? ['un total distinto de 0'] : []);
    }
    detectarCausaRetencion() { return ''; }
    estaPendienteDeCobro() { return super.estaPendienteDeCobro(); }
  }

  /** Retención de una factura para CU-13. */
  class AprobacionFactura {
    constructor(d) {
      this.id = d.id;
      this.idFactura = d.idFactura;
      this.motivoRetencion = d.motivoRetencion;
      this.estado = EstadoAprobacion.PENDIENTE;
      this.fechaSolicitud = d.fechaSolicitud;
      this.fechaDecision = null;
      this.motivoDecision = null;
      this.idSolicitante = d.idSolicitante || null;
      this.idAprobador = null;
    }
    get abierta() { return this.estado === EstadoAprobacion.PENDIENTE || this.estado === EstadoAprobacion.PENDIENTE_INFORMACION; }
    aprobar(aprobador, fecha) {
      if (!this.abierta) throw new ErrorNegocio('La solicitud ya está resuelta (CU-13 FE-2).');
      if (aprobador.id === this.idSolicitante) throw new ErrorPermiso('quien aprueba no puede ser quien solicitó la factura (BR-12)');
      this.estado = EstadoAprobacion.APROBADA; this.idAprobador = aprobador.id; this.fechaDecision = fecha;
    }
    rechazar(aprobador, motivo, fecha) {
      if (!this.abierta) throw new ErrorNegocio('La solicitud ya está resuelta (CU-13 FE-2).');
      if (aprobador.id === this.idSolicitante) throw new ErrorPermiso('no puedes decidir tu propia solicitud (BR-12)');
      if (!String(motivo || '').trim()) throw new ErrorNegocio('Indica el motivo del rechazo.', 'motivo');
      this.estado = EstadoAprobacion.RECHAZADA; this.motivoDecision = motivo; this.idAprobador = aprobador.id; this.fechaDecision = fecha;
    }
    solicitarInformacion(aprobador, motivo) {
      if (!this.abierta) throw new ErrorNegocio('La solicitud ya está resuelta.');
      if (!String(motivo || '').trim()) throw new ErrorNegocio('Indica qué información falta.', 'motivo');
      this.estado = EstadoAprobacion.PENDIENTE_INFORMACION; this.motivoDecision = motivo;
    }
  }

  /** CU-14: rectificar, anular, declarar incobrable o cancelar una deuda. */
  class OperacionExcepcional {
    constructor(d) {
      this.id = d.id;
      this.idFactura = d.idFactura;
      this.tipo = d.tipo;
      this.motivo = d.motivo;
      this.estado = EstadoOperacion.PENDIENTE;
      this.lineasRectificacion = d.lineasRectificacion || null;
      this.requiereAprobacion = !!d.requiereAprobacion;
      this.idSolicitante = d.idSolicitante;
      this.idAprobador = null;
      this.fecha = d.fecha;
      this.idResultado = null; // rectificativa creada
    }
    get abierta() { return this.estado === EstadoOperacion.PENDIENTE; }
    aprobar(aprobador) {
      if (!this.abierta) throw new ErrorNegocio('La operación ya está resuelta.');
      if (aprobador.id === this.idSolicitante) throw new ErrorPermiso('quien aprueba no puede ser quien la solicitó (BR-12)');
      this.estado = EstadoOperacion.APROBADA; this.idAprobador = aprobador.id;
    }
    rechazar(aprobador, motivo) {
      if (!this.abierta) throw new ErrorNegocio('La operación ya está resuelta.');
      if (!String(motivo || '').trim()) throw new ErrorNegocio('Indica el motivo del rechazo.', 'motivo');
      this.estado = EstadoOperacion.RECHAZADA; this.idAprobador = aprobador.id; this.motivoRechazo = motivo;
    }
    marcarEjecutada(idResultado = null) { this.estado = EstadoOperacion.EJECUTADA; this.idResultado = idResultado; }
  }

  /** FR-28: filtros guardados por usuario (clientes o facturas). */
  class FiltroGuardado {
    constructor(d) { this.id = d.id; this.idUsuario = d.idUsuario; this.ambito = d.ambito; this.nombre = d.nombre; this.criterios = { ...d.criterios }; }
    aplicar() { return { ...this.criterios }; }
  }

  registrar(LineaFactura, Factura, FacturaRectificativa, AprobacionFactura, OperacionExcepcional, FiltroGuardado);
  Object.assign(T, {
    TipoFactura, EstadoFactura, EstadoAprobacion, TipoOperacion, EstadoOperacion,
    LineaFactura, Factura, FacturaRectificativa, AprobacionFactura, OperacionExcepcional, FiltroGuardado,
  });
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
