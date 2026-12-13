/*
 * Bloque F · Administración, seguridad y sistema.
 * Usuario y sus perfiles, EventoAuditoria, EjecucionTarea, SerieFacturacion, Impuesto,
 * RangoTarifa y ConfiguracionSistema (PD-05 Singleton).
 */
(function (T) {
  'use strict';
  const { Dinero, Fecha, ErrorNegocio, enumeracion, registrar } = T;

  const EstadoUsuario = enumeracion('INVITADO', 'ACTIVO', 'BLOQUEADO', 'DESACTIVADO');
  const EstadoEjecucion = enumeracion('EN_CURSO', 'COMPLETADA', 'COMPLETADA_CON_ERRORES', 'INTERRUMPIDA');
  const TipoEjecucion = enumeracion('GENERACION_RECURRENTE', 'RECORDATORIOS', 'CONSULTA_PAGOS', 'RESUMEN_DIARIO', 'COPIA_SEGURIDAD');

  // Resumen no criptográfico de la contraseña: basta para la demostración (no se piden más medidas de seguridad).
  function resumir(texto) {
    let h = 0x811c9dc5;
    for (const ch of String(texto)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
    return 'fnv1a:' + h.toString(16);
  }
  const MAX_INTENTOS = 5;
  const MINUTOS_BLOQUEO = 15;

  /* ------------------------------------------------------------------ Usuario y perfiles (generalización del diagrama) */
  class Usuario {
    constructor(d) {
      if (new.target === Usuario) throw new Error('Usuario es abstracta: usa UsuarioOperativo, Administrador o Superadministrador');
      this.id = d.id;
      this.nombre = d.nombre;
      this.correoCorporativo = String(d.correoCorporativo).toLowerCase();
      this.hashContrasena = d.contrasena ? resumir(d.contrasena) : '';
      this.estado = d.estado || EstadoUsuario.ACTIVO;
      this.dobleFactorActivo = !!d.dobleFactorActivo;
      this.intentosFallidos = 0;
      this.bloqueadoHasta = null;
      // Categoría → canales (FR-24): app, email, resumen diario.
      this.preferenciasNotificacion = d.preferenciasNotificacion || {};
    }
    /** Rango del perfil: 1 operativo, 2 administrador, 3 superadministrador. */
    get rango() { return 0; }
    get rol() { return ''; }
    esAdministrador() { return this.rango >= 2; }
    esSuperadministrador() { return this.rango >= 3; }
    /** CU-30: comprueba credenciales y aplica el bloqueo tras 5 intentos fallidos. */
    iniciarSesion(contrasena, ahora) {
      if (this.estado === EstadoUsuario.DESACTIVADO || this.estado === EstadoUsuario.INVITADO) return { ok: false, motivo: 'CUENTA_NO_ACTIVA' };
      if (this.bloqueadoHasta && this.bloqueadoHasta > ahora) return { ok: false, motivo: 'BLOQUEADO', hasta: this.bloqueadoHasta };
      if (this.hashContrasena !== resumir(contrasena)) {
        this.intentosFallidos += 1;
        if (this.intentosFallidos >= MAX_INTENTOS) {
          const d = new Date(ahora + 'Z'); d.setUTCMinutes(d.getUTCMinutes() + MINUTOS_BLOQUEO);
          this.bloqueadoHasta = d.toISOString().slice(0, 16);
          this.intentosFallidos = 0;
          return { ok: false, motivo: 'BLOQUEADO', hasta: this.bloqueadoHasta };
        }
        return { ok: false, motivo: 'CREDENCIALES', restantes: MAX_INTENTOS - this.intentosFallidos };
      }
      this.intentosFallidos = 0;
      this.bloqueadoHasta = null;
      return { ok: true, dobleFactor: this.dobleFactorActivo };
    }
    cambiarContrasena(nueva) {
      if (String(nueva).length < 8 || !/\d/.test(nueva) || !/[A-Za-z]/.test(nueva)) throw new ErrorNegocio('La contraseña debe tener al menos 8 caracteres, con letras y números.', 'contrasena');
      this.hashContrasena = resumir(nueva);
      this.intentosFallidos = 0;
      this.bloqueadoHasta = null;
      if (this.estado === EstadoUsuario.INVITADO) this.estado = EstadoUsuario.ACTIVO;
    }
    desactivar() { this.estado = EstadoUsuario.DESACTIVADO; }
    reactivar() { this.estado = EstadoUsuario.ACTIVO; }
    canalesPara(categoria) { return this.preferenciasNotificacion[categoria] || { app: true, email: false, resumen: false }; }
  }
  class UsuarioOperativo extends Usuario {
    get rango() { return 1; }
    get rol() { return 'Usuario operativo'; }
  }
  class Administrador extends UsuarioOperativo {
    constructor(d) { super(d); this.puedeGestionarUsuarios = d.puedeGestionarUsuarios !== false; }
    get rango() { return 2; }
    get rol() { return 'Administrador'; }
  }
  class Superadministrador extends Administrador {
    get rango() { return 3; }
    get rol() { return 'Superadministrador'; }
  }
  const PERFILES = { 'Usuario operativo': UsuarioOperativo, Administrador, Superadministrador };
  /** Crea el usuario de la subclase que corresponde al rol. */
  Usuario.crear = (rol, datos) => {
    const C = PERFILES[rol];
    if (!C) throw new ErrorNegocio('Rol no válido: ' + rol, 'rol');
    return new C(datos);
  };
  /** Cambia el perfil conservando la identidad y el historial (FR-07). */
  Usuario.conRol = (u, rol) => {
    const C = PERFILES[rol];
    if (!C) throw new ErrorNegocio('Rol no válido: ' + rol, 'rol');
    const n = Object.assign(Object.create(C.prototype), u);
    if (C === Administrador || C === Superadministrador) n.puedeGestionarUsuarios = u.puedeGestionarUsuarios !== false;
    return n;
  };

  /* ------------------------------------------------------------------ Auditoría y ejecuciones */
  class EventoAuditoria {
    constructor(d) {
      this.id = d.id;
      this.fechaHora = d.fechaHora;
      this.accion = d.accion;
      this.entidad = d.entidad;
      this.idEntidad = d.idEntidad ?? null;
      this.valoresAnteriores = d.valoresAnteriores ?? null;
      this.valoresNuevos = d.valoresNuevos ?? null;
      this.idError = d.idError ?? null;
      this.idAutor = d.idAutor ?? null; // null = sistema o planificador
    }
  }

  class EjecucionTarea {
    constructor(d) {
      this.id = d.id;
      this.tipo = d.tipo;
      this.periodo = d.periodo || null;
      this.inicio = d.inicio;
      this.fin = null;
      this.estado = EstadoEjecucion.EN_CURSO;
      this.resumen = '';
      this.errores = [];
      this.idsFacturas = [];
    }
    /** CU-11 FA-3: una ejecución interrumpida se retoma, no se crea otra. */
    reanudar() { if (this.estado === EstadoEjecucion.INTERRUMPIDA) this.estado = EstadoEjecucion.EN_CURSO; }
    terminar(fin, resumen) {
      this.fin = fin;
      this.resumen = resumen;
      this.estado = this.errores.length ? EstadoEjecucion.COMPLETADA_CON_ERRORES : EstadoEjecucion.COMPLETADA;
    }
    interrumpir(fin) { this.fin = fin; this.estado = EstadoEjecucion.INTERRUMPIDA; }
  }

  /* ------------------------------------------------------------------ Series, impuestos y tarifas */
  class SerieFacturacion {
    constructor(d) { this.id = d.id; this.codigo = d.codigo; this.prefijo = d.prefijo; this.ultimoNumero = d.ultimoNumero || 0; }
    /** BR-10: número correlativo y único dentro de la serie. */
    asignarSiguienteNumero() { this.ultimoNumero += 1; return this.prefijo + String(this.ultimoNumero).padStart(6, '0'); }
  }
  class Impuesto {
    constructor(d) { this.id = d.id; this.nombre = d.nombre; this.porcentaje = String(d.porcentaje); }
  }
  class RangoTarifa {
    constructor(d) {
      this.id = d.id;
      this.facturacionMinima = Dinero.de(d.facturacionMinima);
      this.facturacionMaxima = d.facturacionMaxima == null ? null : Dinero.de(d.facturacionMaxima);
      this.precio = Dinero.de(d.precio);
      this.fechaEfecto = d.fechaEfecto;
    }
    contiene(facturacion) {
      return !facturacion.menorQue(this.facturacionMinima) && (this.facturacionMaxima === null || !facturacion.mayorQue(this.facturacionMaxima));
    }
  }

  /* ------------------------------------------------------------------ PD-05 Singleton: ConfiguracionSistema */
  const VALORES_POR_DEFECTO = Object.freeze({
    datosEmisor: 'TurbineH S.L. · B99999999 · C/ Innovación 1, 50018 Zaragoza',
    umbralDescuento: '15', // %
    umbralImporteAlto: '10000.00', // EUR
    vencimientoGeneralDias: 30,
    diasRecordatorioPrevio: 3,
    diasRecordatorioVencimiento: 5,
    frecuenciaAvisoImpagoDias: 2,
    funcionesInteligentesActivas: false,
    dominioCorporativo: 'turbineh.com',
    diasConservacionInformes: 30,
  });
  const LLAVE = Symbol('ConfiguracionSistema');
  let instancia = null;

  class ConfiguracionSistema {
    /** Constructor privado: solo se llega a él desde obtenerInstancia(). */
    constructor(llave) {
      if (llave !== LLAVE) throw new Error('ConfiguracionSistema es un Singleton: usa ConfiguracionSistema.obtenerInstancia()');
      this.recargar();
    }
    static obtenerInstancia() {
      if (!instancia) instancia = new ConfiguracionSistema(LLAVE);
      return instancia;
    }
    /** Solo para las pruebas: descarta la instancia (coste conocido del Singleton). */
    static reiniciarInstancia() { instancia = null; }
    /** Vuelve a leer los parámetros de su fila guardada (CONFIGURACION_SISTEMA). */
    recargar(fila = {}) {
      const v = { ...VALORES_POR_DEFECTO, ...fila };
      this.datosEmisor = v.datosEmisor;
      this.umbralDescuento = String(v.umbralDescuento);
      this.umbralImporteAlto = Dinero.de(v.umbralImporteAlto);
      this.vencimientoGeneralDias = Number(v.vencimientoGeneralDias);
      this.diasRecordatorioPrevio = Number(v.diasRecordatorioPrevio);
      this.diasRecordatorioVencimiento = Number(v.diasRecordatorioVencimiento);
      this.frecuenciaAvisoImpagoDias = Number(v.frecuenciaAvisoImpagoDias);
      this.funcionesInteligentesActivas = !!v.funcionesInteligentesActivas;
      this.dominioCorporativo = String(v.dominioCorporativo).toLowerCase();
      this.diasConservacionInformes = Number(v.diasConservacionInformes);
    }
    /** Fila que se guarda (formato de intercambio, sin objetos). */
    aFila() {
      return {
        datosEmisor: this.datosEmisor, umbralDescuento: this.umbralDescuento, umbralImporteAlto: this.umbralImporteAlto.aDecimal(),
        vencimientoGeneralDias: this.vencimientoGeneralDias, diasRecordatorioPrevio: this.diasRecordatorioPrevio,
        diasRecordatorioVencimiento: this.diasRecordatorioVencimiento, frecuenciaAvisoImpagoDias: this.frecuenciaAvisoImpagoDias,
        funcionesInteligentesActivas: this.funcionesInteligentesActivas, dominioCorporativo: this.dominioCorporativo,
        diasConservacionInformes: this.diasConservacionInformes,
      };
    }
    /** Comprueba una fila propuesta antes de guardarla (CU-35, CU-36). Devuelve los errores por campo. */
    static validar(fila) {
      const e = {};
      const entero = (k, min, max) => { const n = Number(fila[k]); if (!Number.isInteger(n) || n < min || n > max) e[k] = 'Entre ' + min + ' y ' + max + '.'; };
      if (!String(fila.datosEmisor || '').trim()) e.datosEmisor = 'Indica los datos del emisor.';
      let pct = null;
      try { pct = Dinero.fraccion(fila.umbralDescuento); } catch (x) { /* no válido */ }
      if (!pct || pct.num <= 0n || pct.num > 100n * pct.den) e.umbralDescuento = 'Porcentaje entre 0 y 100.';
      const imp = Dinero.parsear(fila.umbralImporteAlto);
      if (!imp || !imp.esPositivo()) e.umbralImporteAlto = 'Importe mayor que 0.';
      entero('vencimientoGeneralDias', 1, 180);
      entero('diasRecordatorioPrevio', 0, 30);
      entero('diasRecordatorioVencimiento', 0, 30);
      entero('frecuenciaAvisoImpagoDias', 1, 30);
      entero('diasConservacionInformes', 1, 3650);
      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(String(fila.dominioCorporativo || ''))) e.dominioCorporativo = 'Dominio no válido.';
      return e;
    }
    admiteCorreo(correo) { return String(correo || '').toLowerCase().endsWith('@' + this.dominioCorporativo); }
  }
  ConfiguracionSistema.VALORES_POR_DEFECTO = VALORES_POR_DEFECTO;

  registrar(UsuarioOperativo, Administrador, Superadministrador, EventoAuditoria, EjecucionTarea, SerieFacturacion, Impuesto, RangoTarifa);
  Object.assign(T, {
    EstadoUsuario, EstadoEjecucion, TipoEjecucion, Usuario, UsuarioOperativo, Administrador, Superadministrador,
    EventoAuditoria, EjecucionTarea, SerieFacturacion, Impuesto, RangoTarifa, ConfiguracionSistema, resumirContrasena: resumir,
  });
  void Fecha;
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
