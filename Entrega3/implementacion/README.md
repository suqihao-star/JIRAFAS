# Implementación opcional · TurbineH (grupo Jirafas)

Aplicación web con las **28 pantallas** de `report/DisenoInterfaz.md` (UI-01 a UI-28). Está hecha sobre las clases del diagrama de clases de la Entrega 2 actualizada y aplica los **ocho patrones** de `report/PatronesDiseno.md`. Toda la documentación está en [`report/ImplementacionOpcional.md`](../report/ImplementacionOpcional.md).

Está escrita en JavaScript sin frameworks ni dependencias. El mismo código funciona en el navegador, donde se abre `index.html` directamente, y en Node.js, donde se ejecutan las pruebas.

## Requisitos
- Para la web, un navegador actual (Chrome, Edge, Firefox o Safari). No hace falta servidor, instalación ni conexión.
- Para las pruebas, Node.js 20 o superior, sin instalar paquetes (`npm install` no es necesario).
- No usa secretos. Stripe, Revolut y el proveedor de correo están simulados.

## Ejecutar la web
Abrir `implementacion/index.html` en el navegador (doble clic o arrastrarlo a la ventana).

Usuarios de demostración, todos con la contraseña **`Turbine2026!`**. En la pantalla de inicio de sesión también hay botones para entrar con cada uno.

| Correo | Perfil | Qué ve |
|---|---|---|
| ana.ruiz@turbineh.com | Usuario operativo | Sus clientes asignados y las pantallas operativas (UI-03 a UI-19, salvo UI-10 y UI-15) |
| marta.gil@turbineh.com | Administrador | Todos los clientes, además de aprobaciones, dashboard, alertas, plantillas, usuarios, acción masiva y monitorización |
| jorge.pena@turbineh.com | Superadministrador | Todo, incluida la auditoría (UI-27) y la configuración (UI-28). Pide doble factor; el código simulado es **123456** |

Otras cuentas de la demostración:
- pedro.lara@turbineh.com está invitado; su enlace de activación es `index.html#/activar/act-pedro`.
- rosa.vidal@turbineh.com está desactivada.

La fecha de la demostración es el **08/12/2026**. Los datos se guardan en el `localStorage` del navegador, en la clave `turbine-implementacion-v3`. Desde el botón de ayuda (?) o el menú del usuario se puede:
- **Avanzar la fecha**: el planificador ejecuta las tareas de cada día (generación mensual el día 1, vencimientos, recordatorios, consulta de pagos, alertas y copia).
- **Restablecer los datos de demostración.**

### Recorrido recomendado
1. **Ana.** En *Trabajo diario* aparecen la factura vencida de Alfa, la incidencia INC-0042 (correo rebotado, abierta por el Observer) y dos cobros sin conciliar.
2. **Clientes → Nuevo cliente.** Con alta el 15/12 y 1.000,00 EUR/mes, la vista previa muestra **548,39 EUR**. Con «sin prorrateo» muestra 0 EUR en diciembre y 1.000 EUR desde enero (PD-08).
3. **Facturas.** El borrador de Solar Norte no se puede emitir porque falta el domicilio fiscal (CU-12 FE-1). El de Hidro Sur se emite con un número correlativo, PDF, auditoría y envío (PD-03).
4. **Cobros.** El pago de 1.500 EUR de Stripe se asocia a F2026-000123. Los 290 EUR que sobran abren una incidencia de cobro.
5. **Marta.** En *Aprobaciones* aprueba la factura retenida de Brisa; no puede aprobar las que pidió ella (BR-12). En *Acción masiva* etiqueta tres clientes y después deshace la acción (PD-07).
6. **Jorge.** En *Configuración* cambia el umbral de descuento; la solicitud de descuento lo usa en el momento (PD-05).

## Ejecutar las pruebas
Desde esta carpeta (`implementacion/`):

```
node --test tests/
```

`npm test` hace lo mismo. Son 42 pruebas: una por patrón, los importes exactos, los permisos, deshacer una acción masiva, los flujos principales de los casos de uso y la separación de capas. La última salida está en `evidencias/resultado_pruebas.txt`, y hay una captura de cada pantalla en `evidencias/web/`.

## Estructura

```
index.html               Carga los scripts en orden y arranca Sistema
css/app.css              Estilos del prototipo (prototipos/web), sin cambios
css/implementacion.css   Estilos añadidos para las pantallas nuevas
src/nucleo.js            Dinero (céntimos enteros), Fecha, ErrorNegocio, ErrorPermiso, registro de clases
src/dominio/             Clases del diagrama de clases y los patrones (no conocen ni la interfaz ni el almacenamiento)
src/almacenamiento/      Almacen (en memoria) y AlmacenLocal (la única clase que usa localStorage); datos de demostración
src/aplicacion/          Fachadas con la comprobación de permisos, Permisos, Planificador y Sistema (raíz de composición)
src/cargar.js            Carga los mismos archivos en Node (lo usan las pruebas)
views/                   Pantallas UI-01 a UI-28: solo pintan y llaman a V.F.<fachada>
tests/                   Pruebas con node:test
evidencias/              Salida de las pruebas y capturas
```

| Archivo | Clases principales | Patrón |
|---|---|---|
| `src/dominio/cobros.js` | `SistemaPagos`, `AdaptadorStripe`, `AdaptadorRevolut`, `ClienteApiStripe`, `ClienteApiRevolut`, `MovimientoCobro`, `Conciliacion` | PD-01 Adapter |
| `src/dominio/comunicaciones.js` | `CanalEmail`, `ClienteApiCorreo`, `CanalEnvio`, `FabricaCanal`, `FabricaCanalEmail`, `FabricaCanalWhatsApp`, `Comunicacion` | PD-02 Adapter, PD-04 Factory Method |
| `src/aplicacion/FachadaFacturacion.js`, `FachadaCobros.js` | `FachadaFacturacion`, `FachadaCobros` | PD-03 Facade |
| `src/dominio/administracion.js` | `ConfiguracionSistema`, `Usuario` y sus perfiles, `SerieFacturacion`, `EventoAuditoria` | PD-05 Singleton |
| `src/dominio/observador.js`, `seguimiento.js` | `SujetoObservable`, `NotificadorUsuarios`, `GestorIncidencias`, `Incidencia`, `Notificacion` | PD-06 Observer |
| `src/dominio/accionesMasivas.js` | `AccionMasiva`, `ReasignarClientes`, `EtiquetarClientes`, `EjecutorAccionesMasivas` | PD-07 Command |
| `src/dominio/suscripciones.js` | `PoliticaPrimerPeriodo`, `ProrrateoEstandar`, `SinProrrateo`, `PrimerMesGratis`, `Suscripcion` | PD-08 Strategy |
| `src/dominio/clientes.js`, `facturacion.js` | `Cliente`, `ImportacionCSV`, `Factura`, `FacturaRectificativa`, `AprobacionFactura`… | Ninguno |
| `src/aplicacion/FachadaClientes.js`, `FachadaSeguimiento.js`, `FachadaAdministracion.js`, `FachadaSesion.js` | Resto de casos de uso | Ninguno (siguen la misma idea de fachada por módulo) |
