/*
 * PD-03 Facade · FachadaCobros (bloque D). Sigue SEC_05, SEC_06 y SEC_06b.
 * Es el Client de PD-01: pide los pagos a cada SistemaPagos (AdaptadorStripe, AdaptadorRevolut)
 * sin saber qué proveedor hay detrás.
 */
(function (T) {
  'use strict';
  const {
    FachadaBase, ResultadoOperacion, Permisos, ErrorNegocio, Dinero, Fecha, MovimientoCobro, Conciliacion, Incidencia,
    EjecucionTarea, EstadoMovimiento, TipoConciliacion, TipoEjecucion, TipoIncidencia, Prioridad, CategoriaNotificacion, FuenteCobro,
  } = T;

  class FachadaCobros extends FachadaBase {
    get sistemasPagos() { return this.ctx.sistemasPagos; }

    /* =========================================================== CU-16 registrar movimiento */
    /** Webhook o consulta periódica: registra el movimiento sin duplicarlo y lo concilia si la coincidencia es clara. */
    notificarCobro(m) {
      if (m.esDuplicado(this.almacen.lista('movimientos'))) return 'DESCARTADO_DUPLICADO'; // FE-1
      m.id = this.almacen.nuevoId('m');
      this.almacen.agregar('movimientos', m);
      const f = this._buscarFacturaPorReferencia(m.referencia);
      if (f && f.moneda === m.moneda && f.estaPendienteDeCobro() && !m.importe.mayorQue(f.saldoPendiente)) {
        this._conciliar(m, f, m.importe, TipoConciliacion.AUTOMATICA, 'Referencia exacta ' + f.numero, null);
        return 'CONCILIADO';
      }
      // FA-2: sin referencia clara queda pendiente y se avisa a una persona.
      const responsable = f ? this.almacen.cliente(f.idCliente).idResponsable : null;
      const msg = 'Cobro de ' + m.importe.conMoneda() + ' (' + m.fuente + ') pendiente de conciliar' + (m.referencia ? ' · ref. ' + m.referencia : ' sin referencia');
      if (responsable) this._notificar(responsable, CategoriaNotificacion.COBROS, msg, { tipo: 'MovimientoCobro', id: m.id }, true);
      else this._notificarAdministradores(CategoriaNotificacion.COBROS, msg, { tipo: 'MovimientoCobro', id: m.id });
      return 'PENDIENTE_CONCILIACION';
    }
    /** CU-16 FA-1: consulta periódica a través de la interfaz SistemaPagos (Target de PD-01). */
    consultarPagos() {
      this._comprobar('cobros.consultarPagos');
      const desde = this.almacen.estado.ultimaConsultaPagos || '2026-01-01T00:00';
      const ej = this.almacen.agregar('ejecuciones', new EjecucionTarea({ id: this.almacen.nuevoId('ej'), tipo: TipoEjecucion.CONSULTA_PAGOS, inicio: this.reloj.ahora() }));
      const resultado = { nuevos: 0, conciliados: 0, duplicados: 0, errores: [] };
      for (const sp of this.sistemasPagos) {
        try {
          for (const m of sp.consultarPagos(desde)) {
            const r = this.notificarCobro(m);
            if (r === 'DESCARTADO_DUPLICADO') resultado.duplicados += 1;
            else { resultado.nuevos += 1; if (r === 'CONCILIADO') resultado.conciliados += 1; }
          }
        } catch (e) { // FE-2: se registra y se recupera en la siguiente consulta
          const idError = this._registrarErrorIntegracion(sp.nombre, e.message);
          ej.errores.push({ origen: sp.nombre, causa: e.message, idError });
          resultado.errores.push(sp.nombre + ': ' + e.message + ' (' + idError + ')');
        }
      }
      if (!resultado.errores.length) this.almacen.estado.ultimaConsultaPagos = this.reloj.ahora();
      ej.terminar(this.reloj.ahora(), resultado.nuevos + ' movimientos nuevos, ' + resultado.conciliados + ' conciliados automáticamente, ' + resultado.duplicados + ' duplicados descartados');
      this._guardar();
      return resultado;
    }

    /* =========================================================== CU-17 conciliar */
    listarMovimientos(filtro = 'pendientes') {
      const u = this._comprobar('cobros.conciliar');
      return this.almacen.lista('movimientos')
        .filter((m) => (filtro === 'todos' || (filtro === 'conciliados' ? m.estado === EstadoMovimiento.CONCILIADO : m.estado !== EstadoMovimiento.CONCILIADO)) && this._puedeVer(u, m))
        .sort((a, b) => b.fecha.localeCompare(a.fecha))
        .map((m) => ({ movimiento: m, conciliaciones: this._conciliacionesDe(m) }));
    }
    obtenerMovimiento(id) {
      const u = this._comprobar('cobros.conciliar');
      const m = this._movimiento(id);
      if (!this._puedeVer(u, m)) throw new T.ErrorPermiso('el movimiento corresponde a un cliente que no tienes asignado');
      return { movimiento: m, conciliaciones: this._conciliacionesDe(m), propuestas: this.proponerFacturas(id) };
    }
    /** Propuesta automática: facturas pendientes ordenadas por coincidencia (referencia, importe, nombre). */
    proponerFacturas(idMovimiento) {
      const u = this._comprobar('cobros.conciliar');
      const m = this._movimiento(idMovimiento);
      const concepto = (m.concepto + ' ' + m.referencia).toLowerCase();
      return this.almacen.lista('facturas')
        .filter((f) => f.estaPendienteDeCobro() && f.moneda === m.moneda && Permisos.veCliente(u, this.almacen.cliente(f.idCliente)))
        .map((f) => {
          const c = this.almacen.cliente(f.idCliente);
          const motivos = [];
          let puntos = 0;
          if (m.referencia && f.numero === m.referencia) { puntos += 100; motivos.push('referencia exacta'); }
          else if (m.referencia && f.numero.startsWith(m.referencia.replace(/[?*].*$/, '')) && m.referencia.length > 6) { puntos += 30; motivos.push('referencia parecida'); }
          if (f.saldoPendiente.igual(m.disponible)) { puntos += 40; motivos.push('mismo importe'); }
          const palabra = c.nombreComercial.split(/\s+/)[0].toLowerCase();
          if (palabra.length > 3 && concepto.includes(palabra)) { puntos += 25; motivos.push('nombre del cliente en el concepto'); }
          return { factura: f, cliente: c, puntos, motivos, importePropuesto: m.disponible.menorQue(f.saldoPendiente) ? m.disponible : f.saldoPendiente };
        })
        .filter((p) => p.puntos > 0)
        .sort((a, b) => b.puntos - a.puntos || a.factura.fechaVencimiento.localeCompare(b.factura.fechaVencimiento))
        .slice(0, 8);
    }
    /** Busca facturas pendientes del usuario para asociar a mano. */
    facturasConciliables(idMovimiento, texto = '') {
      const u = this._comprobar('cobros.conciliar');
      const m = this._movimiento(idMovimiento);
      const t = String(texto).toLowerCase();
      return this.almacen.lista('facturas').filter((f) => f.estaPendienteDeCobro() && f.moneda === m.moneda)
        .map((f) => ({ factura: f, cliente: this.almacen.cliente(f.idCliente) }))
        .filter(({ factura: f, cliente: c }) => Permisos.veCliente(u, c) && (!t || f.numero.toLowerCase().includes(t) || c.nombreComercial.toLowerCase().includes(t)))
        .sort((a, b) => a.factura.fechaVencimiento.localeCompare(b.factura.fechaVencimiento));
    }
    /**
     * Asocia el movimiento a una o varias facturas con los importes indicados (SEC_06).
     * @param asignaciones [{ idFactura, importe }] importe en texto o Dinero
     * @param dejarDiferenciaPendiente si sobra importe, abre una incidencia de cobro (FR-21)
     */
    asociar(idMovimiento, asignaciones, dejarDiferenciaPendiente = false) {
      const u = this._comprobar('cobros.conciliar');
      const m = this._movimiento(idMovimiento);
      if (m.estado === EstadoMovimiento.CONCILIADO) return ResultadoOperacion.error('El movimiento ya está conciliado (CU-17 FE-2).');
      if (!asignaciones || !asignaciones.length) return ResultadoOperacion.error('Selecciona al menos una factura con su importe.');
      const lineas = [];
      let suma = Dinero.cero(m.moneda);
      for (const a of asignaciones) {
        const f = this._factura(a.idFactura);
        this._comprobarCliente(u, this.almacen.cliente(f.idCliente));
        const imp = a.importe instanceof Dinero ? a.importe : Dinero.parsear(a.importe, m.moneda);
        if (!imp || !imp.esPositivo()) return ResultadoOperacion.error('Importe no válido para ' + f.numero + '.');
        if (f.moneda !== m.moneda) return ResultadoOperacion.error('La moneda de ' + f.numero + ' no coincide con la del cobro.');
        if (!f.estaPendienteDeCobro()) return ResultadoOperacion.error(f.numero + ' no tiene saldo pendiente.');
        if (imp.mayorQue(f.saldoPendiente)) return ResultadoOperacion.error('Importe superior al adeudado en ' + f.numero + ' (pendiente ' + f.saldoPendiente.conMoneda() + '). No se marca como pagada de más (CU-17 FE-1).');
        suma = suma.sumar(imp);
        lineas.push({ f, imp });
      }
      if (suma.mayorQue(m.disponible)) return ResultadoOperacion.error('La suma (' + suma.conMoneda() + ') supera el importe disponible del cobro (' + m.disponible.conMoneda() + ').');
      lineas.forEach(({ f, imp }) => this._conciliar(m, f, imp, TipoConciliacion.MANUAL, null, u.id));
      const diferencia = m.disponible;
      let texto = 'Cobro asociado a ' + lineas.map((l) => l.f.numero).join(', ') + '.';
      if (diferencia.esPositivo()) {
        texto += ' Quedan ' + diferencia.conMoneda() + ' sin asignar.';
        if (dejarDiferenciaPendiente) { this._registrarDiferenciaPendiente(m, lineas[0].f, diferencia); texto += ' Se ha abierto una incidencia para revisarlo (FR-21).'; }
      }
      this._guardar();
      return ResultadoOperacion.ok(texto, { diferencia });
    }
    /** CU-17 FA-3 y SEC_06b: deshace sin borrar; queda quién, cuándo y por qué (FR-22). */
    revertirConciliacion(idConciliacion, motivo) {
      const u = this._comprobar('cobros.conciliar');
      const c = this.almacen.buscar('conciliaciones', idConciliacion);
      if (!c) throw new ErrorNegocio('Conciliación no encontrada.');
      const f = this._factura(c.idFactura);
      this._comprobarCliente(u, this.almacen.cliente(f.idCliente));
      c.revertir(motivo, u.id, this.reloj.ahora());
      f.registrarCobro(c.importeAsignado.negar(), this.hoy);
      this._movimiento(c.idMovimiento).liberar(c.importeAsignado);
      f.registrarHistorial(this.hoy, 'Conciliación de ' + c.importeAsignado.conMoneda() + ' deshecha por ' + u.nombre + ': ' + motivo);
      this._auditar('Revertir conciliación', 'Conciliacion', c.id, { realizadaPor: c.regla || this.nombreUsuario(c.idUsuario), importe: c.importeAsignado.aDecimal() }, { motivo });
      this._guardar();
      return ResultadoOperacion.ok('Conciliación deshecha. La factura ' + f.numero + ' vuelve a tener ' + f.saldoPendiente.conMoneda() + ' pendientes.');
    }

    /* =========================================================== simulación de las APIs externas (UI-26) */
    /** Un pago nuevo llega al proveedor (Stripe o Revolut) en su propio formato; se recoge con consultarPagos(). */
    simularPagoEntrante(fuente, importe, referencia, concepto) {
      this._comprobar('monitorizacion.consultar');
      const d = Dinero.parsear(importe);
      if (!d || !d.esPositivo()) throw new ErrorNegocio('Importe no válido.', 'importe');
      const n = this.almacen.externos.stripe.cargos.length + this.almacen.externos.revolut.transacciones.length + 1;
      if (fuente === FuenteCobro.STRIPE) {
        this.ctx.apis.stripe.simularCargo({ id: 'ch_sim' + n, amount: d.centimos, currency: 'eur', status: 'succeeded', created: Math.floor(new Date(this.reloj.ahora() + 'Z').getTime() / 1000), description: concepto || 'Pago con tarjeta', metadata: referencia ? { factura: referencia } : {} });
      } else {
        this.ctx.apis.revolut.simularTransaccion({ id: 'rv-sim-' + n, state: 'completed', created_at: this.reloj.ahora() + ':00Z', reference: referencia || '', legs: [{ amount: d.aDecimal(), currency: 'EUR', description: concepto || 'Transferencia' }] });
      }
      this._guardar();
    }
    alternarProveedorPagos(fuente, disponible) {
      this._comprobar('monitorizacion.consultar');
      this.almacen.externos[fuente === FuenteCobro.STRIPE ? 'stripe' : 'revolut'].disponible = !!disponible;
      this._guardar();
    }

    /* =========================================================== privadas (automensajes de :Sistema en la Entrega 2) */
    _conciliar(m, f, importe, tipo, regla, idUsuario) {
      const c = this.almacen.agregar('conciliaciones', new Conciliacion({ id: this.almacen.nuevoId('co'), idMovimiento: m.id, idFactura: f.id, importeAsignado: importe, tipo, regla, idUsuario, fecha: this.reloj.ahora() }));
      m.asignar(importe);
      f.registrarCobro(importe, this.hoy);
      f.registrarHistorial(this.hoy, 'Cobro de ' + importe.conMoneda() + ' conciliado (' + (regla || this.nombreUsuario(idUsuario)) + ')');
      this.almacen.cliente(f.idCliente).registrarEvento(this.hoy, 'Cobro ' + importe.conMoneda() + ' conciliado (' + f.numero + ')');
      this._auditar('Conciliar cobro', 'Conciliacion', c.id, null, { factura: f.numero, importe: importe.aDecimal(), tipo });
      return c;
    }
    _buscarFacturaPorReferencia(ref) { return ref ? this.almacen.facturaPorNumero(String(ref).trim()) : null; }
    _registrarDiferenciaPendiente(m, f, diferencia) {
      const c = this.almacen.cliente(f.idCliente);
      m.diferenciaRevisada = true;
      this.almacen.agregar('incidencias', new Incidencia({
        id: this.almacen.nuevoId('i'), codigo: this.almacen.nuevoCodigoIncidencia(), tipo: TipoIncidencia.COBRO, prioridad: Prioridad.MEDIA,
        descripcion: 'Diferencia de ' + diferencia.conMoneda() + ' sin asignar en el cobro ' + m.fuente + ' del ' + Fecha.formatear(m.fecha) + ' (FR-21).',
        fechaCreacion: this.reloj.ahora(), idCliente: c.id, idResponsable: c.idResponsable, elemento: { tipo: 'MovimientoCobro', id: m.id },
      }));
    }
    _movimiento(id) { const m = this.almacen.movimiento(id); if (!m) throw new ErrorNegocio('Movimiento no encontrado.'); return m; }
    _conciliacionesDe(m) { return this.almacen.lista('conciliaciones').filter((c) => c.idMovimiento === m.id).map((c) => ({ conciliacion: c, factura: this.almacen.factura(c.idFactura) })); }
    /** El operativo ve los movimientos sin asignar y los de sus clientes. */
    _puedeVer(u, m) {
      if (u.rango >= Permisos.ADMIN) return true;
      const cs = this._conciliacionesDe(m);
      if (!cs.length) { const f = this._buscarFacturaPorReferencia(m.referencia); return !f || Permisos.veCliente(u, this.almacen.cliente(f.idCliente)); }
      return cs.some((x) => Permisos.veCliente(u, this.almacen.cliente(x.factura.idCliente)));
    }
  }

  T.FachadaCobros = FachadaCobros;
  void MovimientoCobro;
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
