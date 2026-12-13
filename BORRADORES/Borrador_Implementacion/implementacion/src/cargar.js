/*
 * Carga para Node (pruebas): mismo orden que las etiquetas <script> de index.html.
 */
'use strict';
const ORDEN = [
  './nucleo.js',
  './dominio/observador.js', './dominio/administracion.js', './dominio/clientes.js', './dominio/suscripciones.js',
  './dominio/facturacion.js', './dominio/cobros.js', './dominio/comunicaciones.js', './dominio/seguimiento.js', './dominio/accionesMasivas.js',
  './almacenamiento/Almacen.js',
  './aplicacion/Permisos.js', './aplicacion/base.js', './aplicacion/FachadaFacturacion.js', './aplicacion/FachadaCobros.js',
  './aplicacion/FachadaClientes.js', './aplicacion/FachadaSeguimiento.js', './aplicacion/FachadaAdministracion.js', './aplicacion/FachadaSesion.js',
  './aplicacion/Sistema.js', './almacenamiento/datosIniciales.js',
];
ORDEN.forEach((f) => require(f));
module.exports = globalThis.Turbine;
module.exports.ORDEN_SCRIPTS = ORDEN;
