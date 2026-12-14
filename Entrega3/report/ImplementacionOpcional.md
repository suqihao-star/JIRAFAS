# Implementación opcional con IA

**Proyecto:** TurbineH (Turbine) · **Grupo:** Jirafas · **Entrega 3**  
**Código:** [`implementacion/`](../implementacion/) · **Instrucciones:** [`implementacion/README.md`](../implementacion/README.md)

La implementación convierte los prototipos en una aplicación que funciona. Tiene las 28 pantallas de [`DisenoInterfaz.md`](DisenoInterfaz.md), las clases del diagrama de clases de la Entrega 2 actualizada y los ocho patrones de [`PatronesDiseno.md`](PatronesDiseno.md). El prototipo de `prototipos/web` no se ha cambiado; sigue siendo el prototipo del que habla el diseño de la interfaz. La implementación reutiliza su hoja de estilos y su aspecto. No sustituye a los artefactos obligatorios.

## 1. Alcance

### 1.1 Arquitectura
La aplicación está escrita en JavaScript sin frameworks ni dependencias y tiene cuatro capas. Cada capa solo usa la que tiene debajo:

| Capa | Carpeta | Qué hace | Qué no hace |
|---|---|---|---|
| Presentación | `views/` | Pinta las pantallas UI-01 a UI-28 y llama a las fachadas (`V.F.clientes`, `V.F.facturacion`, `V.F.cobros`, `V.F.seguimiento`, `V.F.administracion`, `V.F.sesion`) | No calcula importes, no aplica reglas de negocio, no usa `localStorage` ni clases del dominio |
| Aplicación | `src/aplicacion/` | Una fachada por módulo. Comprueba el permiso del perfil (NFR-07), coordina el dominio, registra la auditoría y guarda | No tiene reglas de negocio propias |
| Dominio | `src/dominio/` | Clases del diagrama de clases con sus reglas (BR-xx) y los patrones | No conoce la interfaz ni el almacenamiento |
| Almacenamiento | `src/almacenamiento/` | `Almacen` guarda en memoria y serializa; `AlmacenLocal` es **la única clase que usa `localStorage`** | - |

`Sistema` (`src/aplicacion/Sistema.js`) es la raíz de composición. Crea el almacén, el reloj, los observadores, el ejecutor de acciones masivas, los adaptadores y las fábricas, y los entrega a las fachadas. El navegador y las pruebas en Node cargan los mismos archivos.

**Importes exactos (NFR-06).** La clase `Dinero` (`src/nucleo.js`) guarda céntimos enteros y la moneda. Las proporciones y los porcentajes se calculan con enteros (`BigInt`) y se redondean a 2 decimales, con la mitad hacia arriba. No hay `parseFloat` ni `toFixed` en el código, y una prueba lo comprueba.

**Permisos (NFR-07).** `Permisos.js` define, para cada operación y cada pantalla, el perfil mínimo: Usuario operativo, Administrador o Superadministrador. Cada método de las fachadas lo comprueba antes de hacer nada y, si no se cumple, lanza `ErrorPermiso` con el mensaje «Sin permiso…». El menú se construye a partir de la misma tabla, y el operativo solo ve y modifica sus clientes asignados. El Planificador del sistema, que ejecuta las tareas diarias (generación mensual, vencimientos, recordatorios, consulta de pagos, alertas y copia), actúa como actor «sistema».

### 1.2 Patrones implementados
Los ocho patrones usan las mismas clases y roles que `PatronesDiseno.md`.

