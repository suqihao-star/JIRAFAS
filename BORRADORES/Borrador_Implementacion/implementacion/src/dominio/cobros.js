/*
 * Bloque D · Cobros.
 * MovimientoCobro, Conciliacion y PD-01 Adapter:
 *   Target   SistemaPagos           consultarPagos(desde) → MovimientoCobro[]
 *   Adapter  AdaptadorStripe, AdaptadorRevolut
 *   Adaptee  ClienteApiStripe, ClienteApiRevolut (librerías externas simuladas, con su propio formato)
 */
(function (T) {
  'use strict';
  const { Dinero, ErrorNegocio, enumeracion, registrar } = T;

  const FuenteCobro = enumeracion('STRIPE', 'REVOLUT', 'OTRA');
  const EstadoMovimiento = enumeracion('PENDIENTE_CONCILIACION', 'PARCIAL', 'CONCILIADO');
  const TipoConciliacion = enumeracion('AUTOMATICA', 'MANUAL');

  class MovimientoCobro {
    constructor(d) {
      this.id = d.id || null;
      this.fuente = d.fuente;
      this.idExterno = d.idExterno;
      this.importe = Dinero.de(d.importe, d.moneda || 'EUR');
      this.fecha = d.fecha;
      this.moneda = d.moneda || 'EUR';
      this.concepto = d.concepto || '';
      this.referencia = d.referencia || '';
      this.estado = EstadoMovimiento.PENDIENTE_CONCILIACION;
      this.asignado = Dinero.cero(this.moneda);
      this.diferenciaRevisada = false; // FR-21: diferencia señalada para revisión
    }
    get disponible() { return this.importe.restar(this.asignado); }
    /** CU-16 FE-1: (fuente, idExterno) es único; un evento repetido no se cuenta dos veces. */
    esDuplicado(existentes) { return existentes.some((m) => m.fuente === this.fuente && m.idExterno === this.idExterno); }
    asignar(importe) {
      if (importe.mayorQue(this.disponible)) throw new ErrorNegocio('La suma supera el importe disponible del movimiento (' + this.disponible.conMoneda() + ').');
      this.asignado = this.asignado.sumar(importe);
      this._actualizarEstado();
    }
    liberar(importe) { this.asignado = this.asignado.restar(importe); this._actualizarEstado(); }
    _actualizarEstado() {
      this.estado = this.asignado.esCero() ? EstadoMovimiento.PENDIENTE_CONCILIACION
        : this.disponible.esCero() ? EstadoMovimiento.CONCILIADO : EstadoMovimiento.PARCIAL;
    }
  }

  class Conciliacion {
    constructor(d) {
      this.id = d.id;
      this.idMovimiento = d.idMovimiento;
      this.idFactura = d.idFactura;
      this.importeAsignado = d.importeAsignado;
      this.tipo = d.tipo;
      this.regla = d.regla || null; // regla automática que la hizo
      this.idUsuario = d.idUsuario || null; // o usuario
      this.fecha = d.fecha;
      this.revertida = false;
      this.fechaReversion = null;
      this.motivoReversion = null;
      this.idRevertidaPor = null;
    }
    /** FR-22: no se borra; queda quién, cuándo y por qué. */
    revertir(motivo, idUsuario, fecha) {
      if (this.revertida) throw new ErrorNegocio('La conciliación ya está revertida.');
      if (!String(motivo || '').trim()) throw new ErrorNegocio('El motivo es obligatorio.', 'motivo');
      this.revertida = true; this.motivoReversion = motivo; this.idRevertidaPor = idUsuario; this.fechaReversion = fecha;
    }
  }

  /* ------------------------------------------------------------------ Adaptees (APIs externas simuladas) */
  /** Simula la librería de Stripe: importes en céntimos (entero) y fechas en segundos desde 1970. */
  class ClienteApiStripe {
    constructor(datos) { this.datos = datos; } // { cargos: [...], disponible }
    listarCargos(parametros) {
      if (this.datos.disponible === false) throw new Error('Stripe no responde (timeout)');
      const desde = (parametros && parametros.created && parametros.created.gte) || 0;
      return this.datos.cargos.filter((c) => c.created >= desde).map((c) => ({ ...c, metadata: { ...(c.metadata || {}) } }));
    }
    /** Solo para la simulación: un cargo nuevo llega a Stripe. */
    simularCargo(c) { this.datos.cargos.push(c); }
  }
  /** Simula la API de Revolut Business: importes en texto decimal y fechas ISO. */
  class ClienteApiRevolut {
    constructor(datos) { this.datos = datos; } // { transacciones: [...], disponible }
    obtenerTransacciones(desdeIso) {
      if (this.datos.disponible === false) throw new Error('Revolut no responde (503)');
      return this.datos.transacciones.filter((t) => t.created_at >= desdeIso).map((t) => ({ ...t, legs: (t.legs || []).map((l) => ({ ...l })) }));
    }
    simularTransaccion(t) { this.datos.transacciones.push(t); }
  }

  /* ------------------------------------------------------------------ Target y Adapters */
  /** Target: la interfaz que espera el sistema (ya existía en la Entrega 2). */
  class SistemaPagos {
    /** @param {string} desde fecha y hora ISO. @returns {MovimientoCobro[]} */
    consultarPagos(desde) { throw new Error('SistemaPagos.consultarPagos() es abstracta'); }
    get nombre() { return ''; }
  }

  class AdaptadorStripe extends SistemaPagos {
    constructor(api) { super(); this.api = api; }
    get nombre() { return 'Stripe'; }
    consultarPagos(desde) {
      const segundos = Math.floor(new Date(desde.length <= 10 ? desde + 'T00:00:00Z' : desde + 'Z').getTime() / 1000);
      return this.api.listarCargos({ created: { gte: segundos } }).filter((c) => c.status === 'succeeded').map((c) => this.convertir(c));
    }
    /** Céntimos → Dinero, segundos → fecha ISO, moneda en mayúsculas. */
    convertir(c) {
      const moneda = String(c.currency).toUpperCase();
      return new MovimientoCobro({
        fuente: FuenteCobro.STRIPE, idExterno: c.id, importe: Dinero.deCentimos(c.amount, moneda), moneda,
        fecha: new Date(c.created * 1000).toISOString().slice(0, 10), concepto: c.description || '', referencia: (c.metadata && c.metadata.factura) || '',
      });
    }
  }

  class AdaptadorRevolut extends SistemaPagos {
    constructor(api) { super(); this.api = api; }
    get nombre() { return 'Revolut'; }
    consultarPagos(desde) {
      return this.api.obtenerTransacciones(desde.slice(0, 10)).filter((t) => t.state === 'completed').map((t) => this.convertir(t));
    }
    /** Texto decimal → Dinero; la referencia y el importe vienen en la primera «leg». */
    convertir(t) {
      const leg = (t.legs && t.legs[0]) || {};
      return new MovimientoCobro({
        fuente: FuenteCobro.REVOLUT, idExterno: t.id, importe: Dinero.de(String(leg.amount), leg.currency), moneda: leg.currency,
        fecha: t.created_at.slice(0, 10), concepto: leg.description || '', referencia: t.reference || '',
      });
    }
  }

  registrar(MovimientoCobro, Conciliacion);
  Object.assign(T, {
    FuenteCobro, EstadoMovimiento, TipoConciliacion, MovimientoCobro, Conciliacion,
    SistemaPagos, AdaptadorStripe, AdaptadorRevolut, ClienteApiStripe, ClienteApiRevolut,
  });
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
