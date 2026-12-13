/* NFR-06: importes exactos (céntimos enteros, redondeo a 2 decimales) y casos de prorrateo de la Entrega 1. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { T, sistemaVacio, sistemaDemo, entrar, ANA } = require('./ayuda.js');
const { Dinero, Suscripcion, ProrrateoEstandar, SinProrrateo, PrimerMesGratis } = T;

const suscripcion = (inicio, politica) => {
  const s = new Suscripcion({ id: 's', idCliente: 'c', plan: 'Plan Pro', precioVigente: Dinero.de('1000.00'), fechaInicio: inicio });
  if (politica) s.asignarPolitica(politica);
  return s;
};

test('Dinero trabaja en céntimos enteros: 0,1 + 0,2 = 0,30 exacto', () => {
  const r = Dinero.de('0.10').sumar(Dinero.de('0.20'));
  assert.equal(r.centimos, 30);
  assert.equal(r.formatear(), '0,30');
  assert.ok(Number.isInteger(Dinero.de('1234.56').centimos));
});

test('Redondeo a 2 decimales (mitad hacia arriba) e IVA exacto', () => {
  assert.equal(Dinero.de('10.00').proporcion(1, 3).formatear(), '3,33');
  assert.equal(Dinero.de('10.00').proporcion(2, 3).formatear(), '6,67');
  assert.equal(Dinero.de('548.39').porcentaje('21').formatear(), '115,16');
  assert.equal(Dinero.parsear('1.234,56').centimos, 123456);
});

test('Alta el 15/12 con 1.000 EUR/mes y prorrateo estándar → 548,39 EUR', () => {
  const s = suscripcion('2026-12-15');
  assert.ok(s.politica instanceof ProrrateoEstandar);
  assert.equal(s.calcularProrrateo('2026-12').conMoneda(), '548,39 EUR');
});

test('Alta el 31/12 con 1.000 EUR/mes → 32,26 EUR', () => {
  assert.equal(suscripcion('2026-12-31').calcularProrrateo('2026-12').conMoneda(), '32,26 EUR');
});

test('«Sin prorrateo» (CU-11 FA-4): 0 EUR el mes de alta y 1.000 EUR desde el mes siguiente', () => {
  const s = suscripcion('2026-12-15', new SinProrrateo());
  assert.equal(s.calcularProrrateo('2026-12').centimos, 0);
  assert.equal(s.calcularProrrateo('2027-01').conMoneda(), '1.000,00 EUR');
  assert.equal(s.calcularProrrateo('2027-02').conMoneda(), '1.000,00 EUR');
});

test('«Primer mes gratis»: la primera mensualidad no se cobra y la siguiente sí', () => {
  const s = suscripcion('2026-12-15', new PrimerMesGratis());
  assert.equal(s.calcularProrrateo('2026-12').centimos, 0);
  assert.equal(s.calcularProrrateo('2027-01').conMoneda(), '1.000,00 EUR');
});

test('La generación mensual factura según la política: sin prorrateo no emite factura en el mes de alta', () => {
  const s = sistemaVacio('2026-12-01');
  const a = s.almacen;
  a.agregar('series', new T.SerieFacturacion({ id: 'se', codigo: 'F', prefijo: 'F2026-' }));
  a.agregar('impuestos', new T.Impuesto({ id: 'iva', nombre: 'IVA', porcentaje: '21' }));
  const cli = (id, nif) => a.agregar('clientes', new T.Cliente({ id, nombreComercial: id, razonSocial: id + ' S.L.', identificadorFiscal: nif, domicilioFiscal: 'C/ 1', idResponsable: 'u', contactos: [{ id: 'ct-' + id, nombre: 'X', correo: id + '@x.es' }] }));
  cli('estandar', 'B00000001'); cli('sinprorrateo', 'B00000002'); cli('gratis', 'B00000003');
  const sus = (id, politica) => { const x = a.agregar('suscripciones', new Suscripcion({ id: 's-' + id, idCliente: id, plan: 'Plan Pro', precioVigente: '1000', fechaInicio: '2026-12-15' })); if (politica) x.asignarPolitica(politica); };
  sus('estandar'); sus('sinprorrateo', new SinProrrateo()); sus('gratis', new PrimerMesGratis());
  // El alta es del 15/12: su primer periodo se factura en la generación del 1/1 junto a enero.
  s.reloj.fijar('2027-01-01');
  s.ctx.comoSistema = true;
  s.fachadaFacturacion.generarRecurrentes('2027-01');
  const de = (id) => a.lista('facturas').filter((f) => f.idCliente === id).map((f) => f.periodoFacturado + ' ' + f.baseImponible.formatear()).sort();
  assert.deepEqual(de('estandar'), ['2026-12 548,39', '2027-01 1.000,00']);
  assert.deepEqual(de('sinprorrateo'), ['2027-01 1.000,00']);
  assert.deepEqual(de('gratis'), ['2027-01 1.000,00']);
});

test('Vista previa del alta (FR-11) con el cálculo de la estrategia', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  const base = { nombreComercial: 'X', razonSocial: 'X S.L.', pais: 'España', plan: 'Plan Pro', precioVigente: '1.000,00' };
  assert.equal(s.fachadaClientes.previsualizarAlta({ ...base, fechaInicio: '2026-12-15' }).calculo.estandar.formatear(), '548,39');
  assert.equal(s.fachadaClientes.previsualizarAlta({ ...base, fechaInicio: '2026-12-31' }).calculo.estandar.formatear(), '32,26');
  assert.equal(s.fachadaClientes.previsualizarAlta({ ...base, fechaInicio: '2026-12-15', excepcion: 'SIN_PRORRATEO' }).calculo.conExcepcion.centimos, 0);
});