| ID | Patrón | Rol | Clase | Archivo |
|---|---|---|---|---|
| PD-01 | Adapter (pagos) | Target | `SistemaPagos` | `src/dominio/cobros.js` |
| | | Adapter | `AdaptadorStripe`, `AdaptadorRevolut` | `src/dominio/cobros.js` |
| | | Adaptee (API simulada) | `ClienteApiStripe` (céntimos, segundos), `ClienteApiRevolut` (texto, ISO) | `src/dominio/cobros.js` |
| | | Client | `FachadaCobros.consultarPagos()` recibe `MovimientoCobro` | `src/aplicacion/FachadaCobros.js` |
| PD-02 | Adapter (correo) | Target | `CanalEnvio` | `src/dominio/comunicaciones.js` |
| | | Adapter | `CanalEmail` (`enviar`, `procesarAviso`) | `src/dominio/comunicaciones.js` |
| | | Adaptee (API simulada) | `ClienteApiCorreo` | `src/dominio/comunicaciones.js` |
| PD-03 | Facade | Facade | `FachadaFacturacion` (`emitirFactura`, `generarRecurrentes`…), `FachadaCobros` (`asociar`, `revertirConciliacion`…) | `src/aplicacion/FachadaFacturacion.js`, `FachadaCobros.js` |
| | | Subsistema | `Factura`, `SerieFacturacion`, `AprobacionFactura`, `Comunicacion`, `EventoAuditoria`, `MovimientoCobro`, `Conciliacion` | `src/dominio/` |
| PD-04 | Factory Method | Creator / ConcreteCreator | `FabricaCanal` / `FabricaCanalEmail`, `FabricaCanalWhatsApp` | `src/dominio/comunicaciones.js` |
| | | Product / ConcreteProduct | `CanalEnvio` / `CanalEmail`, `CanalWhatsApp` | `src/dominio/comunicaciones.js` |
| | | Client | `Comunicacion.enviar()` (usa la fábrica asignada) | `src/dominio/comunicaciones.js` |
| PD-05 | Singleton | Singleton | `ConfiguracionSistema.obtenerInstancia()` (el constructor directo lanza un error) | `src/dominio/administracion.js` |
| PD-06 | Observer | Subject | `SujetoObservable` | `src/dominio/observador.js` |
| | | ConcreteSubject | `Comunicacion` (entregada, rebotada…), `Comentario` (menciones) | `src/dominio/comunicaciones.js`, `seguimiento.js` |
| | | Observer / ConcreteObserver | `ObservadorEvento` / `NotificadorUsuarios`, `GestorIncidencias` | `src/dominio/observador.js`, `seguimiento.js` |
| PD-07 | Command | Command (abstracta) | `AccionMasiva` (`confirmar`, `revertir`, `mostrarAlcance`) | `src/dominio/accionesMasivas.js` |
| | | ConcreteCommand | `ReasignarClientes`, `EtiquetarClientes` | `src/dominio/accionesMasivas.js` |
| | | Invoker | `EjecutorAccionesMasivas` (`ejecutar` todo o nada, `deshacer`) | `src/dominio/accionesMasivas.js` |
| | | Receiver | `Cliente` | `src/dominio/clientes.js` |
| PD-08 | Strategy | Strategy | `PoliticaPrimerPeriodo` | `src/dominio/suscripciones.js` |
| | | ConcreteStrategy | `ProrrateoEstandar`, `SinProrrateo`, `PrimerMesGratis` | `src/dominio/suscripciones.js` |
| | | Context | `Suscripcion` (`calcularProrrateo`, `asignarPolitica`) | `src/dominio/suscripciones.js` |

### 1.3 Casos de uso y pantallas implementados

| Pantalla | Nombre | Casos de uso | Perfil mínimo |
|---|---|---|---|
| UI-01 | Inicio de sesión | CU-30 (doble factor, bloqueo tras 5 intentos, activación de invitados) | - |
| UI-02 | Recuperar contraseña | CU-30 FA (enlace simulado, nueva contraseña) | - |
| UI-03 | Trabajo diario | CU-29 | Operativo |
| UI-04 | Clientes (búsqueda y listado) | CU-15, filtros guardados y favoritos | Operativo |
| UI-05 | Ficha de cliente | CU-01, CU-04 (contactos, tareas), CU-06 (revisión de tarifa) | Operativo |
| UI-06 | Formulario de cliente (alta y edición) | CU-01 (FA-2 sin datos fiscales, FA-4 excepción comercial, vista previa del prorrateo) | Operativo |
| UI-07 | Importar CSV | CU-03 (validación, duplicados, corrección y exclusión de filas) | Operativo |
| UI-08 | Baja o pausa de suscripción | CU-05 | Operativo |
| UI-09 | Solicitar descuento | CU-07 | Operativo |
| UI-10 | Bandeja de aprobaciones | CU-08, CU-09, CU-13, CU-06, CU-01 FA-4, CU-32 FA-2 | Administrador |
| UI-11 | Facturas (listado) | CU-15, exportación CSV | Operativo |
| UI-12 | Borrador de factura | CU-10 | Operativo |
| UI-13 | Vista previa y emisión | CU-12 (retención por importe alto o vencimiento, FE-1 sin datos fiscales) | Operativo |
| UI-14 | Detalle de factura | CU-18, CU-21, documento PDF simulado, reversión de conciliación | Operativo |
| UI-15 | Rectificar, anular o declarar incobrable | CU-14 | Administrador |
| UI-16 | Cobros y conciliación | CU-16, CU-17 (automática por referencia, manual, diferencias, reversión) | Operativo |
| UI-17 | Incidencias | CU-25, CU-19 (corregir el destinatario y reenviar) | Operativo |
| UI-18 | Notificaciones | CU-23 | Operativo |
| UI-19 | Informes | CU-26 | Operativo |
| UI-20 | Dashboard financiero | CU-27 | Administrador |
| UI-21 | Objetivos y centros de coste | CU-28 | Administrador |
| UI-22 | Configuración de alertas | CU-24 | Administrador |
| UI-23 | Plantillas de comunicación | CU-22 (versiones y vista previa) | Administrador |
| UI-24 | Usuarios y asignación de clientes | CU-31 | Administrador |
| UI-25 | Acción masiva | CU-32 (confirmación del alcance, aprobación de alto impacto, deshacer) | Administrador |
| UI-26 | Monitorización | CU-33, simulador de integraciones (rebotes, caída del proveedor de correo, copia de seguridad) | Administrador |
| UI-27 | Registro de auditoría | CU-34 (filtros y exportación) | Superadministrador |
| UI-28 | Configuración del sistema | CU-35, CU-36 (parámetros de recordatorios; funciones inteligentes como interruptor) | Superadministrador |

