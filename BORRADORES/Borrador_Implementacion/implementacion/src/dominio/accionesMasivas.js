/*
 * PD-07 Command (bloque F, CU-32):
 *   Command          AccionMasiva (abstracta): mostrarAlcance(), confirmar(), revertir()
 *   ConcreteCommand  ReasignarClientes, EtiquetarClientes
 *   Invoker          EjecutorAccionesMasivas (controles comunes, historial y deshacer)
 *   Receiver         Cliente (cambiarResponsable, etiquetar, quitarEtiqueta)
 *   Client           Administrador (a través de FachadaAdministracion)
 */
(function (T) {
  'use strict';
  const { ErrorNegocio, ErrorPermiso, enumeracion, registrar, EventoAuditoria } = T;

  const EstadoAccionMasiva = enumeracion('PENDIENTE', 'EJECUTADA', 'CANCELADA', 'REVERTIDA');

  class AccionMasiva {
    constructor(d) {
      if (new.target === AccionMasiva) throw new Error('AccionMasiva es abstracta');
      this.id = d.id;
      this.idsElementos = [...new Set(d.idsElementos || [])];
      this.altoImpacto = !!d.altoImpacto;
      this.estado = EstadoAccionMasiva.PENDIENTE;
      this.idSolicitante = d.idSolicitante;
      this.idAprobador = null;
      this.fecha = d.fecha;
      this.aplicados = [];          // ids ya modificados (para deshacer a mitad)
      this.valoresAnteriores = {};  // id -> valor anterior
      this.error = null;
    }
    get tipo() { return ''; }
    get numeroElementos() { return this.idsElementos.length; }
    /** FR-31: número exacto de elementos afectados antes de ejecutar. */
    mostrarAlcance() { return this.numeroElementos; }
    descripcion() { return ''; }
    confirmar(receptores) { throw new Error('AccionMasiva.confirmar() es abstracta'); }
    revertir(receptores) { throw new Error('AccionMasiva.revertir() es abstracta'); }
    _receptor(receptores, id) { const c = receptores.find((x) => x.id === id); if (!c) throw new ErrorNegocio('No se encuentra el cliente ' + id); return c; }
  }

  class ReasignarClientes extends AccionMasiva {
    constructor(d) { super(d); this.idNuevoResponsable = d.idNuevoResponsable; this.nombreNuevoResponsable = d.nombreNuevoResponsable || ''; }
    get tipo() { return 'REASIGNAR_CLIENTES'; }
    descripcion() { return 'Reasignar ' + this.numeroElementos + ' clientes a ' + this.nombreNuevoResponsable; }
    confirmar(receptores) {
      for (const id of this.idsElementos) {
        const c = this._receptor(receptores, id);
        this.valoresAnteriores[id] = c.idResponsable;
        c.cambiarResponsable(this.idNuevoResponsable);
        this.aplicados.push(id);
      }
    }
    revertir(receptores) {
      for (const id of [...this.aplicados].reverse()) this._receptor(receptores, id).cambiarResponsable(this.valoresAnteriores[id]);
      this.aplicados = [];
    }
  }

  class EtiquetarClientes extends AccionMasiva {
    constructor(d) { super(d); this.etiqueta = String(d.etiqueta || '').trim(); }
    get tipo() { return 'ETIQUETAR_CLIENTES'; }
    descripcion() { return 'Etiquetar ' + this.numeroElementos + ' clientes con «' + this.etiqueta + '»'; }
    confirmar(receptores) {
      for (const id of this.idsElementos) {
        const c = this._receptor(receptores, id);
        this.valoresAnteriores[id] = c.tieneEtiqueta(this.etiqueta); // ya la tenía
        c.etiquetar(this.etiqueta);
        this.aplicados.push(id);
      }
    }
    revertir(receptores) {
      for (const id of [...this.aplicados].reverse()) if (!this.valoresAnteriores[id]) this._receptor(receptores, id).quitarEtiqueta(this.etiqueta);
      this.aplicados = [];
    }
  }

  /** Invoker: aplica los controles de FR-31 y CU-32 sin saber qué hace cada acción. */
  class EjecutorAccionesMasivas {
    constructor(almacen, reloj) { this.almacen = almacen; this.reloj = reloj; }
    get historial() { return this.almacen.lista('accionesMasivas'); }
    /**
     * Ejecuta todo o nada (CU-32 FE-3).
     * @param aprobador otra persona, obligatoria si la acción es de alto impacto (CU-32 FA-2)
     */
    ejecutar(accion, receptores, usuario, aprobador = null) {
      if (accion.mostrarAlcance() === 0) throw new ErrorNegocio('Selecciona al menos un elemento (CU-32 FE-1).');
      if (accion.estado !== EstadoAccionMasiva.PENDIENTE) throw new ErrorNegocio('La acción ya se ha procesado.');
      if (accion.altoImpacto && (!aprobador || aprobador.id === usuario.id)) throw new ErrorPermiso('acción de alto impacto: necesita la aprobación de otra persona (CU-32 FA-2)');
      try {
        accion.confirmar(receptores);
      } catch (e) {
        accion.revertir(receptores);
        accion.estado = EstadoAccionMasiva.CANCELADA;
        accion.error = e.message;
        this._registrar(accion);
        this._auditar('Acción masiva fallida y revertida', accion, usuario, { error: e.message });
        throw new ErrorNegocio('La acción ha fallado y se ha revertido por completo; ningún cliente ha cambiado. Motivo: ' + e.message);
      }
      accion.estado = EstadoAccionMasiva.EJECUTADA;
      accion.idAprobador = aprobador ? aprobador.id : null;
      this._registrar(accion);
      this._auditar(accion.descripcion(), accion, usuario, { elementos: accion.numeroElementos, anteriores: accion.valoresAnteriores });
      return accion;
    }
    /** Deshace una acción ya ejecutada usando los valores anteriores guardados. */
    deshacer(accion, receptores, usuario) {
      if (accion.estado !== EstadoAccionMasiva.EJECUTADA) throw new ErrorNegocio('Solo se puede deshacer una acción ejecutada.');
      accion.revertir(receptores);
      accion.estado = EstadoAccionMasiva.REVERTIDA;
      this._auditar('Deshacer: ' + accion.descripcion(), accion, usuario, { elementos: accion.numeroElementos });
      return accion;
    }
    _registrar(a) { if (!this.historial.includes(a)) this.almacen.agregar('accionesMasivas', a); }
    _auditar(texto, a, usuario, nuevos) {
      this.almacen.agregar('auditoria', new EventoAuditoria({
        id: this.almacen.nuevoId('a'), fechaHora: this.reloj.ahora(), accion: texto, entidad: 'AccionMasiva', idEntidad: a.id,
        valoresNuevos: nuevos, idAutor: usuario.id,
      }));
    }
  }

  registrar(ReasignarClientes, EtiquetarClientes);
  Object.assign(T, { EstadoAccionMasiva, AccionMasiva, ReasignarClientes, EtiquetarClientes, EjecutorAccionesMasivas });
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
