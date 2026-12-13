/* NFR-07: los permisos se comprueban en las fachadas (no basta con ocultar botones). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { T, sistemaDemo, entrar, ANA, MARTA, JORGE } = require('./ayuda.js');

test('Permiso denegado: un usuario operativo no puede modificar la configuración → «Sin permiso»', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  assert.throws(() => s.fachadaAdministracion.guardarConfiguracion({ umbralDescuento: '50' }), (e) => e instanceof T.ErrorPermiso && /^Sin permiso/.test(e.message));
  assert.equal(T.ConfiguracionSistema.obtenerInstancia().umbralDescuento, '15'); // no ha cambiado nada
});

test('Sin sesión no se puede hacer nada', () => {
  const s = sistemaDemo();
  assert.throws(() => s.fachadaClientes.buscarClientes(), /Sin permiso/);
  assert.throws(() => s.fachadaFacturacion.buscarFacturas(), /Sin permiso/);
});

test('El operativo solo ve y toca sus clientes asignados', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  assert.ok(s.fachadaClientes.buscarClientes().every((x) => x.cliente.idResponsable === 'u-ana'));
  assert.throws(() => s.fachadaClientes.obtenerFicha('c-mareas'), /Sin permiso/);
  assert.throws(() => s.fachadaFacturacion.crearBorrador('c-mareas'), /Sin permiso/);
  assert.ok(s.fachadaFacturacion.buscarFacturas().every((x) => x.cliente.idResponsable === 'u-ana'));
});

test('Pantallas y menú según el perfil (operativo < Administrador < Superadministrador)', () => {
  const s = sistemaDemo();
  const pantallas = () => s.fachadaSesion.menu().flatMap((g) => g.pantallas.map((p) => p.codigo));
  entrar(s, ANA);
  assert.ok(!pantallas().includes('UI-20') && !s.fachadaSesion.puedeVerPantalla('UI-28'));
  entrar(s, MARTA);
  assert.ok(pantallas().includes('UI-20') && !pantallas().includes('UI-27'));
  assert.throws(() => s.fachadaAdministracion.auditoria(), /Sin permiso/);
  entrar(s, JORGE);
  assert.ok(pantallas().includes('UI-27') && pantallas().includes('UI-28'));
  assert.equal(Object.keys(T.Permisos.PANTALLAS).length, 28);
});

test('BR-12: nadie aprueba su propia solicitud', () => {
  const s = sistemaDemo();
  entrar(s, MARTA);
  const propia = s.fachadaAdministracion.bandejaAprobaciones().find((a) => a.tipo === 'factura' && a.solicitante === 'Marta Gil');
  assert.equal(propia.puedeDecidir, false);
  assert.throws(() => s.fachadaAdministracion.decidir('factura', propia.id, 'aprobar'), /Sin permiso/);
});

test('CU-09: un descuento por encima del umbral solo lo decide el Superadministrador', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  const r = s.fachadaClientes.solicitarDescuento('c-cierzo', { idSuscripcion: 's-cierzo', tipo: 'PORCENTAJE', valor: '20', motivo: 'Negociación', fechaVigencia: '2027-01-01' });
  assert.equal(r.superaUmbral, true);
  entrar(s, MARTA);
  assert.throws(() => s.fachadaAdministracion.decidir('descuento', r.solicitud.id, 'aprobar'), /Sin permiso/);
  entrar(s, JORGE);
  assert.equal(s.fachadaAdministracion.decidir('descuento', r.solicitud.id, 'aprobar').estado, 'APROBADA');
});

test('Inicio de sesión: dominio corporativo, mensaje genérico y bloqueo tras 5 intentos', () => {
  const s = sistemaDemo();
  assert.throws(() => s.fachadaSesion.iniciarSesion('ana@gmail.com', 'x'), /correo corporativo/);
  assert.throws(() => s.fachadaSesion.iniciarSesion('nadie@turbineh.com', 'x'), /Correo o contraseña incorrectos/);
  for (let i = 0; i < 4; i++) assert.throws(() => s.fachadaSesion.iniciarSesion(ANA, 'mal'), /incorrectos/);
  assert.throws(() => s.fachadaSesion.iniciarSesion(ANA, 'mal'), /bloqueada/);
  assert.throws(() => s.fachadaSesion.iniciarSesion(ANA, 'Turbine2026!'), /bloqueada/);
  assert.deepEqual(s.fachadaSesion.iniciarSesion(JORGE, 'Turbine2026!'), { dobleFactor: true });
  assert.throws(() => s.fachadaSesion.verificarDobleFactor('000000'), /Código incorrecto/);
});