El Planificador ejecuta CU-11 (generación de facturas recurrentes) y CU-20 (flujo de recordatorios e impago) al avanzar la fecha de la demostración. La generación mensual también se puede lanzar desde UI-26.

Los datos de demostración reproducen los bocetos, con fecha 08/12/2026:
- Alfa Renovables con «sin prorrateo» aprobado: octubre no se factura.
- La factura F2026-000123 vencida y con el aviso rebotado, que abre INC-0042 a través del Observer.
- La factura retenida de Brisa.
- El borrador de Solar Norte sin domicilio fiscal.
- La excepción «primer mes gratis» de Bruma pendiente de aprobación.
- Un pago de Stripe sin referencia y un pago de Revolut con una referencia ambigua.


Las exclusiones se encuentran en el apartado 5.

## 2. Código e instrucciones de ejecución
- **Código:** carpeta [`implementacion/`](../implementacion/). La estructura de carpetas y el archivo de cada clase están en su [README](../implementacion/README.md).
- **Dependencias:** ninguna. Para la web basta un navegador actual. Para las pruebas hace falta Node.js 20 o superior, y no hay que instalar paquetes.
- **Configuración:** ninguna. No hay secretos: Stripe, Revolut y el proveedor de correo son clases simuladas con el formato de datos de cada proveedor.

**Ejecutar la web.** Abrir `implementacion/index.html` en el navegador, sin servidor. Para entrar:
- Cuentas: ana.ruiz@turbineh.com (Usuario operativo), marta.gil@turbineh.com (Administrador) y jorge.pena@turbineh.com (Superadministrador, con el código de doble factor simulado `123456`).
- La contraseña es `Turbine2026!` para las tres.
- La pantalla de inicio tiene botones para entrar directamente con cada cuenta.

Los cambios se guardan en el `localStorage` del navegador. Desde la ayuda (?) se puede avanzar la fecha o restablecer los datos.

**Ejecutar las pruebas.** Desde `implementacion/`:

```
node --test
```

`npm test` hace lo mismo.

## 3. Uso de herramientas de IA
- **Herramienta:** Claude Code (modelo Claude Opus), un asistente de programación que trabaja sobre los archivos del repositorio en local, sin subir nada a GitHub.
- **Tareas delegadas:**
  - Leer los borradores del grupo (diagrama de clases y secuencias de la Entrega 2 actualizada, `PatronesDiseno.md`, casos de uso y requisitos).
  - Escribir el dominio, las fachadas y el almacenamiento a partir del prototipo `prototipos/web`, separando las capas.
  - Adaptar las 28 pantallas para que solo usen las fachadas.
  - Escribir las pruebas con `node:test`.
  - Hacer las capturas de `implementacion/evidencias/web/` con Chrome sin interfaz.
  - Redactar este documento y el README.
- **Indicaciones que dio el grupo:**
  - Nombres de clase del diagrama de clases y roles de `PatronesDiseno.md`.
  - Capas separadas, con un único punto de acceso a `localStorage`.
  - Importes en céntimos enteros, con los casos de 548,39 EUR, 32,26 EUR, «sin prorrateo» y «primer mes gratis».
  - Permisos comprobados en las fachadas con el error «Sin permiso».
  - Los códigos y nombres de pantalla de `DisenoInterfaz.md`.
  - Si hay conflicto, mandan los documentos de las Entregas 1 y 2.
  - No modificar `prototipos/web`, `entrega2/`, los diagramas ni el resto de `report/`.
