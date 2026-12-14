/*
 * Bloque E · Seguimiento, consulta e informes.
 * Notificacion, ReglaAlerta, Incidencia, Comentario (ConcreteSubject de PD-06), Informe,
 * ObjetivoFacturacion, CentroCoste y los observadores concretos de PD-06:
 * NotificadorUsuarios y GestorIncidencias.
 */
(function (T) {
  'use strict';
  const { Dinero, Fecha, ErrorNegocio, enumeracion, registrar, SujetoObservable, ObservadorEvento, EventoDominio, TipoEvento } = T;

  const TipoAlerta = enumeracion('DIAS_VENCIDA', 'IMPORTE_PENDIENTE');
  const TipoIncidencia = enumeracion('ENTREGA', 'COBRO', 'FACTURACION', 'OTRA');
  const EstadoIncidencia = enumeracion('ABIERTA', 'EN_CURSO', 'RESUELTA', 'CERRADA');
  const Prioridad = enumeracion('BAJA', 'MEDIA', 'ALTA');
  const FormatoInforme = enumeracion('CSV', 'PDF');
  const EstadoInforme = enumeracion('PENDIENTE', 'PROCESANDO', 'COMPLETADO', 'COMPLETADO_CON_ERRORES');
  const TipoCentroCoste = enumeracion('CENTRO_COSTE', 'PROYECTO');
  // Categorías de aviso para las preferencias de FR-24.
  const CategoriaNotificacion = enumeracion('ENTREGA', 'COBROS', 'APROBACIONES', 'MENCIONES', 'ALERTAS', 'TAREAS', 'SISTEMA');

  class Notificacion {
    constructor(d) {
      this.id = d.id;
      this.idDestinatario = d.idDestinatario;
      this.categoria = d.categoria;
      this.mensaje = d.mensaje;
      this.elementoRelacionado = d.elementoRelacionado || null; // { tipo, id }
      this.fecha = d.fecha;
      this.requiereAccion = !!d.requiereAccion;
      this.canales = d.canales || { app: true, email: false, resumen: false };
      this.leida = false;
      this.resuelta = false;
    }
    marcarLeida() { this.leida = true; }
    marcarResuelta() {
      if (!this.requiereAccion) throw new ErrorNegocio('Este aviso no requiere acción.');
      this.resuelta = true; this.leida = true;
    }
  }

  /** FR-42: conjunto cerrado de reglas parametrizables. */
  class ReglaAlerta {
    constructor(d) { this.id = d.id; this.tipo = d.tipo; this.umbral = String(d.umbral); this.activa = d.activa !== false; this.avisados = {}; }
    static validar(d) {
      if (d.tipo === TipoAlerta.DIAS_VENCIDA) return Number.isInteger(Number(d.umbral)) && Number(d.umbral) >= 1 ? {} : { umbral: 'Número de días mayor que 0.' };
      if (d.tipo === TipoAlerta.IMPORTE_PENDIENTE) { const v = Dinero.parsear(d.umbral); return v && v.esPositivo() ? {} : { umbral: 'Importe mayor que 0.' }; }
      return { tipo: 'Tipo no válido.' };
    }
    descripcion() {
      return this.tipo === TipoAlerta.DIAS_VENCIDA ? 'Facturas con más de ' + this.umbral + ' días vencidas'
        : 'Clientes con más de ' + Dinero.de(this.umbral).conMoneda() + ' pendientes';
    }
    /** Devuelve los casos que cumplen la regla: [{ clave, idCliente, idFactura, texto }]. */
    evaluar(facturas, clientes, hoy) {
      if (!this.activa) return [];
      if (this.tipo === TipoAlerta.DIAS_VENCIDA) {
        const n = Number(this.umbral);
        return facturas.filter((f) => f.estaVencida(hoy) && Fecha.diasEntre(f.fechaVencimiento, hoy) > n)
          .map((f) => ({ clave: f.id, idCliente: f.idCliente, idFactura: f.id, texto: f.numero + ' lleva ' + Fecha.diasEntre(f.fechaVencimiento, hoy) + ' días vencida' }));
      }
      const umbral = Dinero.de(this.umbral);
      return clientes.map((c) => {
        const pend = facturas.filter((f) => f.idCliente === c.id && f.estaPendienteDeCobro() && f.moneda === umbral.moneda);
        return { c, total: Dinero.sumarTodos(pend.map((f) => f.saldoPendiente), umbral.moneda) };
      }).filter((x) => x.total.mayorQue(umbral))
        .map((x) => ({ clave: x.c.id, idCliente: x.c.id, idFactura: null, texto: x.c.nombreComercial + ' acumula ' + x.total.conMoneda() + ' pendientes' }));
    }
  }

  class Incidencia {
    constructor(d) {
      this.id = d.id;
      this.codigo = d.codigo;
      this.tipo = d.tipo;
      this.descripcion = d.descripcion;
      this.estado = EstadoIncidencia.ABIERTA;
      this.prioridad = d.prioridad || Prioridad.MEDIA;
      this.fechaCreacion = d.fechaCreacion;
      this.adjuntos = [...(d.adjuntos || [])];
      this.idCliente = d.idCliente || null;
      this.elemento = d.elemento || null; // { tipo: 'Comunicacion' | 'Factura' | 'MovimientoCobro', id }
      this.idResponsable = d.idResponsable || null;
      this.resolucion = null;
    }
    static validar(d) {
      const e = {};
      if (!TipoIncidencia[d.tipo]) e.tipo = 'Elige el tipo.';
      if (!String(d.descripcion || '').trim()) e.descripcion = 'Describe la incidencia.';
      if (!Prioridad[d.prioridad || 'MEDIA']) e.prioridad = 'Prioridad no válida.';
      return e;
    }
    get abierta() { return this.estado === EstadoIncidencia.ABIERTA || this.estado === EstadoIncidencia.EN_CURSO; }
    asignar(idUsuario) { this.idResponsable = idUsuario; if (this.estado === EstadoIncidencia.ABIERTA) this.estado = EstadoIncidencia.EN_CURSO; }
    cambiarEstado(estado) { if (!EstadoIncidencia[estado]) throw new ErrorNegocio('Estado no válido.'); this.estado = estado; }
    resolver(comentario) {
      if (!this.abierta) throw new ErrorNegocio('La incidencia ya está ' + this.estado.toLowerCase() + '.');
      this.estado = EstadoIncidencia.RESUELTA; this.resolucion = comentario || null;
    }
    adjuntar(nombre) { if (String(nombre || '').trim()) this.adjuntos.push(String(nombre).trim()); }
  }

  /** Comentario interno (BR-20: nunca se envía al cliente). ConcreteSubject de PD-06: una mención avisa (FR-36). */
  class Comentario extends SujetoObservable {
    constructor(d) {
      super();
      this.id = d.id;
      this.idIncidencia = d.idIncidencia;
      this.idAutor = d.idAutor;
      this.texto = String(d.texto || '').trim();
      this.fecha = d.fecha;
      this.idsMencionados = [...(d.idsMencionados || [])];
    }
    /** Busca @nombre.apellido (la parte local del correo corporativo). */
    static extraerMenciones(texto, usuarios) {
      const alias = [...new Set((String(texto).match(/@([a-z0-9._-]+)/gi) || []).map((m) => m.slice(1).toLowerCase().replace(/[.]+$/, '')))];
      return usuarios.filter((u) => alias.includes(u.correoCorporativo.split('@')[0])).map((u) => u.id);
    }
    publicar() {
      if (!this.texto) throw new ErrorNegocio('Escribe el comentario.', 'texto');
      this.idsMencionados.filter((id) => id !== this.idAutor).forEach((idUsuario) =>
        this.notificar(new EventoDominio(TipoEvento.MENCION, 'Comentario', this.id, this, { idUsuario, idIncidencia: this.idIncidencia })));
    }
  }

  class Informe {
    constructor(d) {
      this.id = d.id;
      this.idUsuario = d.idUsuario;
      this.filtros = { ...d.filtros };
      this.formato = d.formato || FormatoInforme.CSV;
      this.estado = EstadoInforme.PENDIENTE;
      this.fechaGeneracion = null;
      this.fechaCaducidad = null;
      this.columnas = [];
      this.filas = [];
      this.resumen = {};
    }
    /** Guarda el resultado; se conserva durante los días configurados (FR-37). */
    generar(columnas, filas, resumen, ahora, diasConservacion) {
      this.estado = EstadoInforme.PROCESANDO;
      this.columnas = columnas; this.filas = filas; this.resumen = resumen;
      this.fechaGeneracion = ahora;
      this.fechaCaducidad = Fecha.sumarDias(ahora.slice(0, 10), diasConservacion);
      this.estado = EstadoInforme.COMPLETADO;
    }
    caducado(hoy) { return !!this.fechaCaducidad && this.fechaCaducidad < hoy; }
    exportar() {
      const celda = (c) => { const s = String(c ?? ''); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      return '﻿' + [this.columnas, ...this.filas].map((r) => r.map(celda).join(';')).join('\n');
    }
  }

  class ObjetivoFacturacion {
    constructor(d) { this.id = d.id; this.periodo = d.periodo; this.valor = Dinero.de(d.valor); }
    /** FR-41: devuelve el valor anterior para la auditoría. */
    modificar(valor) {
      const v = Dinero.de(valor);
      if (!v.esPositivo()) throw new ErrorNegocio('El objetivo debe ser mayor que 0.', 'valor');
      const anterior = this.valor; this.valor = v; return anterior;
    }
  }

  class CentroCoste {
    constructor(d) { this.id = d.id; this.nombre = String(d.nombre || '').trim(); this.tipo = d.tipo || TipoCentroCoste.CENTRO_COSTE; this.activo = d.activo !== false; }
    /** FR-40: cambiar el nombre no altera la información histórica (se referencia por id). */
    renombrar(nombre) { if (!String(nombre || '').trim()) throw new ErrorNegocio('Indica el nombre.', 'nombre'); this.nombre = String(nombre).trim(); }
  }

  /* ------------------------------------------------------------------ PD-06 ConcreteObservers */
  /** Crea la notificación para el responsable del cliente (rebote) o para el usuario mencionado, según sus preferencias. */
  class NotificadorUsuarios extends ObservadorEvento {
    constructor(almacen, reloj) { super(); this.almacen = almacen; this.reloj = reloj; }
    actualizar(e) {
      if (e.tipo === TipoEvento.REBOTE_CORREO) {
        const c = e.origen;
        const cliente = this.almacen.cliente(c.idCliente);
        if (cliente && cliente.idResponsable) this._crear(cliente.idResponsable, CategoriaNotificacion.ENTREGA, 'Correo rebotado: ' + (c.numeroFactura || 'comunicación') + ' a ' + c.correoDestinatario, { tipo: 'Factura', id: c.idFactura }, true);
      } else if (e.tipo === TipoEvento.MENCION) {
        const com = e.origen;
        const autor = this.almacen.usuario(com.idAutor);
        const inc = this.almacen.incidencia(com.idIncidencia);
        this._crear(e.datos.idUsuario, CategoriaNotificacion.MENCIONES, (autor ? autor.nombre : 'Alguien') + ' te ha mencionado en ' + (inc ? inc.codigo : 'una incidencia'), { tipo: 'Incidencia', id: com.idIncidencia }, false);
      }
    }
    _crear(idUsuario, categoria, mensaje, elemento, requiereAccion) {
      const u = this.almacen.usuario(idUsuario);
      if (!u) return;
      const canales = u.canalesPara(categoria);
      this.almacen.agregar('notificaciones', new Notificacion({
        id: this.almacen.nuevoId('n'), idDestinatario: idUsuario, categoria, mensaje, elementoRelacionado: elemento,
        fecha: this.reloj.ahora(), requiereAccion, canales,
      }));
    }
  }

  /** Abre una incidencia de ENTREGA ante un rebote (FR-23). Un segundo rebote no abre otra (CU-19 FA-1). */
  class GestorIncidencias extends ObservadorEvento {
    constructor(almacen, reloj) { super(); this.almacen = almacen; this.reloj = reloj; }
    actualizar(e) {
      if (e.tipo !== TipoEvento.REBOTE_CORREO) return;
      const c = e.origen;
      const abierta = this.almacen.lista('incidencias').find((i) => i.abierta && i.tipo === TipoIncidencia.ENTREGA && i.elemento && i.elemento.idFactura === c.idFactura);
      if (abierta) { abierta.elemento.idComunicacion = c.id; return; }
      const cliente = this.almacen.cliente(c.idCliente);
      this.almacen.agregar('incidencias', new Incidencia({
        id: this.almacen.nuevoId('i'), codigo: this.almacen.nuevoCodigoIncidencia(), tipo: TipoIncidencia.ENTREGA, prioridad: Prioridad.ALTA,
        descripcion: 'Correo rebotado: ' + (c.numeroFactura || '') + ' a ' + c.correoDestinatario + '. Corrige el contacto y reenvía.',
        fechaCreacion: this.reloj.ahora(), idCliente: c.idCliente, idResponsable: cliente ? cliente.idResponsable : null,
        elemento: { tipo: 'Comunicacion', id: c.id, idComunicacion: c.id, idFactura: c.idFactura },
      }));
    }
  }

  registrar(Notificacion, ReglaAlerta, Incidencia, Comentario, Informe, ObjetivoFacturacion, CentroCoste);
  Object.assign(T, {
    TipoAlerta, TipoIncidencia, EstadoIncidencia, Prioridad, FormatoInforme, EstadoInforme, TipoCentroCoste, CategoriaNotificacion,
    Notificacion, ReglaAlerta, Incidencia, Comentario, Informe, ObjetivoFacturacion, CentroCoste, NotificadorUsuarios, GestorIncidencias,
  });
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
