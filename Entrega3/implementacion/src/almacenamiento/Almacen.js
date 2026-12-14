/*
 * Almacenamiento. Sustituye a la base de datos del modelo de la Entrega 2.
 *   Almacen       repositorio en memoria (lo usan las pruebas) con las restricciones de unicidad que importan:
 *                 una factura por (suscripción, periodo) y un movimiento por (fuente, idExterno).
 *   AlmacenLocal  igual, pero guarda el estado en el navegador. ES LA ÚNICA CLASE QUE USA localStorage.
 * Los objetos del dominio se guardan con el nombre de su clase y se reconstruyen al cargar;
 * los importes se guardan en céntimos enteros.
 */
(function (T) {
  'use strict';
  const { Dinero, ErrorNegocio, clases } = T;

  const COLECCIONES = [
    'usuarios', 'clientes', 'suscripciones', 'solicitudesDescuento', 'revisionesTarifa', 'facturas', 'aprobaciones', 'operaciones',
    'filtros', 'movimientos', 'conciliaciones', 'comunicaciones', 'plantillas', 'notificaciones', 'reglasAlerta', 'incidencias',
    'comentarios', 'informes', 'objetivos', 'centrosCoste', 'ejecuciones', 'accionesMasivas', 'auditoria', 'series', 'impuestos',
    'rangosTarifa', 'importaciones', 'erroresIntegracion', 'tokens',
  ];
  const VERSION = 3;

  /* ------------------------------------------------------------------ serialización */
  function aPlano(v) {
    if (v === null || v === undefined || typeof v !== 'object') return v;
    if (v instanceof Dinero) return { $d: v.centimos, m: v.moneda };
    if (Array.isArray(v)) return v.map(aPlano);
    const nombre = v.constructor && v.constructor.name;
    const o = {};
    if (nombre && nombre !== 'Object' && clases[nombre] === v.constructor) o.$c = nombre;
    for (const k of Object.keys(v)) if (!k.startsWith('_')) o[k] = aPlano(v[k]);
    return o;
  }
  function desdePlano(v) {
    if (v === null || v === undefined || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(desdePlano);
    if ('$d' in v) return Dinero.deCentimos(v.$d, v.m);
    const o = v.$c && clases[v.$c] ? Object.create(clases[v.$c].prototype) : {};
    for (const k of Object.keys(v)) if (k !== '$c') o[k] = desdePlano(v[k]);
    return o;
  }

  class Almacen {
    constructor() { this.datos = Almacen.vacio(); }
    static vacio() {
      const d = { version: VERSION, contador: 0, estado: { hoy: null, sesion: null, pendienteDobleFactor: null, ultimaCopia: null, ultimaConsultaPagos: null }, configuracion: {}, favoritos: {}, externos: {} };
      COLECCIONES.forEach((c) => { d[c] = []; });
      d.externos = { stripe: { cargos: [], disponible: true }, revolut: { transacciones: [], disponible: true }, correo: { enviados: [], disponible: true }, whatsapp: [] };
      return d;
    }
    /* --------- acceso genérico */
    lista(nombre) { if (!COLECCIONES.includes(nombre)) throw new Error('Colección desconocida: ' + nombre); return this.datos[nombre]; }
    buscar(nombre, id) { return this.lista(nombre).find((x) => x.id === id) || null; }
    agregar(nombre, obj) {
      if (nombre === 'facturas') this._comprobarFacturaUnica(obj);
      if (nombre === 'movimientos' && obj.esDuplicado(this.datos.movimientos)) throw new ErrorNegocio('uq_movimiento: ya existe ese movimiento (' + obj.fuente + ' ' + obj.idExterno + ')');
      this.lista(nombre).push(obj);
      return obj;
    }
    quitar(nombre, obj) { const l = this.lista(nombre); const i = l.indexOf(obj); if (i >= 0) l.splice(i, 1); }
    reemplazar(nombre, anterior, nuevo) { const l = this.lista(nombre); const i = l.indexOf(anterior); if (i >= 0) l[i] = nuevo; }
    nuevoId(prefijo) { this.datos.contador += 1; return prefijo + '-' + this.datos.contador; }
    nuevoCodigoIncidencia() {
      const max = this.datos.incidencias.reduce((m, i) => Math.max(m, Number(String(i.codigo).replace(/\D/g, '')) || 0), 0);
      return 'INC-' + String(max + 1).padStart(4, '0');
    }
    _comprobarFacturaUnica(f) {
      if (!f.idSuscripcion || !f.periodoFacturado) return;
      if (this.datos.facturas.some((x) => x !== f && x.idSuscripcion === f.idSuscripcion && x.periodoFacturado === f.periodoFacturado))
        throw new ErrorNegocio('uq_factura_periodo: ya existe la factura de esa suscripción y periodo');
    }
    /* --------- atajos con nombre */
    usuario(id) { return this.buscar('usuarios', id); }
    usuarioPorCorreo(correo) { return this.datos.usuarios.find((u) => u.correoCorporativo === String(correo || '').trim().toLowerCase()) || null; }
    cliente(id) { return this.buscar('clientes', id); }
    suscripcion(id) { return this.buscar('suscripciones', id); }
    suscripcionesDe(idCliente) { return this.datos.suscripciones.filter((s) => s.idCliente === idCliente); }
    factura(id) { return this.buscar('facturas', id); }
    facturaPorNumero(n) { return this.datos.facturas.find((f) => f.numero && f.numero === n) || null; }
    facturaDelPeriodo(idSuscripcion, periodo) { return this.datos.facturas.find((f) => f.idSuscripcion === idSuscripcion && f.periodoFacturado === periodo) || null; }
    movimiento(id) { return this.buscar('movimientos', id); }
    comunicacion(id) { return this.buscar('comunicaciones', id); }
    incidencia(id) { return this.buscar('incidencias', id); }
    serie(id) { return this.buscar('series', id); }
    get estado() { return this.datos.estado; }
    get externos() { return this.datos.externos; }
    get configuracion() { return this.datos.configuracion; }
    set configuracion(fila) { this.datos.configuracion = fila; }
    favoritosDe(idUsuario) { return (this.datos.favoritos[idUsuario] = this.datos.favoritos[idUsuario] || []); }

    /* --------- persistencia */
    serializar() { return JSON.stringify(aPlano(this.datos)); }
    restaurar(texto) {
      const d = desdePlano(JSON.parse(texto));
      if (!d || d.version !== VERSION) return false;
      this.datos = d;
      return true;
    }
    /** En memoria no hay nada que guardar. */
    guardar() { return true; }
    cargar() { return false; }
    borrar() { this.datos = Almacen.vacio(); }
  }
  Almacen.COLECCIONES = COLECCIONES;

  /** Persistencia en el navegador. Única clase con acceso a localStorage. */
  class AlmacenLocal extends Almacen {
    constructor(clave = 'turbine-implementacion-v3', storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
      super();
      this.clave = clave;
      this.storage = storage;
      this.disponible = !!storage;
      try { storage.setItem(clave + '-prueba', '1'); storage.removeItem(clave + '-prueba'); } catch (e) { this.disponible = false; }
    }
    cargar() {
      if (!this.disponible) return false;
      try { const t = this.storage.getItem(this.clave); return t ? this.restaurar(t) : false; } catch (e) { return false; }
    }
    guardar() {
      if (!this.disponible) return false;
      try { this.storage.setItem(this.clave, this.serializar()); return true; } catch (e) { this.disponible = false; return false; }
    }
    borrar() { super.borrar(); if (this.disponible) this.storage.removeItem(this.clave); }
  }

  Object.assign(T, { Almacen, AlmacenLocal });
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