- **Comprobaciones hechas durante el desarrollo:**
  - La batería de pruebas (apartado 4).
  - Un recorrido automático de las 30 rutas con los tres perfiles, sin errores de JavaScript.
  - Flujos completos a través de la interfaz: alta con vista previa, emisión bloqueada y emitida, conciliación, aprobación, y acción masiva con deshacer.
  - Las correcciones que salieron de esas comprobaciones están en el apartado 5.

**Revisión humana:** el grupo reviso el codigo y este documento antes de entregarlos. Se ejecutaron las pruebas, se recorrieron las pantallas dentro de la implementacion con los distintos perfiles. Se comparó con el diagrama de clases.

## 4. Coherencia y validación
La salida completa de la última ejecución está en [`implementacion/evidencias/resultado_pruebas.txt`](../implementacion/evidencias/resultado_pruebas.txt): **42 pruebas, 42 correctas y 0 fallos**. Hay una captura de cada pantalla, en el estado que la explica, en [`implementacion/evidencias/web/`](../implementacion/evidencias/web/) (de `UI-01_…png` a `UI-28_…png`). También hay una captura de la pantalla de permiso denegado para el operativo.

| Caso de uso / requisito | Evidencia de ejecución o prueba | Resultado | Limitaciones |
|---|---|---|---|
| NFR-06 importes (CU-01 FA-4, CU-11) | `tests/dinero.test.js`: 0,1 + 0,2 = 0,30 exacto; alta 15/12 -> **548,39 EUR**; alta 31/12 -> **32,26 EUR**; «sin prorrateo» 0 EUR y 1.000 EUR desde el mes siguiente; «primer mes gratis» no cobra la primera mensualidad; vista previa del alta; captura UI-06 | Correcto | - |
| PD-01 a PD-08 | `tests/patrones.test.js`: una prueba por patrón con las clases y roles de la tabla 1.2 | Correcto | APIs externas simuladas |
| NFR-07 permisos | `tests/permisos.test.js`: el operativo recibe «Sin permiso» al cambiar la configuración; sin sesión no se accede; el operativo solo ve sus clientes; menú por perfil; BR-12; escalado al Superadministrador (CU-09) | Correcto | Sin más medidas de seguridad, como se indicó |
| CU-32 acción masiva | `tests/accionesMasivas.test.js`: deshacer el etiquetado y la reasignación; confirmar escribiendo el número de afectados; FA-2 aprobación de alto impacto por otra persona; FE-3 todo o nada; captura UI-25 | Correcto | - |
| CU-30 | `tests/permisos.test.js`: dominio corporativo, mensaje genérico, bloqueo tras 5 intentos, doble factor | Correcto | Correo de recuperación y código de doble factor simulados |
| CU-10, CU-12, CU-13 | `tests/casosUso.test.js` y `patrones.test.js` (PD-03): numeración correlativa sin huecos, reintento sin duplicar, FE-1 sin datos fiscales no consume número, retención por importe alto y aprobación por otra persona; capturas UI-12, UI-13 y UI-10 | Correcto | PDF simulado (documento de texto imprimible) |
| CU-11, CU-05 | `tests/casosUso.test.js`: la generación no duplica (FA-3), respeta pausas (FA-1) y bajas (BR-14); el Planificador genera al avanzar la fecha y activa los inicios futuros | Correcto | Planificador manual (al avanzar la fecha), no programado |
| CU-16, CU-17 | `tests/casosUso.test.js` y `patrones.test.js` (PD-01): conciliación automática por referencia, FE-1 no se asigna de más, diferencia que abre incidencia, reversión sin borrar; captura UI-16 | Correcto | - |
| CU-19, CU-25 | `tests/patrones.test.js` (PD-06): un rebote notifica y abre una sola incidencia por factura; las menciones avisan; captura UI-17 | Correcto | - |
| CU-03 | `tests/casosUso.test.js`: filas válidas, con error y duplicadas; no se confirma con errores; alta tras excluir filas; captura UI-07 | Correcto | - |
| Separación de capas | `tests/arquitectura.test.js`: las vistas no usan `localStorage`, el dominio, el almacén ni el contexto; `localStorage` solo aparece en `Almacen.js`; el dominio no conoce la interfaz | Correcto | Comprobación estática del código fuente |
| Resto de pantallas (CU-04, 06–09, 14, 15, 18, 20–24, 26–29, 31, 33–35) | Recorrido automático de todas las rutas con los tres perfiles, sin errores; capturas UI-01 a UI-28 | Funcionan con los datos de demostración | Sin pruebas unitarias propias |

## 5. Desviaciones del diseño y limitaciones

