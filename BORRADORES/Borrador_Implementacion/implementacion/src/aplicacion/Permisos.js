/*
 * Control de acceso por perfil (NFR-07), comprobado en las fachadas y no solo ocultando botones.
 * Los perfiles siguen la generalización del diagrama de casos de uso y del de clases:
 *   Usuario operativo ⊂ Administrador ⊂ Superadministrador
 * así que cada perfil puede hacer todo lo del anterior. El operativo trabaja solo con sus clientes asignados (UR-01).
 */
(function (T) {
  'use strict';
  const { ErrorPermiso } = T;

  const OPERATIVO = 1, ADMIN = 2, SUPER = 3;
  const NOMBRE = { 1: 'Usuario operativo', 2: 'Administrador', 3: 'Superadministrador' };

  /** Operación → perfil mínimo, con el caso de uso que la justifica (actor principal en la Entrega 1). */
  const OPERACIONES = Object.freeze({
    'trabajo.consultar': OPERATIVO,           // CU-29
    'clientes.consultar': OPERATIVO,          // CU-15
    'clientes.gestionar': OPERATIVO,          // CU-01
    'clientes.importar': OPERATIVO,           // CU-03
    'clientes.tareas': OPERATIVO,             // CU-04
    'suscripciones.bajaPausa': OPERATIVO,     // CU-05
    'descuentos.solicitar': OPERATIVO,        // CU-07
    'facturas.consultar': OPERATIVO,          // CU-15
    'facturas.borrador': OPERATIVO,           // CU-10
    'facturas.emitir': OPERATIVO,             // CU-12
    'recordatorios.suspender': OPERATIVO,     // CU-21
    'cobros.conciliar': OPERATIVO,            // CU-17
    'comunicaciones.reenviar': OPERATIVO,     // CU-19
    'incidencias.gestionar': OPERATIVO,       // CU-25
    'notificaciones.gestionar': OPERATIVO,    // CU-23
    'informes.generar': OPERATIVO,            // CU-26
    'tarifas.revisar': ADMIN,                 // CU-06
    'aprobaciones.decidir': ADMIN,            // CU-08, CU-13
    'facturas.cambiarCuantia': ADMIN,         // CU-10 (cuantías reservadas al Administrador), FR-13
    'facturas.operacionExcepcional': ADMIN,   // CU-14
    'facturas.generarRecurrentes': ADMIN,     // CU-11 (lanzada a mano desde la monitorización)
    'cobros.consultarPagos': ADMIN,           // CU-16 FA-1 (lanzada a mano)
    'plantillas.gestionar': ADMIN,            // CU-22
    'alertas.configurar': ADMIN,              // CU-24
    'dashboard.consultar': ADMIN,             // CU-27
    'objetivos.gestionar': ADMIN,             // CU-28
    'usuarios.gestionar': ADMIN,              // CU-31
    'accionesMasivas.ejecutar': ADMIN,        // CU-32
    'monitorizacion.consultar': ADMIN,        // CU-33
    'descuentos.decidirEscalado': SUPER,      // CU-09
    'auditoria.consultar': SUPER,             // CU-34
    'configuracion.modificar': SUPER,         // CU-35, CU-36
  });

  /** Catálogo de pantallas (mismos códigos y nombres que los bocetos) con el perfil mínimo y su sección de menú. */
  const PANTALLAS = Object.freeze([
    { codigo: 'UI-01', nombre: 'Inicio de sesión', ruta: '#/login', rango: 0 },
    { codigo: 'UI-02', nombre: 'Recuperar contraseña', ruta: '#/recuperar', rango: 0 },
    { codigo: 'UI-03', nombre: 'Trabajo diario', ruta: '#/trabajo', rango: OPERATIVO, menu: 'Operación', clave: 'daily' },
    { codigo: 'UI-04', nombre: 'Clientes (búsqueda y listado)', ruta: '#/clientes', rango: OPERATIVO, menu: 'Operación', clave: 'clients', etiqueta: 'Clientes' },
    { codigo: 'UI-05', nombre: 'Ficha de cliente', ruta: '#/clientes/:id', rango: OPERATIVO },
    { codigo: 'UI-06', nombre: 'Formulario de cliente (alta y edición)', ruta: '#/clientes/nuevo', rango: OPERATIVO },
    { codigo: 'UI-07', nombre: 'Importar CSV', ruta: '#/clientes/importar', rango: OPERATIVO },
    { codigo: 'UI-08', nombre: 'Baja o pausa de suscripción', ruta: '#/clientes/:id/baja-pausa', rango: OPERATIVO },
    { codigo: 'UI-09', nombre: 'Solicitar descuento', ruta: '#/clientes/:id/descuento', rango: OPERATIVO },
    { codigo: 'UI-10', nombre: 'Bandeja de aprobaciones', ruta: '#/aprobaciones', rango: ADMIN, menu: 'Administración', clave: 'approvals', etiqueta: 'Aprobaciones' },
    { codigo: 'UI-11', nombre: 'Facturas (listado)', ruta: '#/facturas', rango: OPERATIVO, menu: 'Operación', clave: 'invoices', etiqueta: 'Facturas' },
    { codigo: 'UI-12', nombre: 'Borrador de factura', ruta: '#/facturas/:id/borrador', rango: OPERATIVO },
    { codigo: 'UI-13', nombre: 'Vista previa y emisión', ruta: '#/facturas/:id/emitir', rango: OPERATIVO },
    { codigo: 'UI-14', nombre: 'Detalle de factura', ruta: '#/facturas/:id', rango: OPERATIVO },
    { codigo: 'UI-15', nombre: 'Rectificar, anular o declarar incobrable', ruta: '#/facturas/:id/operacion', rango: ADMIN },
    { codigo: 'UI-16', nombre: 'Cobros y conciliación', ruta: '#/cobros', rango: OPERATIVO, menu: 'Operación', clave: 'payments' },
    { codigo: 'UI-17', nombre: 'Incidencias', ruta: '#/incidencias', rango: OPERATIVO, menu: 'Operación', clave: 'incidents' },
    { codigo: 'UI-18', nombre: 'Notificaciones', ruta: '#/notificaciones', rango: OPERATIVO },
    { codigo: 'UI-19', nombre: 'Informes', ruta: '#/informes', rango: OPERATIVO, menu: 'Operación', clave: 'reports' },
    { codigo: 'UI-20', nombre: 'Dashboard financiero', ruta: '#/dashboard', rango: ADMIN, menu: 'Administración', clave: 'dashboard' },
    { codigo: 'UI-21', nombre: 'Objetivos y centros de coste', ruta: '#/objetivos', rango: ADMIN, menu: 'Administración', clave: 'objectives' },
    { codigo: 'UI-22', nombre: 'Configuración de alertas', ruta: '#/alertas', rango: ADMIN, menu: 'Administración', clave: 'alerts', etiqueta: 'Alertas' },
    { codigo: 'UI-23', nombre: 'Plantillas de comunicación', ruta: '#/plantillas', rango: ADMIN, menu: 'Administración', clave: 'templates', etiqueta: 'Plantillas' },
    { codigo: 'UI-24', nombre: 'Usuarios y asignación de clientes', ruta: '#/usuarios', rango: ADMIN, menu: 'Administración', clave: 'users', etiqueta: 'Usuarios' },
    { codigo: 'UI-25', nombre: 'Acción masiva', ruta: '#/accion-masiva', rango: ADMIN, menu: 'Administración', clave: 'bulk' },
    { codigo: 'UI-26', nombre: 'Monitorización', ruta: '#/monitorizacion', rango: ADMIN, menu: 'Administración', clave: 'monitor' },
    { codigo: 'UI-27', nombre: 'Registro de auditoría', ruta: '#/auditoria', rango: SUPER, menu: 'Sistema', clave: 'audit', etiqueta: 'Auditoría' },
    { codigo: 'UI-28', nombre: 'Configuración del sistema', ruta: '#/configuracion', rango: SUPER, menu: 'Sistema', clave: 'config', etiqueta: 'Configuración' },
  ]);

  const Permisos = {
    OPERATIVO, ADMIN, SUPER, NOMBRE, OPERACIONES, PANTALLAS,
    /** Lanza ErrorPermiso («Sin permiso…») si el usuario no alcanza el perfil de la operación. */
    comprobar(usuario, operacion) {
      const minimo = OPERACIONES[operacion];
      if (minimo === undefined) throw new Error('Operación sin permiso definido: ' + operacion);
      if (!usuario) throw new ErrorPermiso('inicia sesión');
      if (usuario.rango < minimo) throw new ErrorPermiso('«' + operacion + '» requiere el perfil ' + NOMBRE[minimo]);
      return usuario;
    },
    puede(usuario, operacion) { return !!usuario && usuario.rango >= OPERACIONES[operacion]; },
    /** El operativo solo trabaja con sus clientes asignados; administradores y superadministradores, con todos. */
    comprobarCliente(usuario, cliente) {
      if (!cliente) throw new T.ErrorNegocio('Cliente no encontrado.');
      if (usuario.rango >= ADMIN) return;
      if (cliente.idResponsable !== usuario.id) throw new ErrorPermiso('el cliente ' + cliente.nombreComercial + ' no está asignado a ' + usuario.nombre);
    },
    veCliente(usuario, cliente) { return !!usuario && !!cliente && (usuario.rango >= ADMIN || cliente.idResponsable === usuario.id); },
    pantalla(codigo) { return PANTALLAS.find((p) => p.codigo === codigo) || null; },
    puedeVerPantalla(usuario, codigo) { const p = Permisos.pantalla(codigo); return !!p && (p.rango === 0 || (!!usuario && usuario.rango >= p.rango)); },
  };

  T.Permisos = Permisos;
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
