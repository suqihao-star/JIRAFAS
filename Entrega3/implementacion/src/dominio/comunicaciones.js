/*
 * Bloque D · Comunicaciones.
 * Comunicacion (ConcreteSubject de PD-06), PlantillaComunicacion y SuspensionRecordatorios.
 * PD-04 Factory Method: FabricaCanal (Creator), FabricaCanalEmail y FabricaCanalWhatsApp (ConcreteCreator),
 *   CanalEnvio (Product), CanalEmail y CanalWhatsApp (ConcreteProduct).
 * PD-02 Adapter: CanalEnvio (Target), CanalEmail (Adapter), ClienteApiCorreo (Adaptee, proveedor simulado).
 */
(function (T) {
  'use strict';
  const { ErrorNegocio, enumeracion, registrar, SujetoObservable, EventoDominio, TipoEvento } = T;

  const TipoComunicacion = enumeracion('FACTURA', 'RECORDATORIO_PREVIO', 'VENCIMIENTO', 'AVISO_IMPAGO', 'DISPUTA_RESUELTA');
  const CanalComunicacion = enumeracion('EMAIL', 'WHATSAPP_SIMULADO');
  const EstadoComunicacion = enumeracion('EN_COLA', 'ENVIADA', 'ENTREGADA', 'REBOTADA', 'FALLIDA');

  /* ------------------------------------------------------------------ Comunicacion (ConcreteSubject) */
  class Comunicacion extends SujetoObservable {
    constructor(d) {
      super();
      this.id = d.id;
      this.idFactura = d.idFactura;
      this.idCliente = d.idCliente;
      this.numeroFactura = d.numeroFactura;
      this.tipo = d.tipo;
      this.canal = d.canal || CanalComunicacion.EMAIL;
      this.idioma = d.idioma || 'es';
      this.estado = EstadoComunicacion.EN_COLA;
      this.fechaEnvio = null;
      this.numeroIntento = d.numeroIntento || 0;
      this.correoDestinatario = d.correoDestinatario;
      this.asunto = d.asunto || '';
      this.cuerpo = d.cuerpo || '';
      this.versionPlantilla = d.versionPlantilla || null;
      this.idOriginal = d.idOriginal || null; // reenvío de otra comunicación
      this.historial = [];
    }
    /** Asociación «fabrica» (PD-04). No se guarda: se asigna al enviar. */
    asignarFabrica(f) { Object.defineProperty(this, '_fabrica', { value: f, writable: true, configurable: true, enumerable: false }); }
    /** La comunicación pide a su fábrica que la envíe; no conoce el canal concreto. */
    enviar(fecha) {
      if (!this._fabrica) throw new Error('La comunicación no tiene fábrica de canal');
      this.numeroIntento += 1;
      const ok = this._fabrica.enviar(this);
      this.registrarResultado(ok ? EstadoComunicacion.ENVIADA : EstadoComunicacion.EN_COLA, fecha);
      return ok;
    }
    /** FR-46: se registra cada intento. Un rebote avisa a los observadores (PD-06). */
    registrarResultado(resultado, fecha) {
      if (!EstadoComunicacion[resultado]) throw new ErrorNegocio('Resultado de envío no válido: ' + resultado);
      this.estado = resultado;
      if (resultado === EstadoComunicacion.ENVIADA) this.fechaEnvio = fecha;
      this.historial.push({ intento: this.numeroIntento, resultado, fecha, destinatario: this.correoDestinatario });
      if (resultado === EstadoComunicacion.REBOTADA) {
        this.notificar(new EventoDominio(TipoEvento.REBOTE_CORREO, 'Comunicacion', this.id, this, { idFactura: this.idFactura, idCliente: this.idCliente }));
      }
    }
    /** CU-18 FA-1 / CU-19: mismo documento y mismo número; nuevo intento a otro destinatario. */
    reenviar(contacto, id) {
      if (!contacto || !contacto.activo) throw new ErrorNegocio('Elige un contacto activo.');
      return new Comunicacion({
        id, idFactura: this.idFactura, idCliente: this.idCliente, numeroFactura: this.numeroFactura, tipo: this.tipo, canal: this.canal,
        idioma: contacto.idioma || this.idioma, correoDestinatario: contacto.correo, asunto: this.asunto, cuerpo: this.cuerpo,
        versionPlantilla: this.versionPlantilla, numeroIntento: this.numeroIntento, idOriginal: this.idOriginal || this.id,
      });
    }
  }

  /* ------------------------------------------------------------------ Plantillas (CU-22) y suspensión de recordatorios (CU-21) */
  const VARIABLES = ['empresa', 'contacto', 'numero', 'importe', 'vencimiento', 'responsable', 'emisor'];
  class PlantillaComunicacion {
    constructor(d) {
      this.id = d.id;
      this.tipo = d.tipo;
      this.idioma = d.idioma || 'es';
      this.version = d.version || 1;
      this.asunto = d.asunto;
      this.contenido = d.contenido;
      this.fecha = d.fecha;
      this.idAutor = d.idAutor || null;
      this.activa = d.activa !== false;
    }
    static variablesEn(texto) { return [...new Set((String(texto).match(/\{(\w+)\}/g) || []).map((m) => m.slice(1, -1)))]; }
    /** FR-26: avisa si una variable no existe. */
    static variablesDesconocidas(asunto, contenido) { return PlantillaComunicacion.variablesEn(asunto + ' ' + contenido).filter((v) => !VARIABLES.includes(v)); }
    previsualizar(valores) {
      const sust = (t) => String(t).replace(/\{(\w+)\}/g, (m, k) => (k in valores ? valores[k] : m));
      return { asunto: sust(this.asunto), contenido: sust(this.contenido), desconocidas: PlantillaComunicacion.variablesDesconocidas(this.asunto, this.contenido) };
    }
    /** BR-11: cada cambio es una versión nueva; las comunicaciones guardan la versión que usaron. */
    nuevaVersion(id, asunto, contenido, fecha, idAutor) {
      const desconocidas = PlantillaComunicacion.variablesDesconocidas(asunto, contenido);
      if (desconocidas.length) throw new ErrorNegocio('Variables no válidas: {' + desconocidas.join('}, {') + '}. Disponibles: {' + VARIABLES.join('}, {') + '}.', 'contenido');
      if (!String(asunto).trim() || !String(contenido).trim()) throw new ErrorNegocio('El asunto y el contenido son obligatorios.', 'asunto');
      this.activa = false;
      return new PlantillaComunicacion({ id, tipo: this.tipo, idioma: this.idioma, version: this.version + 1, asunto, contenido, fecha, idAutor });
    }
  }
  PlantillaComunicacion.VARIABLES = VARIABLES;

  class SuspensionRecordatorios {
    constructor(d) { this.motivo = d.motivo; this.fechaRevision = d.fechaRevision; this.activa = true; this.idUsuario = d.idUsuario; }
    reanudar() { this.activa = false; }
  }

  /* ------------------------------------------------------------------ PD-02 Adaptee: librería del proveedor de correo (simulada) */
  class ClienteApiCorreo {
    constructor(datos) { this.datos = datos; } // { enviados: [], disponible }
    /** Formato propio del proveedor: { to, subject, html, attachments, custom_args }. */
    enviarMensaje(m) {
      if (this.datos.disponible === false) throw new Error('Proveedor de correo no disponible (503)');
      const messageId = 'msg_' + String(this.datos.enviados.length + 1).padStart(5, '0');
      this.datos.enviados.push({ ...m, message_id: messageId });
      return { message_id: messageId, status: 'queued' };
    }
  }

  /* ------------------------------------------------------------------ Target / Product */
  class CanalEnvio {
    /** @returns {boolean} true si el proveedor acepta el envío. */
    enviar(c) { throw new Error('CanalEnvio.enviar() es abstracta'); }
  }

  /** ConcreteProduct (PD-04) y Adapter (PD-02) del proveedor de correo. */
  class CanalEmail extends CanalEnvio {
    constructor(api, buscarComunicacion) { super(); this.api = api; this.buscarComunicacion = buscarComunicacion; }
    enviar(c) {
      try { this.api.enviarMensaje(this.convertir(c)); return true; }
      catch (e) { return false; } // CU-18 FE-2: queda en cola para reintentar
    }
    /** Comunicacion → mensaje del proveedor. El id de la comunicación viaja en custom_args. */
    convertir(c) {
      return {
        to: [{ email: c.correoDestinatario }], subject: c.asunto, html: '<p>' + String(c.cuerpo).replace(/\n/g, '<br>') + '</p>',
        attachments: c.numeroFactura ? [{ filename: c.numeroFactura + '.pdf', type: 'application/pdf' }] : [],
        custom_args: { idComunicacion: c.id }, headers: { 'Content-Language': c.idioma },
      };
    }
    /** CU-19 paso 1: traduce el aviso del proveedor («delivered», «bounced»…) al estado de la comunicación. */
    procesarAviso(idComunicacion, estadoProveedor, fecha) {
      const c = this.buscarComunicacion(idComunicacion);
      const estado = CanalEmail.ESTADOS[estadoProveedor];
      if (!c || !estado) throw new ErrorNegocio('Aviso de correo no reconocido: ' + idComunicacion + ' «' + estadoProveedor + '»');
      c.registrarResultado(estado, fecha);
      return c;
    }
  }
  CanalEmail.ESTADOS = Object.freeze({ delivered: EstadoComunicacion.ENTREGADA, bounced: EstadoComunicacion.REBOTADA, dropped: EstadoComunicacion.FALLIDA });

  /** ConcreteProduct: WhatsApp simulado (FR-46); solo registra el envío. */
  class CanalWhatsApp extends CanalEnvio {
    constructor(registro) { super(); this.registro = registro; } // array de envíos simulados
    enviar(c) { this.registro.push({ para: c.correoDestinatario, numero: c.numeroFactura, idComunicacion: c.id }); return true; }
  }

  /* ------------------------------------------------------------------ Creator y ConcreteCreators */
  class FabricaCanal {
    /** Método fábrica. */
    crearCanal() { throw new Error('FabricaCanal.crearCanal() es abstracta'); }
    /** Usa el producto a través de la interfaz CanalEnvio, sin conocer la clase concreta. */
    enviar(c) { return this.crearCanal().enviar(c); }
  }
  class FabricaCanalEmail extends FabricaCanal {
    constructor(api, buscarComunicacion) { super(); this.api = api; this.buscarComunicacion = buscarComunicacion; }
    crearCanal() { return new CanalEmail(this.api, this.buscarComunicacion); }
  }
  class FabricaCanalWhatsApp extends FabricaCanal {
    constructor(registro) { super(); this.registro = registro; }
    crearCanal() { return new CanalWhatsApp(this.registro); }
  }

  registrar(Comunicacion, PlantillaComunicacion, SuspensionRecordatorios);
  Object.assign(T, {
    TipoComunicacion, CanalComunicacion, EstadoComunicacion, Comunicacion, PlantillaComunicacion, SuspensionRecordatorios,
    ClienteApiCorreo, CanalEnvio, CanalEmail, CanalWhatsApp, FabricaCanal, FabricaCanalEmail, FabricaCanalWhatsApp,
  });
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
