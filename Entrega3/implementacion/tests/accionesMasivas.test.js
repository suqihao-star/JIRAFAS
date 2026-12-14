/* CU-32 (PD-07): acción masiva con confirmación del alcance, aprobación de alto impacto, todo o nada y deshacer. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { T, sistemaDemo, entrar, MARTA, JORGE } = require('./ayuda.js');

test('Deshacer una acción masiva restaura exactamente los valores anteriores', () => {
  const s = sistemaDemo();
  entrar(s, MARTA);
  const ids = ['c-alfa', 'c-cierzo', 'c-brisa'];
  const antes = ids.map((id) => [...s.almacen.cliente(id).etiquetas]);
  const r = s.fachadaAdministracion.ejecutarAccionMasiva('ETIQUETAR_CLIENTES', ids, 'campaña 2027', 3);
  assert.equal(r.pendiente, false);
  assert.ok(ids.every((id) => s.almacen.cliente(id).tieneEtiqueta('campaña 2027')));
  s.fachadaAdministracion.deshacerAccionMasiva(r.accion.id);
  assert.deepEqual(ids.map((id) => s.almacen.cliente(id).etiquetas), antes);
  assert.equal(r.accion.estado, 'REVERTIDA');
  assert.throws(() => s.fachadaAdministracion.deshacerAccionMasiva(r.accion.id)); // no se deshace dos veces
});

test('Deshacer una reasignación devuelve cada cliente a su responsable', () => {
  const s = sistemaDemo();
  entrar(s, MARTA);
  const r = s.fachadaAdministracion.ejecutarAccionMasiva('REASIGNAR_CLIENTES', ['c-alfa', 'c-mareas'], 'u-ana', 1); // Alfa ya es de Ana: se excluye, alcance 1
  assert.deepEqual([s.almacen.cliente('c-alfa').idResponsable, s.almacen.cliente('c-mareas').idResponsable], ['u-ana', 'u-ana']);
  s.fachadaAdministracion.deshacerAccionMasiva(r.accion.id);
  assert.equal(s.almacen.cliente('c-mareas').idResponsable, 'u-marta');
});

test('FR-31: hay que confirmar escribiendo el número exacto de afectados', () => {
  const s = sistemaDemo();
  entrar(s, MARTA);
  assert.throws(() => s.fachadaAdministracion.ejecutarAccionMasiva('ETIQUETAR_CLIENTES', ['c-alfa', 'c-cierzo'], 'x', 3), /número exacto/);
  assert.throws(() => s.fachadaAdministracion.ejecutarAccionMasiva('ETIQUETAR_CLIENTES', [], 'x', 0), /al menos un cliente/);
});

test('FA-2: una acción de alto impacto espera la aprobación de otra persona', () => {
  const s = sistemaDemo();
  entrar(s, MARTA);
  const ids = s.almacen.lista('clientes').map((c) => c.id);
  const r = s.fachadaAdministracion.ejecutarAccionMasiva('ETIQUETAR_CLIENTES', ids, 'revisión', ids.length);
  assert.equal(r.pendiente, true);
  assert.ok(!s.almacen.cliente('c-alfa').tieneEtiqueta('revisión'));
  assert.throws(() => s.fachadaAdministracion.aprobarAccionMasiva(r.accion.id), /Sin permiso/); // no la aprueba quien la pide
  entrar(s, JORGE);
  s.fachadaAdministracion.aprobarAccionMasiva(r.accion.id);
  assert.ok(ids.every((id) => s.almacen.cliente(id).tieneEtiqueta('revisión')));
});

test('FE-3: si un elemento falla se revierte todo (todo o nada)', () => {
  const s = sistemaDemo();
  const u = entrar(s, MARTA);
  const clientes = ['c-alfa', 'c-cierzo', 'c-brisa'].map((id) => s.almacen.cliente(id));
  const original = clientes.map((c) => c.idResponsable);
  clientes[2].cambiarResponsable = () => { throw new Error('fallo simulado'); };
  const cmd = new T.ReasignarClientes({ id: 'am-x', idsElementos: clientes.map((c) => c.id), idSolicitante: u.id, idNuevoResponsable: 'u-marta', nombreNuevoResponsable: 'Marta Gil' });
  assert.throws(() => s.ctx.ejecutorAcciones.ejecutar(cmd, clientes, u), T.ErrorNegocio);
  assert.deepEqual(clientes.map((c) => c.idResponsable), original);
  assert.equal(cmd.estado, 'CANCELADA');
});
