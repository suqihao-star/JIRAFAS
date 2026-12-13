/*
 * Núcleo común: espacio de nombres, importes exactos (NFR-06), fechas, errores,
 * enumeraciones y registro de clases para guardar y recuperar el estado.
 *
 * Todos los archivos de src/ siguen el mismo patrón: se ejecutan en el navegador
 * (etiquetas <script>, sin servidor) y en Node (require) para las pruebas.
 */
(function (T) {
  'use strict';

  /* ------------------------------------------------------------------ errores */
  /** Operación no permitida para el perfil o el cliente (NFR-07). */
  class ErrorPermiso extends Error {
    constructor(detalle) {
      super('Sin permiso' + (detalle ? ': ' + detalle : ''));
      this.name = 'ErrorPermiso';
    }
  }
  /** Regla de negocio incumplida o dato no válido. */
  class ErrorNegocio extends Error {
    constructor(mensaje, campo) {
      super(mensaje);
      this.name = 'ErrorNegocio';
      this.campo = campo || null;
    }
  }

  /* ------------------------------------------------------------------ Dinero */
  const DIEZ = 10n;
  function aFraccion(valor) {
    // Convierte 21, '21', '12,5', '0.333' o {num, den} en una fracción exacta de BigInt.
    if (valor && typeof valor === 'object' && 'num' in valor) return { num: BigInt(valor.num), den: BigInt(valor.den) };
    let s = typeof valor === 'number' ? String(valor) : String(valor ?? '').trim();
    if (/e/i.test(s)) throw new ErrorNegocio('Número no válido: ' + valor);
    s = s.replace(',', '.');
    if (!/^-?\d+(\.\d+)?$/.test(s)) throw new ErrorNegocio('Número no válido: ' + valor);
    const [ent, dec = ''] = s.replace('-', '').split('.');
    const num = BigInt(ent + dec) * (s.startsWith('-') ? -1n : 1n);
    return { num, den: DIEZ ** BigInt(dec.length) };
  }
  // División entera con redondeo «mitad hacia arriba» (alejándose de cero), como ROUND_HALF_UP.
  function dividirRedondeando(num, den) {
    if (den < 0n) { num = -num; den = -den; }
    const neg = num < 0n;
    const a = neg ? -num : num;
    const q = (2n * a + den) / (2n * den);
    return neg ? -q : q;
  }

  /**
   * Importe exacto en céntimos enteros (NFR-06). Nunca se usan números en coma flotante
   * para operar: las multiplicaciones se hacen con fracciones de BigInt y se redondean
   * a 2 decimales con «mitad hacia arriba».
   */
  class Dinero {
    constructor(centimos, moneda = 'EUR') {
      if (!Number.isSafeInteger(centimos)) throw new ErrorNegocio('Los importes se guardan en céntimos enteros');
      this.centimos = centimos;
      this.moneda = moneda;
      Object.freeze(this);
    }
    static cero(moneda = 'EUR') { return new Dinero(0, moneda); }
    static deCentimos(c, moneda = 'EUR') { return new Dinero(Number(c), moneda); }
    /** Admite '1.234,56', '1234,56', '1234.56', 1000 o 1000.5 (número escrito en el código). */
    static de(valor, moneda = 'EUR') {
      if (valor instanceof Dinero) return valor;
      const d = Dinero.parsear(valor, moneda);
      if (!d) throw new ErrorNegocio('Importe no válido: ' + valor);
      return d;
    }
    /** Como de(), pero devuelve null si el texto no es un importe. */
    static parsear(valor, moneda = 'EUR') {
      let s = typeof valor === 'number' ? (Number.isFinite(valor) ? String(valor) : '') : String(valor ?? '').trim().replace(/\s|EUR|€/gi, '');
      if (!s || /e/i.test(s)) return null;
      if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || /^-?\d+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
      if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
      const f = aFraccion(s);
      return new Dinero(Number(dividirRedondeando(f.num * 100n, f.den)), moneda);
    }
    static sumarTodos(lista, moneda = 'EUR') { return lista.reduce((a, d) => a.sumar(d), Dinero.cero(moneda)); }
    static fraccion(valor) { return aFraccion(valor); }

    _misma(o) {
      if (!(o instanceof Dinero)) o = Dinero.de(o, this.moneda);
      if (o.moneda !== this.moneda) throw new ErrorNegocio('No se pueden mezclar monedas (' + this.moneda + ' y ' + o.moneda + ')');
      return o;
    }
    sumar(o) { return new Dinero(this.centimos + this._misma(o).centimos, this.moneda); }
    restar(o) { return new Dinero(this.centimos - this._misma(o).centimos, this.moneda); }
    negar() { return new Dinero(-this.centimos, this.moneda); }
    /** Multiplica por una cantidad exacta (entero, decimal en texto o fracción) y redondea a céntimos. */
    multiplicar(factor) {
      const f = aFraccion(factor);
      return new Dinero(Number(dividirRedondeando(BigInt(this.centimos) * f.num, f.den)), this.moneda);
    }
    /** Fracción a/b del importe, redondeada a céntimos (prorrateo). */
    proporcion(a, b) { return new Dinero(Number(dividirRedondeando(BigInt(this.centimos) * BigInt(a), BigInt(b))), this.moneda); }
    /** p % del importe, redondeado a céntimos. */
    porcentaje(p) { const f = aFraccion(p); return new Dinero(Number(dividirRedondeando(BigInt(this.centimos) * f.num, f.den * 100n)), this.moneda); }
    comparar(o) { o = this._misma(o); return Math.sign(this.centimos - o.centimos); }
    igual(o) { return this.comparar(o) === 0; }
    mayorQue(o) { return this.comparar(o) > 0; }
    menorQue(o) { return this.comparar(o) < 0; }
    esCero() { return this.centimos === 0; }
    esPositivo() { return this.centimos > 0; }
    esNegativo() { return this.centimos < 0; }
    /** '548.39' (formato de intercambio, con punto). */
    aDecimal() {
      const neg = this.centimos < 0, a = Math.abs(this.centimos);
      return (neg ? '-' : '') + Math.floor(a / 100) + '.' + String(a % 100).padStart(2, '0');
    }
    /** '1.234,56' (formato español). */
    formatear() {
      const neg = this.centimos < 0, a = Math.abs(this.centimos);
      const ent = String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      return (neg ? '-' : '') + ent + ',' + String(a % 100).padStart(2, '0');
    }
    conMoneda() { return this.formatear() + ' ' + this.moneda; }
    toString() { return this.conMoneda(); }
  }

  /* ------------------------------------------------------------------ fechas (ISO AAAA-MM-DD, en UTC) */
  const Fecha = {
    aDate: (iso) => new Date(iso.slice(0, 10) + 'T00:00:00Z'),
    aIso: (d) => d.toISOString().slice(0, 10),
    valida: (iso) => /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) && !isNaN(Fecha.aDate(iso)) && Fecha.aIso(Fecha.aDate(iso)) === iso,
    sumarDias(iso, n) { const d = Fecha.aDate(iso); d.setUTCDate(d.getUTCDate() + Number(n)); return Fecha.aIso(d); },
    sumarMeses(iso, n) { const d = Fecha.aDate(iso); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + Number(n)); return Fecha.aIso(d); },
    diasEntre: (a, b) => Math.round((Fecha.aDate(b) - Fecha.aDate(a)) / 86400000),
    diasDelMes(iso) { const d = Fecha.aDate(iso); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); },
    dia: (iso) => Number(iso.slice(8, 10)),
    periodo: (iso) => iso.slice(0, 7),
    inicioPeriodo: (p) => p + '-01',
    finPeriodo: (p) => p + '-' + String(Fecha.diasDelMes(p + '-01')).padStart(2, '0'),
    periodoSiguiente: (p) => Fecha.sumarMeses(p + '-01', 1).slice(0, 7),
    formatear: (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''),
    formatearHora: (ts) => (ts ? Fecha.formatear(ts) + ' ' + ts.slice(11, 16) : ''),
    MESES: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    nombrePeriodo(p) { return Fecha.MESES[Number(p.slice(5, 7)) - 1] + ' ' + p.slice(0, 4); },
  };

  /* ------------------------------------------------------------------ enumeraciones */
  const enumeracion = (...valores) => Object.freeze(Object.fromEntries(valores.map((v) => [v, v])));

  /* ------------------------------------------------------------------ registro de clases (para el almacenamiento) */
  const clases = {};
  function registrar(...lista) { lista.forEach((c) => { clases[c.name] = c; }); }

  Object.assign(T, { ErrorPermiso, ErrorNegocio, Dinero, Fecha, enumeracion, registrar, clases });
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