**Exclusiones:**
- **Integraciones reales.** Stripe, Revolut, el proveedor de correo y WhatsApp están simulados (`ClienteApiStripe`, `ClienteApiRevolut`, `ClienteApiCorreo`, `CanalWhatsApp`). No se envía ni se cobra nada. En UI-26 se pueden provocar rebotes y la caída del proveedor de correo.
- **CU-37** (consultar datos y operar por API) no se implementa, porque no hay servidor.
- **CU-36:** las funciones inteligentes solo tienen el interruptor de configuración (desactivadas por defecto). Los parámetros de recordatorios sí se aplican.
- **Persistencia y concurrencia.** Los datos se guardan en el `localStorage` de un navegador, sin base de datos ni varios usuarios a la vez. La copia de seguridad es simulada.
- **Seguridad.** Solo se comprueban los permisos por perfil en las fachadas (NFR-07). Las contraseñas se guardan resumidas de forma sencilla y el doble factor usa un código fijo. No hay cifrado, sesiones de servidor ni otras medidas, como se indicó.
- **Documentos.** El PDF de la factura y los informes son documentos de texto con vista de impresión, no PDF binarios.
- **Planificador.** Las tareas diarias se ejecutan al avanzar la fecha de la demostración (la generación mensual, también desde UI-26), no con un temporizador real.

**Desviaciones y decisiones:**
- **Fachadas añadidas.** Además de `FachadaFacturacion` y `FachadaCobros` (PD-03), hay `FachadaClientes`, `FachadaSeguimiento`, `FachadaAdministracion` y `FachadaSesion`. Así las vistas tienen un solo punto de entrada por módulo y los permisos se comprueban en un único sitio. No se presentan como aplicaciones adicionales del patrón.
- **Clases técnicas** que no están en el diagrama de clases:
  - `Dinero`, `Fecha`, `ErrorNegocio` y `ErrorPermiso` en `src/nucleo.js`.
  - `Almacen` y `AlmacenLocal`.
  - `Reloj`, `ResultadoOperacion`, `Planificador` y `Sistema`.
  - Son infraestructura y no cambian el modelo.
- **Primer periodo de un alta posterior a la generación.** Si el alta se hace después de la generación del día 1, el primer periodo se factura en la generación del mes siguiente, junto a esa mensualidad. Ejemplo: Bruma, con alta el 15/12, recibe en enero 548,39 EUR de diciembre y 1.000 EUR de enero. Con «sin prorrateo» o «primer mes gratis», ese primer periodo no se factura.
- **Correcciones hechas al revisar con las pruebas:**
  - No se facturaba el primer periodo de un alta posterior a la generación mensual.
  - Se facturaba una suscripción antes de su fecha de inicio.
  - `guardarConfiguracion` no aceptaba cambios parciales.
  - Los datos de demostración daban por pagada una factura de Mareas que debía estar pendiente.
  - Dos cálculos de la interfaz (barras del dashboard y caducidad de informes) se han pasado a la fachada.
- **Nombres de algunas operaciones.** Las clases hacen los mismos pasos y en el mismo orden que las secuencias SEC_03 a SEC_06 de la Entrega 2 actualizada y que los diagramas de PD-01, PD-03, PD-05, PD-06 y PD-07, pero algunas operaciones tienen otro nombre en el código o estan dentro de otra:
  - `verMovimientosPendientes()` y `seleccionarMovimiento()` son `listarMovimientos()` y `obtenerMovimiento()` en `FachadaCobros`.
  - `conciliarPago()` es `_conciliar()`; `buscarFacturaPorReferencia()` y `registrarDiferenciaPendiente()` son `_buscarFacturaPorReferencia()` y `_registrarDiferenciaPendiente()`.
  - `comprobarAsignacion()`, `filtrarPorAmbitoAutorizado()` y `validarImportes()` se hacen dentro de `asociar()` y `_puedeVer()`; `descartar()` está dentro de `notificarCobro()`.
  - `comprobarAutorizacion()` se hace al principio de `emitirFactura()`; `emitirMensualidad()` y `confirmarEmision()` son `_emitir()` y `emitirFactura()`.
  - `buscarDescuentoVigente()` está dentro de `_crearMensualidad()`.
  - `ejecutarTarea(CONSULTA_PAGOS)` es `Planificador.ejecutarTareasDelDia()`, que llama a `FachadaCobros.consultarPagos()`.
  - `modificarConfiguracion()` es `FachadaAdministracion.guardarConfiguracion()`, y `NotificadorUsuarios.destinatarios()` está dentro de `actualizar()`.
  - `EjecutorAccionesMasivas.revertir(a)` es `deshacer()`.    
