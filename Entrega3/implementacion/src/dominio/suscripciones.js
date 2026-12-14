/*
 * Bloque B · Suscripciones, tarifas y descuentos.
 * Suscripcion (Context de PD-08), PoliticaPrimerPeriodo y sus estrategias (PD-08 Strategy),
 * SolicitudDescuento y RevisionTarifaAnual.
 */
(function (T) {
  'use strict';
  const { Dinero, Fecha, ErrorNegocio, ErrorPermiso, enumeracion, registrar, ConfiguracionSistema } = T;

  const EstadoSuscripcion = enumeracion('PENDIENTE_ACTIVACION', 'ACTIVA', 'EN_PAUSA', 'CANCELADA');
  const EstadoRevision = enumeracion('PENDIENTE', 'APROBADA', 'RECHAZADA');
  const TipoDescuento = enumeracion('PORCENTAJE', 'IMPORTE');
  const EstadoDescuento = enumeracion('PENDIENTE', 'ESCALADA', 'APROBADA', 'APROBADA_CONDICIONADA', 'RECHAZADA');

  /* ------------------------------------------------------------------ PD-08 Strategy */
  /** Strategy: importe del primer periodo (el mes de alta) de una suscripción. */
  class PoliticaPrimerPeriodo {
    calcularImporte(s, periodo) { throw new Error('PoliticaPrimerPeriodo.calcularImporte() es abstracta'); }
    get nombre() { return ''; }
  }
  /**
   * Regla única de prorrateo (BR-17, FR-11): precio mensual × días que quedan del mes
   * contando el día de alta ÷ días del mes, redondeado a céntimos.
   * Caso límite: un alta el último día del mes factura 1 día; un alta el día 1, el mes completo.
   */
  class ProrrateoEstandar extends PoliticaPrimerPeriodo {
    get nombre() { return 'Prorrateo estándar'; }
    calcularImporte(s) {
      const diasMes = Fecha.diasDelMes(s.fechaInicio);
      const dias = diasMes - Fecha.dia(s.fechaInicio) + 1;
      return s.precioVigente.proporcion(dias, diasMes);
    }
  }
  /** Excepción «sin prorrateo» (CU-11 FA-4): el mes de alta no se cobra y la mensualidad completa empieza el mes siguiente. */
  class SinProrrateo extends PoliticaPrimerPeriodo {
    get nombre() { return 'Sin prorrateo'; }
    calcularImporte(s) { return Dinero.cero(s.precioVigente.moneda); }
  }
  /** Excepción «primer mes gratis» (CU-11 FA-4): no se cobra la primera mensualidad. */
  class PrimerMesGratis extends PoliticaPrimerPeriodo {
    get nombre() { return 'Primer mes gratis'; }
    calcularImporte(s) { return Dinero.cero(s.precioVigente.moneda); }
  }

  /* ------------------------------------------------------------------ Suscripcion (Context) */
  class Suscripcion {
    constructor(d) {
      this.id = d.id;
      this.idCliente = d.idCliente;
      this.plan = d.plan;
      this.precioVigente = Dinero.de(d.precioVigente, d.moneda || 'EUR');
      this.fechaInicio = d.fechaInicio;
      this.estado = d.estado || EstadoSuscripcion.ACTIVA;
      this.motivoPausa = null;
      this.fechaInicioPausa = null;
      this.fechaReactivacionPrevista = null;
      this.fechaBaja = null;
      this.motivoBaja = null;
      this.politica = d.politica || new ProrrateoEstandar(); // asociación «politica» (PD-08)
    }
    static validar(d) {
      const e = {};
      if (!String(d.plan || '').trim()) e.plan = 'Indica el plan.';
      const p = Dinero.parsear(d.precioVigente);
      if (!p || !p.esPositivo()) e.precioVigente = 'Precio mensual mayor que 0.';
      if (!Fecha.valida(d.fechaInicio)) e.fechaInicio = 'Fecha no válida.';
      return e;
    }
    asignarPolitica(p) {
      if (!(p instanceof PoliticaPrimerPeriodo)) throw new ErrorNegocio('Política no válida');
      this.politica = p;
    }
    esPrimerPeriodo(periodo) { return periodo === Fecha.periodo(this.fechaInicio); }
    /** CU-11 paso 2 y FA-1: activa en el periodo, sin pausa ni baja efectiva y con el inicio ya alcanzado. */
    esFacturable(periodo) {
      const ini = Fecha.inicioPeriodo(periodo), fin = Fecha.finPeriodo(periodo);
      if (this.fechaInicio > fin) return false;
      if (this.fechaBaja && this.fechaBaja <= ini) return false;
      if (this.fechaInicioPausa && this.fechaInicioPausa <= ini && (!this.fechaReactivacionPrevista || this.fechaReactivacionPrevista > ini)) return false;
      return this.estado !== EstadoSuscripcion.CANCELADA || (this.fechaBaja && this.fechaBaja > ini);
    }
    /** Importe del periodo. En el mes de alta decide la política (Strategy); después, la mensualidad completa. */
    calcularProrrateo(periodo) {
      if (this.esPrimerPeriodo(periodo)) return this.politica.calcularImporte(this, periodo);
      return this.precioVigente;
    }
    /** CU-05: pausa con motivo, fecha de inicio y reactivación prevista opcional (BR-15). */
    pausar(motivo, desde, reactivacion = null) {
      if (!String(motivo || '').trim()) throw new ErrorNegocio('Indica el motivo de la pausa.', 'motivo');
      if (!Fecha.valida(desde)) throw new ErrorNegocio('Fecha de inicio no válida.', 'desde');
      if (reactivacion && reactivacion <= desde) throw new ErrorNegocio('La reactivación debe ser posterior al inicio de la pausa.', 'reactivacion');
      if (this.estado === EstadoSuscripcion.CANCELADA) throw new ErrorNegocio('La suscripción está dada de baja.');
      this.motivoPausa = motivo; this.fechaInicioPausa = desde; this.fechaReactivacionPrevista = reactivacion || null;
    }
    reactivar() { this.estado = EstadoSuscripcion.ACTIVA; this.motivoPausa = null; this.fechaInicioPausa = null; this.fechaReactivacionPrevista = null; }
    /** BR-14: deja de generar mensualidades desde la fecha; el recobro de lo pendiente sigue. */
    darDeBaja(fecha, motivo) {
      if (!Fecha.valida(fecha)) throw new ErrorNegocio('Fecha de baja no válida.', 'fecha');
      if (!String(motivo || '').trim()) throw new ErrorNegocio('Indica el motivo de la baja.', 'motivo');
      this.fechaBaja = fecha; this.motivoBaja = motivo;
    }
    /** Pone al día el estado según la fecha (lo llama el planificador cada día). */
    actualizarEstado(hoy) {
      const antes = this.estado;
      if (this.fechaBaja && this.fechaBaja <= hoy) this.estado = EstadoSuscripcion.CANCELADA;
      else if (this.fechaInicio > hoy) this.estado = EstadoSuscripcion.PENDIENTE_ACTIVACION;
      else if (this.fechaInicioPausa && this.fechaInicioPausa <= hoy && (!this.fechaReactivacionPrevista || this.fechaReactivacionPrevista > hoy)) this.estado = EstadoSuscripcion.EN_PAUSA;
      else {
        if (this.fechaReactivacionPrevista && this.fechaReactivacionPrevista <= hoy) { this.motivoPausa = null; this.fechaInicioPausa = null; this.fechaReactivacionPrevista = null; }
        this.estado = EstadoSuscripcion.ACTIVA;
      }
      return antes !== this.estado ? this.estado : null;
    }
  }

  /* ------------------------------------------------------------------ SolicitudDescuento (CU-07, CU-08, CU-09) */
  class SolicitudDescuento {
    constructor(d) {
      this.id = d.id;
      this.idCliente = d.idCliente;
      this.idSuscripcion = d.idSuscripcion;
      this.tipo = d.tipo;
      this.valor = d.tipo === TipoDescuento.IMPORTE ? Dinero.de(d.valor) : String(d.valor).replace(',', '.');
      this.motivo = d.motivo;
      this.fechaVigencia = d.fechaVigencia;
      this.fechaFin = d.fechaFin || null;
      this.estado = EstadoDescuento.PENDIENTE;
      this.condicion = null;
      this.motivoDecision = null;
      this.fechaSolicitud = d.fechaSolicitud;
      this.fechaDecision = null;
      this.idSolicitante = d.idSolicitante;
      this.idAprobador = null;
    }
    static validar(d) {
      const e = {};
      if (d.tipo === TipoDescuento.PORCENTAJE) {
        let f = null; try { f = Dinero.fraccion(d.valor); } catch (x) { /* no válido */ }
        if (!f || f.num <= 0n || f.num > 100n * f.den) e.valor = 'Porcentaje entre 0 y 100.';
      } else if (d.tipo === TipoDescuento.IMPORTE) {
        const v = Dinero.parsear(d.valor); if (!v || !v.esPositivo()) e.valor = 'Importe mayor que 0.';
      } else e.tipo = 'Elige el tipo de descuento.';
      if (!String(d.motivo || '').trim()) e.motivo = 'Explica el motivo.';
      if (!Fecha.valida(d.fechaVigencia)) e.fechaVigencia = 'Fecha no válida.';
      if (d.fechaFin && (!Fecha.valida(d.fechaFin) || d.fechaFin < d.fechaVigencia)) e.fechaFin = 'Debe ser posterior al inicio.';
      return e;
    }
    get abierta() { return [EstadoDescuento.PENDIENTE, EstadoDescuento.ESCALADA].includes(this.estado); }
    get aprobada() { return [EstadoDescuento.APROBADA, EstadoDescuento.APROBADA_CONDICIONADA].includes(this.estado); }
    /** FR-18: compara con el umbral configurable leído del Singleton (PD-05). */
    superaUmbral(precioReferencia) {
      const umbral = ConfiguracionSistema.obtenerInstancia().umbralDescuento;
      if (this.tipo === TipoDescuento.PORCENTAJE) {
        const a = Dinero.fraccion(this.valor), b = Dinero.fraccion(umbral);
        return a.num * b.den > b.num * a.den;
      }
      return !!precioReferencia && this.valor.mayorQue(precioReferencia.porcentaje(umbral));
    }
    /** Importe que descuenta sobre una mensualidad. */
    importeSobre(base) {
      if (this.tipo === TipoDescuento.PORCENTAJE) return base.porcentaje(this.valor);
      return this.valor.mayorQue(base) ? base : this.valor;
    }
    vigenteEn(periodo) {
      const ini = Fecha.inicioPeriodo(periodo);
      return this.aprobada && Fecha.periodo(this.fechaVigencia) <= periodo && (!this.fechaFin || this.fechaFin >= ini);
    }
    descripcion() { return this.tipo === TipoDescuento.PORCENTAJE ? this.valor.replace('.', ',') + ' %' : this.valor.conMoneda(); }
    _comprobarAprobador(aprobador, precioReferencia) {
      if (!this.abierta) throw new ErrorNegocio('La solicitud ya está resuelta.');
      if (aprobador.id === this.idSolicitante) throw new ErrorPermiso('quien aprueba no puede ser quien hizo la solicitud (BR-12)');
      if (this.superaUmbral(precioReferencia) && !aprobador.esSuperadministrador()) throw new ErrorPermiso('supera el umbral de descuento: decide el Superadministrador (CU-09)');
    }
    aprobar(aprobador, fecha, precioReferencia, condicion = null) {
      this._comprobarAprobador(aprobador, precioReferencia);
      this.estado = condicion ? EstadoDescuento.APROBADA_CONDICIONADA : EstadoDescuento.APROBADA;
      this.condicion = condicion; this.idAprobador = aprobador.id; this.fechaDecision = fecha;
    }
    rechazar(aprobador, motivo, fecha) {
      if (!this.abierta) throw new ErrorNegocio('La solicitud ya está resuelta.');
      if (aprobador.id === this.idSolicitante) throw new ErrorPermiso('no puedes decidir tu propia solicitud (BR-12)');
      if (!String(motivo || '').trim()) throw new ErrorNegocio('Indica el motivo del rechazo.', 'motivo');
      this.estado = EstadoDescuento.RECHAZADA; this.motivoDecision = motivo; this.idAprobador = aprobador.id; this.fechaDecision = fecha;
    }
    /** CU-08 FA-3: pasa al Superadministrador. */
    escalar() {
      if (this.estado !== EstadoDescuento.PENDIENTE) throw new ErrorNegocio('Solo se escalan solicitudes pendientes.');
      this.estado = EstadoDescuento.ESCALADA;
    }
  }

  /* ------------------------------------------------------------------ RevisionTarifaAnual (CU-06, FR-10) */
  class RevisionTarifaAnual {
    constructor(d) {
      this.id = d.id;
      this.idCliente = d.idCliente;
      this.idSuscripcion = d.idSuscripcion;
      this.fechaRevision = d.fechaRevision;
      this.facturacionAnualVerificada = Dinero.de(d.facturacionAnualVerificada);
      this.precioAnterior = Dinero.de(d.precioAnterior);
      this.precioNuevo = Dinero.de(d.precioNuevo);
      this.fechaDecision = null;
      this.estado = EstadoRevision.PENDIENTE;
      this.motivoRechazo = null;
      this.idSolicitante = d.idSolicitante;
      this.idAprobador = null;
    }
    /** Propone el rango que corresponde a la facturación anual. */
    static proponerRango(rangos, facturacion) { return rangos.find((r) => r.contiene(facturacion)) || null; }
    aprobar(aprobador, fecha, suscripcion) {
      if (this.estado !== EstadoRevision.PENDIENTE) throw new ErrorNegocio('La revisión ya está resuelta.');
      if (aprobador.id === this.idSolicitante) throw new ErrorPermiso('quien aprueba no puede ser quien propuso el cambio (BR-12)');
      this.estado = EstadoRevision.APROBADA; this.idAprobador = aprobador.id; this.fechaDecision = fecha;
      suscripcion.precioVigente = this.precioNuevo; // BR-11: solo afecta a las facturas futuras
    }
    rechazar(aprobador, motivo, fecha) {
      if (this.estado !== EstadoRevision.PENDIENTE) throw new ErrorNegocio('La revisión ya está resuelta.');
      if (!String(motivo || '').trim()) throw new ErrorNegocio('Indica el motivo del rechazo.', 'motivo');
      this.estado = EstadoRevision.RECHAZADA; this.motivoRechazo = motivo; this.idAprobador = aprobador.id; this.fechaDecision = fecha;
    }
  }

  registrar(Suscripcion, ProrrateoEstandar, SinProrrateo, PrimerMesGratis, SolicitudDescuento, RevisionTarifaAnual);
  Object.assign(T, {
    EstadoSuscripcion, EstadoRevision, TipoDescuento, EstadoDescuento,
    PoliticaPrimerPeriodo, ProrrateoEstandar, SinProrrateo, PrimerMesGratis, Suscripcion, SolicitudDescuento, RevisionTarifaAnual,
  });
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
