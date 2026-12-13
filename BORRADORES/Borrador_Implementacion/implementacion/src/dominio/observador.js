/*
 * PD-06 Observer (elementos transversales del bloque F): SujetoObservable (Subject),
 * ObservadorEvento (Observer), EventoDominio y TipoEvento.
 * Los sujetos concretos son Comunicacion y Comentario; los observadores concretos,
 * NotificadorUsuarios y GestorIncidencias (seguimiento.js).
 */
(function (T) {
  'use strict';
  const { enumeracion } = T;

  const TipoEvento = enumeracion('REBOTE_CORREO', 'MENCION');

  class EventoDominio {
    constructor(tipo, entidad, idEntidad, origen, datos = {}) {
      this.tipo = tipo;
      this.entidad = entidad;
      this.idEntidad = idEntidad;
      this.origen = origen; // objeto que lo genera (Comunicacion o Comentario)
      this.datos = datos;
    }
  }

  /** Observer: interfaz. */
  class ObservadorEvento {
    actualizar(e) { throw new Error('ObservadorEvento.actualizar() es abstracta'); }
  }

  /** Subject. La lista de observadores no se guarda (empieza por «_»): se suscriben al crear o usar el sujeto. */
  class SujetoObservable {
    get _observadores() {
      if (!Object.prototype.hasOwnProperty.call(this, '__obs')) Object.defineProperty(this, '__obs', { value: [], enumerable: false });
      return this.__obs;
    }
    suscribir(o) { if (!this._observadores.includes(o)) this._observadores.push(o); return this; }
    retirar(o) { const i = this._observadores.indexOf(o); if (i >= 0) this._observadores.splice(i, 1); }
    notificar(e) { [...this._observadores].forEach((o) => o.actualizar(e)); }
  }

  Object.assign(T, { TipoEvento, EventoDominio, ObservadorEvento, SujetoObservable });
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
