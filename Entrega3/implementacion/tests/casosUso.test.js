/* Flujos principales de los casos de uso a través de las fachadas (lo mismo que hace la interfaz). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { T, sistemaDemo, entrar, ANA, MARTA } = require('./ayuda.js');

test('Datos de demostración coherentes con los bocetos y con CU-11 FA-4', () => {
  const s = sistemaDemo();
  const a = s.almacen;
  assert.equal(s.reloj.hoy(), '2026-12-08');
  const alfa = a.lista('facturas').filter((f) => f.idCliente === 'c-alfa').map((f) => f.periodoFacturado).sort();
  assert.deepEqual(alfa, ['2026-11', '2026-12']); // alta 14/10 «sin prorrateo»: octubre no se factura
  assert.equal(a.facturaPorNumero('F2026-000123').total.formatear(), '1.210,00');
  assert.ok(a.lista('incidencias').some((i) => i.codigo === 'INC-0042'));
  assert.equal(a.lista('movimientos').filter((m) => m.estado === 'PENDIENTE_CONCILIACION').length, 2);
});

test('CU-12: numeración correlativa sin huecos y sin duplicar al reintentar (FE-2)', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  const nuevo = (precio) => { const b = s.fachadaFacturacion.crearBorrador('c-cierzo'); s.fachadaFacturacion.guardarBorrador(b.id, { lineas: [{ concepto: 'Servicio', cantidad: '1', precioUnitario: precio }] }); return b; };
  const f1 = nuevo('100'), f2 = nuevo('200');
  s.fachadaFacturacion.emitirFactura(f1.id); s.fachadaFacturacion.emitirFactura(f2.id);
  const n = (f) => Number(f.numero.slice(-6));
  assert.equal(n(f2), n(f1) + 1);
  const r = s.fachadaFacturacion.emitirFactura(f1.id);
  assert.match(r.causa, /ya estaba emitida/);
  assert.equal(s.almacen.lista('facturas').filter((f) => f.numero === f1.numero).length, 1);
  assert.throws(() => s.fachadaFacturacion.guardarBorrador(f1.id, { lineas: [{ concepto: 'x', cantidad: '1', precioUnitario: '1' }] }), /BR-09/);
});

test('CU-12 FE-1: sin datos fiscales no se emite ni se consume número', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  const serie = s.almacen.lista('series')[0].ultimoNumero;
  const b = s.fachadaFacturacion.buscarFacturas({}).find((x) => x.cliente.nombreComercial === 'Solar Norte').factura;
  const r = s.fachadaFacturacion.emitirFactura(b.id);
  assert.equal(r.correcto, false);
  assert.match(r.causa, /domicilio fiscal/);
  assert.equal(s.almacen.lista('series')[0].ultimoNumero, serie);
});

test('FR-13 / CU-13: una puntual de importe alto se retiene y la aprueba otra persona', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  const b = s.fachadaFacturacion.crearBorrador('c-alfaserv');
  s.fachadaFacturacion.guardarBorrador(b.id, { lineas: [{ concepto: 'Proyecto', cantidad: '1', precioUnitario: '20000' }] });
  const r = s.fachadaFacturacion.emitirFactura(b.id);
  assert.equal(r.retenida, true);
  assert.equal(b.numero, null);
  entrar(s, MARTA);
  const ap = s.fachadaAdministracion.bandejaAprobaciones().find((x) => x.tipo === 'factura' && /24\.200,00/.test(x.titulo));
  s.fachadaAdministracion.decidir('factura', ap.id, 'aprobar');
  assert.ok(b.numero && b.estaEmitida());
});

test('CU-11: la generación mensual no duplica facturas (FA-3) y respeta pausas (FA-1)', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  s.fachadaClientes.pausarSuscripcion('s-cierzo', 'Parada técnica', '2026-12-20', '2027-03-01');
  s.ctx.comoSistema = true;
  const total = s.almacen.lista('facturas').length;
  s.fachadaFacturacion.generarRecurrentes('2026-12');
  assert.equal(s.almacen.lista('facturas').length, total);
  s.reloj.fijar('2027-01-01');
  s.fachadaFacturacion.generarRecurrentes('2027-01');
  s.ctx.comoSistema = false;
  assert.ok(!s.almacen.facturaDelPeriodo('s-cierzo', '2027-01'));
  assert.ok(s.almacen.facturaDelPeriodo('s-brisa', '2027-01'));
});

test('CU-16 y CU-17: conciliación automática por referencia, manual con diferencia y reversión', () => {
  const s = sistemaDemo();
  entrar(s, MARTA);
  s.fachadaCobros.consultarPagos(); // el cargo de Stripe trae la referencia de Mareas
  const fMareas = s.almacen.lista('facturas').find((f) => f.idCliente === 'c-mareas' && f.periodoFacturado === '2026-11');
  assert.equal(fMareas.estado, 'PAGADA');
  const m = s.almacen.lista('movimientos').find((x) => x.concepto.includes('ALFA RENOVABLES'));
  const f = s.almacen.facturaPorNumero('F2026-000123');
  assert.equal(s.fachadaCobros.asociar(m.id, [{ idFactura: f.id, importe: '1500' }]).correcto, false); // FE-1: no se paga de más
  const r = s.fachadaCobros.asociar(m.id, [{ idFactura: f.id, importe: '1210' }], true);
  assert.match(r.causa, /290,00 EUR sin asignar/);
  assert.ok(s.almacen.lista('incidencias').some((i) => i.tipo === 'COBRO' && i.abierta));
  const c = s.almacen.lista('conciliaciones').find((x) => x.idMovimiento === m.id);
  s.fachadaCobros.revertirConciliacion(c.id, 'Era de otra factura');
  assert.equal(f.saldoPendiente.formatear(), '1.210,00');
  assert.equal(m.disponible.formatear(), '1.500,00');
  assert.equal(c.revertida, true); // no se borra (FR-22)
});

test('CU-03: importar CSV con errores, duplicados y confirmación', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  const csv = 'nombreComercial;razonSocial;identificadorFiscal;domicilioFiscal;pais;moneda;nombreContacto;correoContacto\nNuevo;Nuevo S.L.;B99999999;C/ 1;España;EUR;Pep;pep@nuevo.es\nMal;;;;;;;malo\nAlfa;Alfa Renovables S.L.;B12345678;C/ Mayor 1;España;EUR;Luis;l@a.es';
  const imp = s.fachadaClientes.previsualizarImportacion('c.csv', csv);
  assert.deepEqual(imp.filas.map((f) => f.estado), ['VALIDA', 'ERROR', 'DUPLICADO']);
  assert.throws(() => s.fachadaClientes.confirmarImportacion(imp.id)); // FE: no se confirma con errores
  s.fachadaClientes.excluirFila(imp.id, 3); s.fachadaClientes.excluirFila(imp.id, 4); // numeradas como líneas del CSV (la 1 es la cabecera)
  const fin = s.fachadaClientes.confirmarImportacion(imp.id);
  assert.equal(fin.creados, 1);
  assert.ok(s.almacen.lista('clientes').some((c) => c.identificadorFiscal === 'B99999999'));
});

test('CU-05 y BR-14: la baja deja de facturar pero el recobro sigue', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  const r = s.fachadaClientes.darDeBajaSuscripcion('s-alfa', '2026-12-31', 'Fin de contrato');
  assert.ok(r.facturasPendientes > 0);
  s.reloj.fijar('2027-01-01');
  s.ctx.comoSistema = true; s.fachadaFacturacion.generarRecurrentes('2027-01'); s.ctx.comoSistema = false;
  assert.ok(!s.almacen.facturaDelPeriodo('s-alfa', '2027-01'));
  assert.ok(s.almacen.facturaPorNumero('F2026-000123').estaPendienteDeCobro());
});

test('Planificador: al avanzar la fecha se generan las mensualidades y se activa el inicio futuro', () => {
  const s = sistemaDemo();
  entrar(s, MARTA);
  const r = s.fachadaSesion.avanzarFecha('2027-01-20');
  assert.equal(r.hoy, '2027-01-20');
  assert.ok(r.facturasNuevas > 0);
  assert.equal(s.almacen.cliente('c-alfahidro').estado, 'ACTIVO');
  // Bruma (alta 15/12, excepción pendiente): primer periodo prorrateado 548,39 + IVA en la generación de enero.
  const bruma = s.almacen.lista('clientes').find((c) => c.nombreComercial.startsWith('Bruma'));
  const dic = s.almacen.lista('facturas').find((f) => f.idCliente === bruma.id && f.periodoFacturado === '2026-12');
  assert.equal(dic.baseImponible.formatear(), '548,39');
});

test('El almacenamiento serializa y restaura sin perder clases ni importes exactos', () => {
  const s = sistemaDemo();
  const b = new T.Almacen();
  b.restaurar(s.almacen.serializar());
  assert.equal(b.lista('facturas').length, s.almacen.lista('facturas').length);
  const f = b.facturaPorNumero('F2026-000123');
  assert.ok(f instanceof T.Factura && f.total instanceof T.Dinero);
  assert.equal(f.total.centimos, 121000);
  assert.ok(b.suscripcion('s-alfa').politica instanceof T.SinProrrateo);
});
