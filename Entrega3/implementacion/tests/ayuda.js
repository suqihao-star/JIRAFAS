/* Utilidades comunes de las pruebas. */
'use strict';
const T = require('../src/cargar.js');

/** Sistema con los datos de demostración (martes 8/12/2026), en memoria y con hora fija. */
function sistemaDemo() { return T.Sistema.iniciar({ horaFija: '09:00' }); }
/** Sistema vacío en una fecha dada. */
function sistemaVacio(hoy = '2026-12-08') { return T.Sistema.iniciar({ horaFija: '09:00', datosIniciales: false, hoy }); }
/** Inicia sesión con un usuario de la demostración (contraseña común; Jorge pide el segundo factor). */
function entrar(s, correo) {
  s.fachadaSesion.cerrarSesion();
  const r = s.fachadaSesion.iniciarSesion(correo, 'Turbine2026!');
  if (r.dobleFactor) s.fachadaSesion.verificarDobleFactor(T.CODIGO_DOBLE_FACTOR);
  return s.fachadaSesion.usuarioActual();
}
const ANA = 'ana.ruiz@turbineh.com', MARTA = 'marta.gil@turbineh.com', JORGE = 'jorge.pena@turbineh.com';
module.exports = { T, sistemaDemo, sistemaVacio, entrar, ANA, MARTA, JORGE };
