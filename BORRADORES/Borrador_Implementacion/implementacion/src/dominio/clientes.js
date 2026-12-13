/*
 * Bloque A · Clientes y contactos.
 * Cliente (Receiver de PD-07), Contacto, Tarea, ExcepcionComercial, ImportacionCSV y FilaImportacion.
 */
(function (T) {
  'use strict';
  const { Fecha, ErrorNegocio, enumeracion, registrar } = T;

  const EstadoCliente = enumeracion('ACTIVO', 'PENDIENTE_ACTIVACION', 'BAJA');
  const TipoContacto = enumeracion('CONTRATACION', 'FACTURACION', 'IMPAGOS');
  const EstadoTarea = enumeracion('PENDIENTE', 'COMPLETADA');
  const TipoExcepcion = enumeracion('INICIO_FUTURO', 'PRIMER_MES_GRATIS', 'SIN_PRORRATEO');
  const EstadoImportacion = enumeracion('PREVISUALIZADA', 'CONFIRMADA', 'CANCELADA');
  const EstadoFila = enumeracion('VALIDA', 'ERROR', 'DUPLICADO', 'DATOS_INCOMPLETOS', 'EXCLUIDA');

  const esCorreo = (s) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(s || '').trim());
  // NIF/CIF/NIE español. Para otros países el modelo es universal (FR-03) y solo se exige que no esté vacío.
  const esNifEspanol = (s) => /^([A-HJ-NP-SUVW]\d{7}[0-9A-J]|\d{8}[A-Z]|[XYZ]\d{7}[A-Z])$/i.test(String(s || '').trim());

  class Contacto {
    constructor(d) {
      this.id = d.id;
      this.nombre = d.nombre;
      this.correo = String(d.correo || '').trim().toLowerCase();
      this.idioma = d.idioma || 'es';
      this.consentimientoWhatsApp = !!d.consentimientoWhatsApp;
      this.activo = d.activo !== false;
      this.tipos = d.tipos && d.tipos.length ? [...d.tipos] : [TipoContacto.FACTURACION]; // ClienteContacto.tipo
    }
    static validar(d) {
      const e = {};
      if (!String(d.nombre || '').trim()) e.nombre = 'Indica el nombre del contacto.';
      if (!esCorreo(d.correo)) e.correo = 'Correo no válido.';
      return e;
    }
    /** BR-19: se conserva el histórico; solo deja de usarse. */
    desactivar() { this.activo = false; }
    anonimizar() { this.nombre = 'Contacto anonimizado'; this.correo = 'anonimizado-' + this.id + '@invalid'; this.activo = false; }
  }

  class Tarea {
    constructor(d) {
      this.id = d.id;
      this.descripcion = d.descripcion;
      this.fechaPrevista = d.fechaPrevista;
      this.estado = EstadoTarea.PENDIENTE;
      this.fechaCompletada = null;
      this.idCompletadaPor = null;
    }
    completar(idUsuario, ahora) {
      if (this.estado === EstadoTarea.COMPLETADA) throw new ErrorNegocio('La tarea ya está completada.');
      this.estado = EstadoTarea.COMPLETADA;
      this.fechaCompletada = ahora;
      this.idCompletadaPor = idUsuario;
    }
  }

  /** BR-18, FR-47: excepción explícita. Las de efecto económico no se aplican hasta que se aprueban (CU-01 FA-4). */
  class ExcepcionComercial {
    constructor(d) {
      this.id = d.id;
      this.tipo = d.tipo;
      this.fechaInicioFutura = d.fechaInicioFutura || null;
      this.aprobada = d.tipo === TipoExcepcion.INICIO_FUTURO; // el inicio futuro no cambia importes
      this.motivoRechazo = null;
      this.idSolicitante = d.idSolicitante || null;
      this.idAprobador = null;
      this.fechaSolicitud = d.fechaSolicitud || null;
    }
    get efectoEconomico() { return this.tipo !== TipoExcepcion.INICIO_FUTURO; }
    get pendiente() { return !this.aprobada && !this.motivoRechazo; }
    aprobar(aprobador) {
      if (aprobador.id === this.idSolicitante) throw new ErrorNegocio('Quien aprueba no puede ser quien hizo la solicitud (BR-12).');
      this.aprobada = true;
      this.idAprobador = aprobador.id;
    }
    rechazar(motivo, aprobador) {
      if (!String(motivo || '').trim()) throw new ErrorNegocio('Indica el motivo del rechazo.', 'motivo');
      this.motivoRechazo = motivo;
      this.idAprobador = aprobador.id;
    }
  }

  class Cliente {
    constructor(d) {
      this.id = d.id;
      this.nombreComercial = String(d.nombreComercial || '').trim();
      this.razonSocial = String(d.razonSocial || '').trim();
      this.identificadorFiscal = String(d.identificadorFiscal || '').trim().toUpperCase();
      this.domicilioFiscal = String(d.domicilioFiscal || '').trim();
      this.pais = d.pais || 'España';
      this.moneda = d.moneda || 'EUR';
      this.sector = d.sector || '';
      this.ubicacion = d.ubicacion || '';
      this.idioma = d.idioma || 'es';
      this.estado = d.estado || EstadoCliente.ACTIVO;
      this.fechaInicio = d.fechaInicio || null;
      this.condicionesPago = d.condicionesPago || '';
      this.documentoFirmado = d.documentoFirmado || '';
      this.vencimientoPactadoDias = d.vencimientoPactadoDias ? Number(d.vencimientoPactadoDias) : null;
      this.etiquetas = [...(d.etiquetas || [])];
      this.idResponsable = d.idResponsable; // asociación «responsableInterno»
      this.idCentroCoste = d.idCentroCoste || null;
      this.contactos = (d.contactos || []).map((c) => (c instanceof Contacto ? c : new Contacto(c)));
      this.tareas = [];
      this.excepciones = [];
      this.lineaTemporal = []; // FR-43
      this.fechaBaja = null;
    }
    /** Campos obligatorios y formato (CU-01 paso 4). Devuelve los errores por campo. */
    static validar(d) {
      const e = {};
      if (!String(d.nombreComercial || '').trim()) e.nombreComercial = 'Indica el nombre comercial.';
      if (!String(d.razonSocial || '').trim()) e.razonSocial = 'Indica la razón social.';
      const nif = String(d.identificadorFiscal || '').trim();
      if (nif && (d.pais || 'España') === 'España' && !esNifEspanol(nif)) e.identificadorFiscal = 'NIF/CIF no válido (por ejemplo, B12345678).';
      if (!/^[A-Z]{3}$/.test(String(d.moneda || 'EUR'))) e.moneda = 'Código de moneda de 3 letras (EUR, USD…).';
      if (d.vencimientoPactadoDias && !(Number(d.vencimientoPactadoDias) >= 1 && Number(d.vencimientoPactadoDias) <= 180)) e.vencimientoPactadoDias = 'Entre 1 y 180 días.';
      return e;
    }
    /** Le faltan datos imprescindibles para emitir facturas (FR-20). */
    get datosFiscalesIncompletos() { return !this.identificadorFiscal || !this.domicilioFiscal || !this.razonSocial || !this.pais; }
    editar(d) {
      ['nombreComercial', 'razonSocial', 'identificadorFiscal', 'domicilioFiscal', 'pais', 'moneda', 'sector', 'ubicacion', 'idioma', 'condicionesPago', 'documentoFirmado']
        .forEach((k) => { if (d[k] !== undefined) this[k] = k === 'identificadorFiscal' ? String(d[k]).trim().toUpperCase() : String(d[k]).trim(); });
      if (d.vencimientoPactadoDias !== undefined) this.vencimientoPactadoDias = d.vencimientoPactadoDias ? Number(d.vencimientoPactadoDias) : null;
    }
    /** FR-27: avisa de duplicados por identificador fiscal, sin fusionar. */
    comprobarDuplicado(otros) {
      if (!this.identificadorFiscal) return null;
      return otros.find((o) => o.id !== this.id && o.identificadorFiscal === this.identificadorFiscal) || null;
    }
    darDeBaja(fecha) { this.estado = EstadoCliente.BAJA; this.fechaBaja = fecha; }
    activar() { this.estado = EstadoCliente.ACTIVO; }
    /** Receiver de PD-07. Las tareas se quedan en el cliente y las hereda el nuevo responsable (FR-32). */
    cambiarResponsable(idUsuario) {
      if (!idUsuario) throw new ErrorNegocio('Falta el nuevo responsable.');
      this.idResponsable = idUsuario;
    }
    etiquetar(e) {
      e = String(e || '').trim();
      if (!e) throw new ErrorNegocio('La etiqueta no puede estar vacía.');
      if (!this.etiquetas.includes(e)) this.etiquetas.push(e);
    }
    quitarEtiqueta(e) { this.etiquetas = this.etiquetas.filter((x) => x !== e); }
    tieneEtiqueta(e) { return this.etiquetas.includes(e); }
    /** Contacto activo de facturación (o el primero activo). */
    contactoFacturacion() {
      return this.contactos.find((c) => c.activo && c.tipos.includes(TipoContacto.FACTURACION)) || this.contactos.find((c) => c.activo) || null;
    }
    contacto(id) { return this.contactos.find((c) => c.id === id) || null; }
    agregarContacto(c) { this.contactos.push(c); }
    agregarTarea(t) { this.tareas.push(t); }
    tarea(id) { return this.tareas.find((t) => t.id === id) || null; }
    agregarExcepcion(x) { this.excepciones.push(x); }
    excepcionAprobada(tipo) { return this.excepciones.find((x) => x.tipo === tipo && x.aprobada) || null; }
    registrarEvento(fecha, texto) { this.lineaTemporal.unshift({ fecha, texto }); }
  }

  /* ------------------------------------------------------------------ CU-03 Importar CSV */
  const COLUMNAS = ['nombreComercial', 'razonSocial', 'identificadorFiscal', 'domicilioFiscal', 'pais', 'moneda', 'nombreContacto', 'correoContacto'];

  class FilaImportacion {
    constructor(numeroFila, datos) {
      this.numeroFila = numeroFila;
      this.datos = datos;
      this.estado = EstadoFila.VALIDA;
      this.motivoError = '';
      this.marcadaComoActualizacion = false;
      this.idClienteExistente = null;
    }
    validar(existentes, otrasFilas) {
      if (this.estado === EstadoFila.EXCLUIDA) return;
      this.estado = EstadoFila.VALIDA; this.motivoError = ''; this.idClienteExistente = null;
      const d = this.datos;
      const err = Cliente.validar(d);
      if (d.correoContacto && !esCorreo(d.correoContacto)) err.correoContacto = 'Correo del contacto no válido.';
      if (Object.keys(err).length) { this.estado = EstadoFila.ERROR; this.motivoError = Object.values(err).join(' '); return; }
      const nif = String(d.identificadorFiscal || '').trim().toUpperCase();
      const dup = nif && existentes.find((c) => c.identificadorFiscal === nif);
      if (dup) { this.idClienteExistente = dup.id; if (!this.marcadaComoActualizacion) { this.estado = EstadoFila.DUPLICADO; this.motivoError = 'Ya existe ' + dup.nombreComercial + ' con el NIF ' + nif + '.'; return; } }
      if (nif && otrasFilas.some((f) => f !== this && f.estado !== EstadoFila.EXCLUIDA && String(f.datos.identificadorFiscal || '').trim().toUpperCase() === nif && f.numeroFila < this.numeroFila)) {
        this.estado = EstadoFila.DUPLICADO; this.motivoError = 'NIF repetido en el archivo.'; return;
      }
      if (!nif || !String(d.domicilioFiscal || '').trim()) { this.estado = EstadoFila.DATOS_INCOMPLETOS; this.motivoError = 'Se creará con datos fiscales incompletos.'; }
    }
  }

  class ImportacionCSV {
    constructor(d) {
      this.id = d.id;
      this.nombreArchivo = d.nombreArchivo;
      this.fecha = d.fecha;
      this.idUsuario = d.idUsuario;
      this.incluyeFacturasHistoricas = false;
      this.estado = EstadoImportacion.PREVISUALIZADA;
      this.creados = 0; this.actualizados = 0; this.rechazados = 0;
      this.filas = [];
    }
    /** Lee el CSV (separador «;» o «,», comillas) y crea las filas. */
    previsualizar(texto, existentes) {
      const filas = ImportacionCSV.leerCsv(texto);
      if (filas.length < 2) throw new ErrorNegocio('El archivo no tiene filas de datos.');
      const cab = filas[0].map((h) => h.trim());
      const faltan = COLUMNAS.slice(0, 2).filter((c) => !cab.includes(c));
      if (faltan.length) throw new ErrorNegocio('Faltan columnas obligatorias: ' + faltan.join(', ') + '. Columnas admitidas: ' + COLUMNAS.join(', ') + '.');
      this.filas = filas.slice(1).map((r, i) => new FilaImportacion(i + 2, Object.fromEntries(cab.map((h, k) => [h, (r[k] || '').trim()]))));
      this.validar(existentes);
      return this.filas;
    }
    validar(existentes) { this.filas.forEach((f) => f.validar(existentes, this.filas)); return this.filas.every((f) => f.estado !== EstadoFila.ERROR); }
    fila(n) { const f = this.filas.find((x) => x.numeroFila === Number(n)); if (!f) throw new ErrorNegocio('Fila no encontrada.'); return f; }
    corregir(n, datos, existentes) { const f = this.fila(n); Object.assign(f.datos, datos); if (f.estado === EstadoFila.EXCLUIDA) f.estado = EstadoFila.VALIDA; this.validar(existentes); }
    excluir(n) { this.fila(n).estado = EstadoFila.EXCLUIDA; }
    marcarComoActualizacion(n, existentes) { const f = this.fila(n); f.marcadaComoActualizacion = true; this.validar(existentes); }
    /** Filas que se pueden aplicar; el resto se cuentan como rechazadas. */
    confirmar() {
      if (this.estado !== EstadoImportacion.PREVISUALIZADA) throw new ErrorNegocio('La importación ya está cerrada.');
      if (this.filas.some((f) => f.estado === EstadoFila.ERROR)) throw new ErrorNegocio('Corrige o excluye las filas con error antes de confirmar.');
      this.estado = EstadoImportacion.CONFIRMADA;
      return this.filas.filter((f) => [EstadoFila.VALIDA, EstadoFila.DATOS_INCOMPLETOS].includes(f.estado) || (f.estado === EstadoFila.DUPLICADO && f.marcadaComoActualizacion));
    }
    cancelar() { this.estado = EstadoImportacion.CANCELADA; }

    static leerCsv(texto) {
      texto = String(texto || '').replace(/^﻿/, '');
      const primera = texto.split('\n')[0];
      const sep = (primera.match(/;/g) || []).length >= (primera.match(/,/g) || []).length ? ';' : ',';
      const filas = [];
      let fila = [], celda = '', q = false;
      for (let i = 0; i < texto.length; i++) {
        const c = texto[i];
        if (q) {
          if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++; } else if (c === '"') q = false; else celda += c;
        } else if (c === '"') q = true;
        else if (c === sep) { fila.push(celda); celda = ''; }
        else if (c === '\n' || c === '\r') {
          if (c === '\r' && texto[i + 1] === '\n') i++;
          fila.push(celda); celda = '';
          if (fila.some((x) => x.trim())) filas.push(fila);
          fila = [];
        } else celda += c;
      }
      if (q) throw new ErrorNegocio('Hay comillas sin cerrar a partir de la fila ' + (filas.length + 1) + '.');
      fila.push(celda);
      if (fila.some((x) => x.trim())) filas.push(fila);
      return filas;
    }
  }
  ImportacionCSV.COLUMNAS = COLUMNAS;

  registrar(Cliente, Contacto, Tarea, ExcepcionComercial, ImportacionCSV, FilaImportacion);
  Object.assign(T, {
    EstadoCliente, TipoContacto, EstadoTarea, TipoExcepcion, EstadoImportacion, EstadoFila,
    Cliente, Contacto, Tarea, ExcepcionComercial, ImportacionCSV, FilaImportacion, esCorreo,
  });
  void Fecha;
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
