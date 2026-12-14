# Diseño de la interfaz gráfica
**Equipo:** Jirafas · **Versión:** 1.0 (Entrega 3)

## 1. Contexto de uso
**Actores que usan la interfaz.** Son los tres perfiles de usuario de la Entrega 1 (UR-01, FR-07), con herencia de permisos: el Administrador puede hacer todo lo del Usuario operativo y el Superadministrador todo lo del Administrador.

| Actor | Objetivos principales en la interfaz | Pantallas propias |
|---|---|---|
| Usuario operativo | Gestionar sus clientes asignados, preparar y emitir facturas, seguir cobros, conciliar pagos, atender rebotes e incidencias y solicitar descuentos (UR-02, UR-03, UR-10, UR-12, UR-14) | UI-01 a UI-09, UI-11 a UI-14, UI-16 a UI-19 |
| Administrador | Además, decidir aprobaciones, rectificar facturas, consultar el dashboard, gestionar plantillas, alertas, objetivos, usuarios y acciones masivas (UR-04, UR-05, UR-06, UR-08, UR-13, UR-15) | Además, UI-10, UI-15, UI-20 a UI-26 |
| Superadministrador | Además, resolver escalados, configurar facturación, tarifas y recordatorios y consultar la auditoría (UR-13, NFR-09) | Además, UI-27 y UI-28 |

Los actores que no son personas (Planificador del sistema, Sistema de pagos, Proveedor de correo y Sistema externo) no usan pantallas: actúan a través de la API REST y de los adaptadores de la arquitectura. Por eso CU-11, CU-16, CU-18, CU-20 y CU-37 no tienen pantalla propia. Sus resultados sí se ven en la interfaz: monitorización (UI-26), movimientos pendientes (UI-16), comunicaciones e incidencias (UI-14, UI-17), y el contrato de interfaz de la sección 6.

**Dispositivos y entorno.** Aplicación web responsive para ordenador, tablet y móvil, en navegadores de escritorio, Android e iOS (NFR-04), que consume la API REST de la arquitectura de la Entrega 2. El uso principal es en la oficina, con ordenador y sesiones de trabajo diarias; el móvil se usa para consultas rápidas y avisos (por ejemplo UI-03 en su versión móvil). El acceso es solo con cuenta corporativa y sin autorregistro (FR-06).

**Requisitos de interfaz que condicionan el diseño.**
- NFR-01: alta de cliente estándar, factura normal y comprobación de cobros en menos de un minuto.
- NFR-02: información frecuente en el menor número de clics; por eso se entra a UI-03 (FR-50) y hay buscador global en todas las pantallas (UR-07).
- NFR-03: interfaz limpia y consistente, errores que dicen qué falta, estados con etiqueta clara y confirmaciones solo donde aportan seguridad.
- NFR-05: identidad visual de TurbineH. Los bocetos usan un marcador de logotipo y escala de grises; los colores definitivos se aplicarán con la guía corporativa.
- NFR-19: uso con teclado, zoom, contraste y etiquetas.

**Bocetos.** Están en PNG en `prototipos/`, y su fuente editable es el HTML de `prototipos/fuentes/`. Se muestran en escala de grises y sin los colores ni el logotipo definitivos (NFR-05). Los círculos rojos numerados de cada boceto corresponden a la fila con el mismo número en la tabla de elementos de la pantalla (sección 4). Los datos que aparecen (clientes, importes, nombres) son de ejemplo.

## 2. Catálogo de pantallas
| ID | Pantalla | Actor | Caso(s) de uso | Objetivo | Boceto |
|---|---|---|---|---|---|
| UI-01 | Inicio de sesión | Todos los perfiles | CU-30 | Acceder a la plataforma con la cuenta corporativa. | [UI-01.png](../prototipos/UI-01.png) |
| UI-02 | Recuperar contraseña | Todos los perfiles | CU-30 FA-1, FE-4 | Restablecer la contraseña de forma segura. | [UI-02.png](../prototipos/UI-02.png) |
| UI-03 | Trabajo diario | Usuario operativo, Administrador, Superadministrador | CU-29 | Ver de un vistazo los asuntos que requieren atención y abrir cada uno con un clic. | [UI-03.png](../prototipos/UI-03.png) y [móvil](../prototipos/UI-03_movil.png) |
| UI-04 | Clientes (búsqueda y listado) | Usuario operativo, Administrador | CU-15, CU-01 FA-3, CU-32 (selección) | Localizar clientes autorizados, filtrarlos y acceder a su ficha o a acciones sobre varios. | [UI-04.png](../prototipos/UI-04.png) |
| UI-05 | Ficha de cliente | Usuario operativo (clientes asignados), Administrador | CU-01 FA-1, FA-2, FA-3; CU-04; CU-05; CU-07; CU-25 | Consultar y mantener toda la información del cliente y lanzar las operaciones que parten de él. | [UI-05.png](../prototipos/UI-05.png) |
| UI-06 | Formulario de cliente (alta y edición) | Usuario operativo, Administrador | CU-01 | Registrar o modificar los datos fiscales, comerciales y de contacto de un cliente. | [UI-06.png](../prototipos/UI-06.png) |
| UI-07 | Importar CSV | Usuario operativo, Administrador | CU-03 | Cargar muchos clientes a la vez revisando los errores antes de confirmar. | [UI-07.png](../prototipos/UI-07.png) |
| UI-08 | Baja o pausa de suscripción | Usuario operativo (clientes asignados), Administrador | CU-05 | Dejar la suscripción en pausa o de baja con su fecha y motivo. | [UI-08.png](../prototipos/UI-08.png) |
| UI-09 | Solicitar descuento | Usuario operativo (clientes asignados), Administrador | CU-07 | Pedir un descuento para el cliente, que queda pendiente de aprobación. | [UI-09.png](../prototipos/UI-09.png) |
| UI-10 | Bandeja de aprobaciones | Administrador, Superadministrador | CU-06, CU-08, CU-09, CU-13, CU-14 FA-3 | Revisar y decidir las solicitudes que necesitan aprobación humana, con el motivo siempre visible. | [UI-10.png](../prototipos/UI-10.png) |
| UI-11 | Facturas (listado) | Usuario operativo, Administrador | CU-15, CU-10 | Localizar facturas por estado, cliente y fecha, y descargar su PDF. | [UI-11.png](../prototipos/UI-11.png) |
| UI-12 | Borrador de factura | Usuario operativo (clientes asignados), Administrador | CU-10 | Preparar una factura puntual con sus líneas antes de emitirla. | [UI-12.png](../prototipos/UI-12.png) |
| UI-13 | Vista previa y emisión | Usuario operativo (clientes asignados), Administrador | CU-12, CU-13 | Revisar la factura tal como se emitirá y confirmar la emisión. | [UI-13.png](../prototipos/UI-13.png) |
| UI-14 | Detalle de factura | Usuario operativo (clientes asignados), Administrador | CU-15 FA-2, CU-18 FA-1, CU-21, CU-14, CU-25 | Consultar una factura emitida, su envío, su cobro y actuar sobre ella sin modificarla. | [UI-14.png](../prototipos/UI-14.png) |
| UI-15 | Rectificar, anular o declarar incobrable | Administrador, Superadministrador | CU-14 | Corregir o cerrar una factura emitida sin borrar su histórico. | [UI-15.png](../prototipos/UI-15.png) |
| UI-16 | Cobros y conciliación | Usuario operativo (clientes asignados), Administrador | CU-17, CU-16 FA-2 | Asociar los cobros recibidos a sus facturas y deshacer asociaciones erróneas. | [UI-16.png](../prototipos/UI-16.png) |
| UI-17 | Incidencias | Usuario operativo (clientes asignados), Administrador | CU-25, CU-19 | Registrar, seguir y resolver incidencias; en las de entrega, corregir el contacto y reenviar. | [UI-17.png](../prototipos/UI-17.png) |
| UI-18 | Notificaciones | Todos los perfiles | CU-23 | Atender los avisos y elegir por qué canal se reciben. | [UI-18.png](../prototipos/UI-18.png) |
| UI-19 | Informes | Usuario operativo (su ámbito), Administrador (global) | CU-26 | Obtener informes de facturación y cobros filtrados y exportarlos. | [UI-19.png](../prototipos/UI-19.png) |
| UI-20 | Dashboard financiero | Administrador, Superadministrador | CU-27 | Ver las cifras de facturación y cobro y el detalle que compone cada una. | [UI-20.png](../prototipos/UI-20.png) |
| UI-21 | Objetivos y centros de coste | Administrador, Superadministrador | CU-28 | Mantener objetivos informativos y las categorías que se usan en los informes. | [UI-21.png](../prototipos/UI-21.png) |
| UI-22 | Configuración de alertas | Administrador, Superadministrador | CU-24 | Definir reglas cerradas que generen avisos de cobro o seguimiento. | [UI-22.png](../prototipos/UI-22.png) |
| UI-23 | Plantillas de comunicación | Administrador, Superadministrador | CU-22 | Mantener los correos de factura y recordatorios con variables, idiomas y versiones. | [UI-23.png](../prototipos/UI-23.png) |
| UI-24 | Usuarios y asignación de clientes | Administrador con permiso, Superadministrador | CU-31 | Invitar usuarios, asignarles rol y clientes y desactivarlos sin perder su rastro. | [UI-24.png](../prototipos/UI-24.png) |
| UI-25 | Acción masiva | Administrador, Superadministrador | CU-32 | Aplicar la misma operación a varios clientes sabiendo exactamente a cuántos afecta. | [UI-25.png](../prototipos/UI-25.png) |
| UI-26 | Monitorización | Administrador, Superadministrador | CU-33 | Comprobar el estado de las tareas automáticas, la cola de correos, las integraciones y las copias. | [UI-26.png](../prototipos/UI-26.png) |
| UI-27 | Registro de auditoría | Superadministrador | CU-34 | Saber quién hizo qué y cuándo, con los valores anteriores y nuevos. | [UI-27.png](../prototipos/UI-27.png) |
| UI-28 | Configuración del sistema | Superadministrador | CU-35, CU-36 | Mantener los parámetros de facturación, tarifas, recordatorios y funciones inteligentes. | [UI-28.png](../prototipos/UI-28.png) |

**Casos de uso sin pantalla propia.** CU-11 (generar facturas recurrentes) y CU-20 (recordatorios e impago) los ejecuta el Planificador; su estado se ve en UI-26 y sus efectos en UI-03, UI-11 y UI-14. CU-16 (registrar movimiento de cobro) lo inicia el Sistema de pagos; los cobros sin referencia clara (FA-2) aparecen en UI-16. CU-18 (enviar comunicación) lo invocan otros casos de uso; el historial y el reenvío están en UI-14 y UI-17. CU-37 (API) lo usa un sistema externo; se documenta en el contrato de la sección 6.

## 3. Modelo de navegación
El menú lateral es igual en todas las pantallas y solo muestra las opciones del rol del usuario. La barra superior tiene siempre el buscador global (UR-07), el botón de ayuda, el botón «Avisos» con el número de avisos sin leer (UI-18), el nombre y el rol del usuario y el botón «Cerrar sesión». Los diálogos (UI-08, UI-09, UI-15, UI-25) se abren sobre la pantalla de origen y vuelven a ella al confirmar o cancelar. El control de permisos se hace siempre en el servidor (NFR-07): una ruta no permitida para el rol muestra «Sin permiso» y vuelve a UI-03.

El modelo se divide en cuatro diagramas de estados para que se pueda leer. En ellos, la notación `acción [condición] / respuesta` indica la acción del usuario, la condición que decide el destino y la respuesta visible.

**Acceso y menú según el rol** ([fuente](../sources/navegacion_general.puml))

![Acceso y menú según el rol](../diagrams/navegacion_general.svg)

**Clientes, suscripciones y acciones masivas** ([fuente](../sources/navegacion_clientes.puml))

![Clientes, suscripciones y acciones masivas](../diagrams/navegacion_clientes.svg)

**Facturas, emisión y operaciones sobre una factura** ([fuente](../sources/navegacion_facturacion.puml))

![Facturas, emisión y operaciones sobre una factura](../diagrams/navegacion_facturacion.svg)

**Aprobaciones, cobros e incidencias** ([fuente](../sources/navegacion_aprobaciones_cobros.puml))

![Aprobaciones, cobros e incidencias](../diagrams/navegacion_aprobaciones_cobros.svg)

## 4. Especificación de pantallas
Se especifican todas las pantallas del catálogo. En la tabla de elementos, el número entre paréntesis es el del círculo rojo del boceto.

### UI-01. Inicio de sesión
- Actor(es): Todos los perfiles
- Requisitos y casos de uso: CU-30 (flujo principal, FA-2, FE-1, FE-2, FE-3); FR-06, UR-11, NFR-08, NFR-09, NFR-17
- Acceso: Entrada a la aplicación; también al caducar la sesión o al cerrar sesión.
- Objetivo: Acceder a la plataforma con la cuenta corporativa.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-01.html))

![UI-01 Inicio de sesión](../prototipos/UI-01.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Correo corporativo | Correo del usuario (dominio corporativo autorizado) | Campo de texto, obligatorio | Si el formato no es válido, se marca el campo y se indica el formato esperado |
| (2) Contraseña | Contraseña (oculta) | Campo de contraseña, obligatorio | No se muestra nunca en claro |
| (3) Botón «Entrar» | Correo y contraseña | Valida dominio, credenciales y cuenta activa; crea la sesión y abre UI-03 | Indicador de carga mientras se valida |
| (4) Enlace «He olvidado mi contraseña» | Ninguno | Abre UI-02 | Siempre visible |
| (5) Código de verificación | Código del segundo factor | Solo aparece si el usuario tiene activado el doble factor (FA-2) | Código incorrecto: «El código no es válido» |
| (6) Zona de mensajes | Mensaje de error | Muestra el resultado de la validación | Mensaje genérico que no revela si el correo existe |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Se crea la sesión segura | UI-03 Trabajo diario (CU-29) |
| Error relevante: credenciales incorrectas (FE-1) | Mensaje genérico e intentos restantes | Permanece en UI-01 para reintentar |
| Error relevante: cuenta desactivada o dominio no autorizado (FE-2) | «Esta cuenta no tiene acceso. Contacte con un administrador.» | Permanece en UI-01 |
| Error relevante: demasiados intentos (FE-3) | «Acceso bloqueado temporalmente hasta las HH:MM»; el intento queda registrado | Permanece en UI-01; puede usar UI-02 |
| Cancelación, si procede | No aplica | No aplica |

### UI-02. Recuperar contraseña
- Actor(es): Todos los perfiles
- Requisitos y casos de uso: CU-30 FA-1 y FE-4; FR-06, UR-11, NFR-08, NFR-17, A-03
- Acceso: Desde UI-01 con «He olvidado mi contraseña» (paso A) o desde el enlace temporal recibido por correo (paso B).
- Objetivo: Restablecer la contraseña de forma segura.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-02.html))

![UI-02 Recuperar contraseña](../prototipos/UI-02.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Correo corporativo | Correo del usuario | Campo obligatorio | Formato de correo |
| (2) Botón «Enviar enlace» | Correo | Solicita el enlace temporal | Siempre muestra el mismo mensaje, exista o no la cuenta |
| (3) Mensaje de confirmación | Texto informativo | Indica que el enlace caduca en 1 hora (A-03) | Visible tras enviar |
| (4) Nueva contraseña y repetición | Contraseña nueva | Campos obligatorios | Requisitos de longitud y coincidencia, marcados en el campo |
| (5) Botón «Guardar contraseña» | Contraseña nueva | Guarda, invalida el enlace y las sesiones anteriores; vuelve a UI-01 | Mensaje «Contraseña actualizada» |
| (6) Enlace «Volver al inicio de sesión» | Ninguno | Vuelve a UI-01 | Siempre visible |
| (7) Zona de mensajes | Errores del enlace | Informa si el enlace ha caducado o ya se usó | Ofrece solicitar un enlace nuevo |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Contraseña actualizada. Inicia sesión con la nueva contraseña.» | UI-01 |
| Error relevante: enlace caducado o usado (FE-4) | Mensaje de enlace caducado y botón para pedir otro | Paso A de UI-02 |
| Error relevante: contraseñas no coinciden | Error junto al campo | Permanece en el paso B |
| Cancelación, si procede | No se cambia nada | UI-01 |

### UI-03. Trabajo diario
- Actor(es): Usuario operativo, Administrador, Superadministrador
- Requisitos y casos de uso: CU-29 (flujo principal, FA-1, FA-2, FE-1, FE-2, FE-3); FR-50, UR-14, NFR-01, NFR-02, NFR-12
- Acceso: Pantalla inicial tras iniciar sesión (UI-01) y opción «Trabajo diario» del menú lateral.
- Objetivo: Ver de un vistazo los asuntos que requieren atención y abrir cada uno con un clic.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-03.html))

![UI-03 Trabajo diario](../prototipos/UI-03.png)

Versión móvil ([fuente editable](../prototipos/fuentes/UI-03_movil.html)):

<img src="../prototipos/UI-03_movil.png" alt="UI-03 versión móvil" width="300">

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Bloque «Facturas que vencen pronto o vencidas» | Número, cliente, vencimiento y estado | Lista de facturas del ámbito del usuario | Estados con etiqueta de texto, no solo color |
| (2) Bloque «Pagos pendientes de conciliar» | Fecha, fuente, importe, referencia | «Conciliar» abre UI-16 con el movimiento seleccionado | Contador en el título |
| (3) Bloque «Problemas de entrega» | Comunicación, cliente, resultado | «Ver incidencia» abre UI-17 | Etiqueta REBOTADA |
| (4) Bloque «Aprobaciones pendientes» | Solicitud, cliente, estado | «Ver» abre UI-10 (Administrador) o el detalle de su solicitud | Solo se muestran las que el perfil puede ver |
| (5) Bloque «Mis tareas» | Tarea, cliente, fecha prevista | «Abrir cliente» abre UI-05 en la pestaña Tareas | Tareas vencidas marcadas con texto «Vencida» |
| (6) Acceso directo «Abrir» | Elemento seleccionado | Abre el elemento en su pantalla; no cambia su estado (paso 8) | Si ya no tiene acceso, aviso (FE-1) |
| (7) Botón «Actualizar» | Ninguno | Vuelve a consultar los asuntos | Hora de la última actualización |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Muestra los cinco bloques con contadores | El usuario abre el elemento que necesita |
| Sin asuntos pendientes (FA-2) | «No tienes asuntos pendientes» | Permanece en UI-03 |
| Error relevante: elemento reasignado o sin acceso (FE-1) | «Este elemento ya no está asignado a ti» | Se queda en UI-03 y el elemento desaparece de la lista |
| Error relevante: elemento ya resuelto (FE-3) | «Este asunto ya ha sido resuelto por otro usuario» | Se actualiza la lista |
| Error relevante: fallo al actualizar (FE-2) | Mensaje con identificador de error y botón «Reintentar» | Se conserva la última lista cargada |

### UI-04. Clientes (búsqueda y listado)
- Actor(es): Usuario operativo, Administrador
- Requisitos y casos de uso: CU-15 (FA-1, FA-3, FA-4, FE-1); CU-01 FA-3; CU-32 paso 1; FR-28, FR-33, FR-44, UR-07, NFR-02, NFR-12
- Acceso: Menú lateral «Clientes» o buscador global de la barra superior.
- Objetivo: Localizar clientes autorizados, filtrarlos y acceder a su ficha o a acciones sobre varios.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-04.html))

![UI-04 Clientes (búsqueda y listado)](../prototipos/UI-04.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Buscador | Nombre comercial, razón social, NIF, contacto o correo | Filtra la lista mientras se escribe | Resultados casi inmediatos (NFR-12) |
| (2) Filtros guardados | Nombre del filtro | Aplica un filtro guardado; «Guardar filtro» lo conserva (FA-1) | Confirmación «Filtro guardado» |
| (3) Tabla de clientes | Favorito, nombre, NIF, responsable, estado, etiquetas, importe pendiente | Clic en una fila abre UI-05 | Estados con etiqueta de texto |
| (4) Botón «Añadir cliente» | Ninguno | Abre UI-06 en modo alta | No aplica |
| (5) Botón «Importar CSV» | Ninguno | Abre UI-07 | No aplica |
| (6) Selección y «Acción masiva» | Clientes marcados | Solo Administrador: abre UI-25 con la selección | Muestra cuántos hay seleccionados |
| (7) Estrella de favorito | Marca de favorito | Marca o desmarca el cliente como favorito (FA-3) | El acceso por favorito sigue comprobando permisos |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Lista filtrada con el número de resultados | UI-05 al elegir un cliente |
| Sin coincidencias (FA-3) | «No hay clientes que coincidan» y opción de borrar filtros | Permanece en UI-04 |
| Error relevante: cliente no asignado (FE-1) | No aparece en la lista; si se abre por enlace directo: «No tienes acceso a este cliente» | Vuelve a UI-04 |
| Cancelación, si procede | «Limpiar filtros» restablece la búsqueda | Permanece en UI-04 |

### UI-05. Ficha de cliente
- Actor(es): Usuario operativo (clientes asignados), Administrador
- Requisitos y casos de uso: CU-01 FA-1 a FA-3 y FE-3; CU-04 (flujo principal, FA-1, FA-2, FE-3); FR-04, FR-32, FR-33, FR-43, FR-44, UR-12
- Acceso: Desde UI-04 (fila), UI-03 (acceso directo), el buscador global o un favorito.
- Objetivo: Consultar y mantener toda la información del cliente y lanzar las operaciones que parten de él.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-05.html))

![UI-05 Ficha de cliente](../prototipos/UI-05.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Pestañas | Resumen, Contactos, Suscripciones, Facturas, Tareas, Línea temporal, Incidencias | Cambian el contenido sin salir de la ficha | Pestaña activa resaltada |
| (2) Botón «Editar» | Datos del cliente | Abre UI-06 en modo edición (FA-1) | Solo si el cliente está asignado o es Administrador |
| (3) «+ etiqueta» y favorito | Etiquetas, sector, ubicación | Añade o quita etiquetas y marca favorito (FA-3) | Confirmación breve «Guardado» |
| (4) «Baja o pausa» | Suscripción | Abre el diálogo UI-08 | No aparece si la suscripción ya está cancelada |
| (5) Botón «Solicitar descuento» | Cliente y suscripción | Abre el diálogo UI-09 | No aplica |
| (6) «+ Añadir contacto», «Editar», «Marcar inactivo» | Nombre, correo, idioma, tipo, consentimiento WhatsApp | Gestiona contactos (FA-2); inactivar conserva el histórico | Confirmación antes de inactivar |
| (7) Botón «Crear incidencia» | Cliente | Abre UI-17 con una incidencia nueva vinculada al cliente | No aplica |
| (8) Botón «Nueva factura puntual» | Cliente | Abre UI-12 con el cliente ya seleccionado | Deshabilitado si hay datos fiscales incompletos, con el motivo |
| (9) «+ Añadir tarea» y «Completar» | Descripción y fecha prevista | Crea o completa una tarea del cliente (CU-04) | Descripción obligatoria |
| (10) Línea temporal | Altas, bajas, facturas, pagos y avisos | Lista cronológica; clic abre el elemento | No aplica |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Los cambios se ven al momento y se añaden a la línea temporal | Permanece en UI-05 |
| Error relevante: cliente no asignado (CU-01 FE-3) | «Este cliente no está asignado a ti» | Vuelve a UI-04 |
| Error relevante: tarea modificada por otro usuario (CU-04 FE-3) | «La tarea ha cambiado. Revisa la versión actual.» | Recarga la pestaña Tareas |
| Cancelación, si procede | Los diálogos se cierran sin guardar | Permanece en UI-05 |

### UI-06. Formulario de cliente (alta y edición)
- Actor(es): Usuario operativo, Administrador
- Requisitos y casos de uso: CU-01 (flujo principal, FA-1, FA-4, FA-5, FE-1, FE-2); FR-03, FR-04, FR-11, FR-27, FR-30, FR-47, BR-17, BR-18, NFR-01, NFR-03
- Acceso: Desde UI-04 con «Añadir cliente» (alta) o desde UI-05 con «Editar» (edición, FA-1).
- Objetivo: Registrar o modificar los datos fiscales, comerciales y de contacto de un cliente.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-06.html))

![UI-06 Formulario de cliente (alta y edición)](../prototipos/UI-06.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Bloque «Datos fiscales» | Nombre comercial, razón social, NIF, domicilio fiscal, país, moneda | País y moneda se autocompletan (FR-30); casilla para guardar sin NIF (FA-5) | Campos obligatorios marcados con asterisco |
| (2) Bloque «Ficha comercial» | Fecha de inicio, plan, tarifa, responsable, condiciones de pago, documento firmado | Tarifa y vencimiento propuestos automáticamente | Fecha con selector de calendario |
| (3) Bloque «Contactos» | Nombre, correo, tipo, idioma, consentimiento WhatsApp | Añadir filas de contacto | Correo validado al salir del campo |
| (4) Bloque «Excepción comercial» | Ninguna, inicio futuro, primer mes gratis, sin prorrateo | Registra la excepción explícita (FA-4) | Aviso de que queda pendiente de aprobación |
| (5) Cálculo de la primera factura | Días facturados e importe prorrateado | Se recalcula al cambiar fecha de inicio o tarifa (FR-11) | Visible antes de confirmar el alta |
| (6) Aviso de posible duplicado | Cliente con el mismo NIF | Ofrece abrir la ficha existente o corregir; no fusiona (FE-1) | Aviso visible encima del formulario |
| (7) Mensajes de campo | Error de formato u obligatorio | Indica qué falta o qué está mal (FE-2) | Borde rojo y texto bajo el campo |
| (8) Botón «Guardar cliente» | Todo el formulario | Valida, guarda y abre UI-05 del cliente creado | Se deshabilita mientras guarda |
| (9) Botón «Cancelar» | Ninguno | Vuelve a la pantalla anterior | Pide confirmación si hay cambios sin guardar |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Cliente creado» y la ficha completa | UI-05 del cliente |
| Error relevante: posible duplicado (FE-1) | Aviso con enlace a la ficha existente | UI-05 del existente o seguir en UI-06 |
| Error relevante: datos obligatorios o formato inválido (FE-2) | Campos marcados y resumen de errores | Permanece en UI-06 |
| Sin identificador fiscal (FA-5) | Se guarda con la etiqueta «datos fiscales incompletos» y lo que falta | UI-05; no se podrá emitir hasta completarlo |
| Cancelación, si procede | Confirmación si hay cambios | UI-04 o UI-05 |

### UI-07. Importar CSV
- Actor(es): Usuario operativo, Administrador
- Requisitos y casos de uso: CU-03 (flujo principal, FA-1, FA-2, FA-3, FE-1, FE-2, FE-3); FR-08, FR-27, FR-31, BR-06
- Acceso: Desde UI-04 con «Importar CSV».
- Objetivo: Cargar muchos clientes a la vez revisando los errores antes de confirmar.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-07.html))

![UI-07 Importar CSV](../prototipos/UI-07.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Archivo y opción de facturas históricas | Archivo CSV; casilla de facturas históricas | Paso 1: subir el archivo (FA-1 si se marca la casilla) | Archivo inválido: mensaje con la causa (FE-1) |
| (2) Contadores | Válidas, con error, duplicados, incompletas | Resumen de la previsualización | Se actualizan al corregir o excluir |
| (3) Tabla de previsualización | Fila, nombre, NIF, estado, motivo | Lista cada fila con su estado (VALIDA, ERROR, DUPLICADO, DATOS_INCOMPLETOS, EXCLUIDA) | Motivo de cada error en texto |
| (4) Acciones por fila | Fila seleccionada | «Corregir», «Excluir» o «Marcar como actualización» de un cliente existente | Solo se actualiza lo marcado explícitamente |
| (5) Número exacto e «Ir a la confirmación» | Altas y actualizaciones | Paso 3: pide confirmación indicando el número exacto (FR-31) | Deshabilitado si no queda ninguna fila válida (FE-2) |
| (6) Botón «Cancelar importación» | Ninguno | Descarta sin cambios (FA-2) y vuelve a UI-04 | Confirmación previa |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Paso 4: resumen de creados, actualizados y rechazados con motivos | UI-04 o descargar el resumen |
| Error relevante: archivo inválido (FE-1) | «El archivo no tiene las columnas esperadas» y lista de columnas | Paso 1 |
| Error relevante: todas las filas rechazadas (FE-2) | Aviso; no se puede confirmar | Paso 2 o cancelar |
| Error relevante: fallo durante la importación (FE-3) | Mensaje con identificador de error; no se aplica nada a medias | Paso 2 para reintentar |
| Cancelación, si procede | «Importación cancelada. No se ha guardado nada.» | UI-04 |

### UI-08. Baja o pausa de suscripción
- Actor(es): Usuario operativo (clientes asignados), Administrador
- Requisitos y casos de uso: CU-05 (flujo principal, FA-1, FA-2, FE-1, FE-2); FR-09, FR-16, BR-14, BR-15
- Acceso: Diálogo sobre UI-05, desde «Baja o pausa» en una suscripción.
- Objetivo: Dejar la suscripción en pausa o de baja con su fecha y motivo.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-08.html))

![UI-08 Baja o pausa de suscripción](../prototipos/UI-08.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Opción pausar o dar de baja | Tipo de operación | Cambia los campos que se piden (FA-1 o FA-2) | Una opción siempre seleccionada |
| (2) Fecha de efecto | Fecha | Fecha desde la que se aplica | Fecha inválida o en periodo no permitido: «Fecha no válida» en el campo (FE-1) |
| (3) Fecha prevista de reactivación | Fecha (opcional, solo pausa) | El sistema avisará al responsable ese día (FA-3) | Debe ser posterior a la fecha de efecto |
| (4) Motivo o causa | Texto | Se guarda en la suscripción y en la línea temporal | Obligatorio |
| (5) Aviso de consecuencias | Texto informativo | Explica qué pasa con las mensualidades y el recobro | Siempre visible |
| (6) Botón «Confirmar» | Datos del diálogo | Guarda, cierra el diálogo y actualiza UI-05 | Mensaje «Suscripción en pausa» o «Suscripción dada de baja» |
| (7) Botón «Cancelar» | Ninguno | Cierra sin cambios | No aplica |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Estado EN_PAUSA o CANCELADA y evento en la línea temporal | UI-05 |
| Error relevante: fecha inválida (FE-1) | «Fecha no válida» en el campo; no deja confirmar | Permanece en el diálogo |
| Error relevante: suscripción no asignada (FE-2) | «No tienes permiso sobre esta suscripción» | UI-05 |
| Cancelación, si procede | Se cierra el diálogo sin cambios | UI-05 |

### UI-09. Solicitar descuento
- Actor(es): Usuario operativo (clientes asignados), Administrador
- Requisitos y casos de uso: CU-07 (flujo principal, FA-1, FA-2, FE-1, FE-2); FR-18, BR-12
- Acceso: Diálogo sobre UI-05 con «Solicitar descuento».
- Objetivo: Pedir un descuento para el cliente, que queda pendiente de aprobación.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-09.html))

![UI-09 Solicitar descuento](../prototipos/UI-09.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Tipo de descuento | PORCENTAJE o IMPORTE | Desplegable | Obligatorio |
| (2) Valor | Porcentaje o importe | Campo numérico con decimales exactos | Valor mayor que cero y dentro del rango permitido |
| (3) Fecha de vigencia | Inicio y fin | Selector de fechas | La fecha de fin no puede ser anterior a la de inicio |
| (4) Motivo | Texto | Justificación que verá quien aprueba | Obligatorio |
| (5) Aviso de umbral | Umbral configurado | Aparece si el valor supera el umbral (FA-1) | Explica que requiere revisión especial |
| (6) Botón «Enviar solicitud» | Datos del diálogo | Registra la solicitud PENDIENTE y la envía a la bandeja UI-10 | Mensaje «Solicitud enviada; te avisaremos de la decisión» |
| (7) Botón «Cancelar» | Ninguno | Anula la solicitud antes de confirmar (FA-2) | No se guarda nada |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Solicitud registrada y visible en UI-03 (aprobaciones pendientes) | UI-05 |
| Error relevante: datos incompletos (FE-1) | Campos marcados | Permanece en el diálogo |
| Error relevante: cliente no asignado (FE-2) | «No tienes permiso sobre este cliente» | UI-05 |
| Cancelación, si procede | Se cierra sin guardar (FA-2) | UI-05 |

### UI-10. Bandeja de aprobaciones
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-06 (FA-1, FA-2, FE-1, FE-2); CU-08 (FA-1, FA-2, FA-3, FE-1, FE-2); CU-09 (FA-2, FE-1, FE-2); CU-13 (FA-1, FA-2, FE-1, FE-2, FE-3); FR-10, FR-13, FR-18, BR-12
- Acceso: Menú lateral «Aprobaciones», bloque de aprobaciones de UI-03 o una notificación de UI-18.
- Objetivo: Revisar y decidir las solicitudes que necesitan aprobación humana, con el motivo siempre visible.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-10.html))

![UI-10 Bandeja de aprobaciones](../prototipos/UI-10.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Pestañas por tipo | Descuentos, facturas retenidas, revisiones de tarifa, operaciones sobre facturas, escaladas | Filtran la lista; «Escaladas» solo la ve el Superadministrador (CU-09) | Contador por pestaña |
| (2) Lista de solicitudes | Solicitud, cliente, solicitante, fecha, estado | Al seleccionar una se muestra su detalle a la derecha | Fila seleccionada resaltada |
| (3) Botones de decisión | Decisión | «Aprobar», «Aprobar con condición» (CU-08 FA-2), «Rechazar», «Escalar al Superadministrador» (CU-08 FA-3); en facturas retenidas, «Solicitar información» (CU-13 FA-2) | Solo se habilitan las decisiones permitidas |
| (4) Motivo de la retención o del escalado | Causa detectada por el sistema | Explica por qué está pendiente (FR-18) | Siempre visible |
| (5) Motivo de la decisión | Texto | Se guarda con quién decidió y cuándo | Obligatorio para rechazar, condicionar o pedir información |
| (6) Regla de autoaprobación | Solicitante y aprobador | Si el aprobador es el solicitante, los botones de aprobar se deshabilitan | Texto que explica el motivo (BR-12) |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Decisión registrada»; se notifica al solicitante | Siguiente solicitud de la lista |
| Error relevante: ya resuelta por otro usuario (CU-08 FE-1, CU-13 FE-2) | «Esta solicitud ya ha sido resuelta» con el resultado | Se recarga la lista |
| Error relevante: información insuficiente (CU-06 FE-1) | Botón «Aprobar» deshabilitado y lista de datos que faltan | Permanece en UI-10 |
| Error relevante: faltan datos fiscales al retomar la emisión (CU-13 FE-3) | Aviso con enlace a la ficha del cliente | UI-06 |
| Cancelación, si procede | Cambiar de solicitud no guarda nada | Permanece en UI-10 |

### UI-11. Facturas (listado)
- Actor(es): Usuario operativo, Administrador
- Requisitos y casos de uso: CU-15 (flujo principal, FA-1, FA-2, FE-1); CU-10 paso 1; FR-19, FR-28, UR-02, UR-03
- Acceso: Menú lateral «Facturas» o pestaña «Facturas» de UI-05.
- Objetivo: Localizar facturas por estado, cliente y fecha, y descargar su PDF.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-11.html))

![UI-11 Facturas (listado)](../prototipos/UI-11.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Buscador y filtros | Nº, cliente, estado, fechas, tipo | Filtran la lista | Filtro inválido: se indica el campo |
| (2) Tabla de facturas | Nº, cliente, fechas, total, pendiente, estado | Clic abre UI-14 (emitidas) o UI-12 (borradores) | Estados de EstadoFactura con etiqueta de texto; avisos de envío o retención |
| (3) Icono de descarga | PDF conservado | Descarga el PDF por enlace autenticado (FA-2) | Solo en facturas emitidas |
| (4) Botón «Nuevo borrador» | Ninguno | Abre UI-12 vacío | No aplica |
| (5) Guardar filtro | Criterios | Guarda el filtro (FiltroGuardado) | Confirmación «Filtro guardado» |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Lista con número de resultados | UI-14 o UI-12 |
| Sin coincidencias (CU-15 FA-3) | «No hay facturas con estos filtros» | Permanece en UI-11 |
| Error relevante: documento no disponible (CU-15 FE-2) | «El documento no está disponible»; queda registrado | Permanece en UI-11 |
| Cancelación, si procede | «Limpiar filtros» | Permanece en UI-11 |

### UI-12. Borrador de factura
- Actor(es): Usuario operativo (clientes asignados), Administrador
- Requisitos y casos de uso: CU-10 (flujo principal, FA-1 a FA-4, FE-1 a FE-3); FR-02, FR-13, FR-14, FR-30, NFR-06
- Acceso: Desde UI-11 con «Nuevo borrador», desde UI-05 con «Nueva factura puntual» o al abrir un borrador en UI-11.
- Objetivo: Preparar una factura puntual con sus líneas antes de emitirla.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-12.html))

![UI-12 Borrador de factura](../prototipos/UI-12.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Cabecera | Cliente, serie, moneda, vencimiento | Autocompleta moneda, vencimiento y tarifa del cliente (FR-30) | Cliente obligatorio |
| (2) Tabla de líneas | Concepto, cantidad, precio unitario, descuento, impuesto | Edición en la propia tabla; el importe de la línea se calcula solo | Cantidades y precios con decimales exactos (NFR-06) |
| (3) «+ Añadir línea» | Ninguno | Añade una fila vacía | No aplica |
| (4) Totales | Base, impuestos, total | Se recalculan al cambiar una línea | No aplica |
| (5) Aviso de cambio sensible | Causa | Avisa de que se retendrá al emitir (FA-4); no impide guardar | Texto con la causa concreta |
| (6) Botón «Eliminar borrador» | Ninguno | Elimina definitivamente un borrador nunca emitido (FA-3) | Confirmación previa |
| (7) Botón «Guardar borrador» | Todo el borrador | Guarda con estado BORRADOR | Mensaje «Borrador guardado» |
| (8) Botón «Vista previa y emitir» | Borrador | Guarda y abre UI-13 | No aplica |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Borrador guardado» | Permanece en UI-12 o UI-13 |
| Error relevante: datos o líneas incorrectos (FE-1) | Celdas marcadas y resumen de errores | Permanece en UI-12 |
| Error relevante: modificación simultánea (FE-3) | «Otro usuario ha cambiado este borrador» con opción de ver sus cambios | Permanece en UI-12 sin sobrescribir |
| Error relevante: intento de modificar una emitida (FE-2) | La factura se abre en UI-14 en solo lectura | UI-14 |
| Cancelación, si procede | Salir con cambios sin guardar pide confirmación | UI-11 |

### UI-13. Vista previa y emisión
- Actor(es): Usuario operativo (clientes asignados), Administrador
- Requisitos y casos de uso: CU-12 (flujo principal, FA-1, FA-3, FE-1, FE-2, FE-3); FR-01, FR-12, FR-13, FR-20, FR-46, BR-10
- Acceso: Desde UI-12 con «Vista previa y emitir».
- Objetivo: Revisar la factura tal como se emitirá y confirmar la emisión.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-13.html))

![UI-13 Vista previa y emisión](../prototipos/UI-13.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Vista previa del PDF | Importes, datos fiscales y condiciones de pago | Muestra el documento que se generará | Número «se asignará al emitir» |
| (2) Comprobaciones | Datos fiscales, líneas, impuestos | Lista lo que falta para emitir (FR-20) | Si falta algo, mensaje concreto y enlace a la ficha (FE-1) |
| (3) Botón «Confirmar emisión» | Borrador revisado | Emite: asigna número, genera PDF y envía; o deja la factura retenida | Deshabilitado mientras falte un dato fiscal |
| (4) Botón «Volver al borrador» | Ninguno | Vuelve a UI-12 sin emitir | No aplica |
| (5) Aviso de aprobación | Motivo de retención | Indica que se enviará a UI-10 (FA-1) | Texto con el motivo concreto |
| (6) Resultado | Número, estado, envío | Tras emitir se abre UI-14 con el resultado | Mensaje «Factura F2026-000145 emitida» |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Factura emitida y enviada» | UI-14 de la factura |
| Retenida para aprobación (FA-1) | «Factura pendiente de aprobación» con el motivo | UI-14 con estado pendiente |
| Error relevante: falta un dato fiscal (FE-1) | Emisión bloqueada indicando qué falta | UI-06 del cliente |
| Error relevante: no se puede generar el PDF (FE-3) | «No se ha podido generar el PDF (error E-1234). Se reintentará con el mismo número.» | UI-14 |
| Error relevante: emisión duplicada o simultánea (FE-2) | Se muestra la factura ya emitida, sin crear otra | UI-14 |
| Cancelación, si procede | No se emite nada | UI-12 |

### UI-14. Detalle de factura
- Actor(es): Usuario operativo (clientes asignados), Administrador
- Requisitos y casos de uso: CU-15 FA-2; CU-18 FA-1; CU-21 (flujo principal, FA-1, FA-3, FE-1, FE-2, FE-3); CU-12 FA-3; FR-05, FR-12, FR-14, FR-19, FR-46, BR-09
- Acceso: Desde UI-11, UI-03, UI-05 (pestaña Facturas), UI-13 tras emitir o una notificación.
- Objetivo: Consultar una factura emitida, su envío, su cobro y actuar sobre ella sin modificarla.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-14.html))

![UI-14 Detalle de factura](../prototipos/UI-14.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Cabecera de estado | Estado, cliente, fechas, total, pendiente, tipo | Resumen de la factura en solo lectura (BR-09) | Estado con etiqueta de texto |
| (2) Botón «Descargar PDF» | PDF conservado | Descarga por enlace autenticado (FR-12, NFR-17) | No aplica |
| (3) Tabla «Comunicaciones» | Fecha, tipo, canal, destinatario, versión de plantilla, resultado | Historial de envíos (FR-46) | Resultado REBOTADA o FALLIDA destacado |
| (4) «Reenviar» | Comunicación | Reenvía el mismo documento, con el mismo número (CU-18 FA-1) | Mensaje «Reenvío solicitado»; nuevo intento en la tabla |
| (5) Botón «Suspender recordatorios» o «Reanudar recordatorios» | Motivo y fecha de revisión | Abre un diálogo pequeño (CU-21); al reanudar tras una disputa ofrece enviar «disputa resuelta» (FA-3) | Motivo y fecha obligatorios; fecha futura |
| (6) Botón «Crear incidencia» | Factura y cliente | Abre UI-17 con la incidencia vinculada | No aplica |
| (7) Botón «Rectificar, anular o declarar incobrable» | Factura | Solo Administrador: abre UI-15 | Oculto para el Usuario operativo |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Acción confirmada y añadida al historial | Permanece en UI-14 |
| Error relevante: factura no pendiente al suspender (CU-21 FE-2) | «Esta factura no tiene cobro pendiente» | Permanece en UI-14 |
| Error relevante: datos de suspensión inválidos (CU-21 FE-1) | Error en el campo del diálogo | Permanece en el diálogo |
| Error relevante: envío fallido tras la emisión (CU-12 FA-3) | Aviso «Envío pendiente»; la factura sigue EMITIDA | Reenviar desde la tabla |
| Cancelación, si procede | El diálogo se cierra sin cambios | UI-14 |

### UI-15. Rectificar, anular o declarar incobrable
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-14 (flujo principal, FA-1, FA-2, FA-3, FE-1, FE-2, FE-3); FR-14, FR-19, FR-45, BR-09, BR-13
- Acceso: Diálogo sobre UI-14 con «Rectificar, anular o declarar incobrable».
- Objetivo: Corregir o cerrar una factura emitida sin borrar su histórico.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-15.html))

![UI-15 Rectificar, anular o declarar incobrable](../prototipos/UI-15.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Tipo de operación | RECTIFICACION, ANULACION, INCOBRABLE, CANCELACION | Cambia los datos que se piden | Solo se habilitan las operaciones admisibles para la factura (FE-1) |
| (2) Propuesta de rectificación | Importes originales y rectificados | El sistema propone los datos y se pueden ajustar | Totales recalculados con decimales exactos |
| (3) Motivo | Texto | Obligatorio en todas las operaciones | Sin motivo no se puede confirmar (FE-2) |
| (4) Aviso de aprobación | Regla económica | Indica que queda pendiente en UI-10 (FA-3) | Explica por qué se espera |
| (5) Botón «Confirmar» o «Enviar a aprobación» | Operación | Ejecuta la operación o la deja pendiente | Mensaje con el resultado |
| (6) Botón «Cancelar» | Ninguno | Cierra sin cambios | No aplica |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Rectificativa F2026-R00012 emitida y vinculada» o estado ANULADA, INCOBRABLE o CANCELADA (nunca PAGADA) | UI-14 |
| Pendiente de aprobación (FA-3) | «Operación pendiente de aprobación» con el motivo | UI-14; la decisión se toma en UI-10 |
| Error relevante: factura ya rectificada o anulada (FE-3) | «Esta factura ya tiene una operación registrada» y enlace a ella | UI-14 |
| Error relevante: falta motivo o aprobación (FE-2) | Campo marcado | Permanece en el diálogo |
| Cancelación, si procede | Se cierra sin cambios | UI-14 |

### UI-16. Cobros y conciliación
- Actor(es): Usuario operativo (clientes asignados), Administrador
- Requisitos y casos de uso: CU-17 (flujo principal, FA-3, FE-1, FE-2); CU-16 FA-2; FR-15, FR-21, FR-22, BR-13
- Acceso: Menú lateral «Cobros y conciliación» o bloque de pagos pendientes de UI-03.
- Objetivo: Asociar los cobros recibidos a sus facturas y deshacer asociaciones erróneas.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-16.html))

![UI-16 Cobros y conciliación](../prototipos/UI-16.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Lista de movimientos pendientes | Fecha, fuente, importe, concepto, referencia, estado | Al seleccionar uno se abre el panel de asociación | Movimiento seleccionado resaltado |
| (2) Buscador de cliente o factura | Texto | Muestra las facturas pendientes del cliente encontrado | Solo clientes del ámbito del usuario |
| (3) Resumen de importes | Asignado, total, diferencia | Se recalcula al marcar facturas o cambiar importes | Diferencia siempre visible |
| (4) Aviso de diferencia | Diferencia | Avisa si el importe supera lo adeudado (FE-1) | La factura no pasa a PAGADA por un exceso |
| (5) «Dejar diferencia pendiente» | Diferencia | Guarda la asociación y deja la diferencia para revisión (FR-21) | Mensaje de confirmación |
| (6) Botón «Asociar» | Movimiento, facturas e importes | Concilia: PAGADA si queda saldada, PARCIALMENTE_CONCILIADA si no | Mensaje con el nuevo estado de cada factura |
| (7) «Deshacer» en conciliaciones realizadas | Motivo | Revierte guardando quién, cuándo y por qué (FA-3, FR-22) | Motivo obligatorio |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Movimiento conciliado» y estado de cada factura | Siguiente movimiento pendiente |
| Error relevante: importe superior al adeudado (FE-1) | Aviso con la diferencia | Corregir o dejar pendiente |
| Error relevante: movimiento ya conciliado (FE-2) | «Este movimiento ya está conciliado» | Se recarga la lista |
| Cancelación, si procede | Cambiar de movimiento descarta la asociación no guardada | Permanece en UI-16 |

### UI-17. Incidencias
- Actor(es): Usuario operativo (clientes asignados), Administrador
- Requisitos y casos de uso: CU-25 (flujo principal, FA-1, FA-2, FA-3, FE-1, FE-2); CU-19 (flujo principal, FA-1, FA-2, FE-1, FE-2); FR-23, FR-34, FR-35, FR-36, BR-20
- Acceso: Menú lateral «Incidencias», bloque de problemas de entrega de UI-03, «Crear incidencia» en UI-05 o UI-14, o una notificación.
- Objetivo: Registrar, seguir y resolver incidencias; en las de entrega, corregir el contacto y reenviar.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-17.html))

![UI-17 Incidencias](../prototipos/UI-17.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Lista de incidencias | Nº, tipo, cliente, prioridad, estado | Al seleccionar una se muestra el detalle | Filtros por estado, prioridad y tipo |
| (2) Corregir el destinatario | Contacto y correo | Elegir otro contacto o corregir el correo (CU-19 paso 5) | Correo validado; si no hay ninguno válido, aviso (CU-19 FE-1) |
| (3) Botón «Reenviar comunicación» | Comunicación original | Reenvía el mismo documento (CU-18 FA-1) y registra el intento | Al confirmarse la entrega, la incidencia pasa a RESUELTA |
| (4) Botón «Cerrar sin reenviar» | Comentario | Cierra la incidencia con un comentario (CU-19 FA-2) | Comentario obligatorio |
| (5) Comentarios internos | Autor, fecha, texto | Historial de comentarios | Aviso fijo de que no se envían al cliente |
| (6) Nuevo comentario con mención | Texto con @usuario | La mención genera una notificación (FR-36) | Sugerencias al escribir @ |
| (7) «Adjuntar archivo» | Archivo | Añade un adjunto a la incidencia | Tipo o tamaño no permitido: «Archivo no permitido» (CU-25 FE-1) |
| (8) Botón «Nueva incidencia» | Descripción, responsable, estado, prioridad, elemento | Crea una incidencia (CU-25 flujo principal) | Campos obligatorios marcados (FE-2) |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Incidencia actualizada»; tras el reenvío entregado, RESUELTA | Permanece en UI-17 |
| Error relevante: el reenvío vuelve a rebotar (CU-19 FA-1) | Nuevo intento REBOTADA; la incidencia sigue abierta y se avisa al responsable | Permanece en UI-17 |
| Error relevante: sin contacto válido (CU-19 FE-1) | Cliente marcado «contacto pendiente de corregir» | UI-05 para añadir un contacto |
| Error relevante: cliente no asignado (CU-19 FE-2) | «No tienes acceso a esta incidencia» | UI-17 lista |
| Cancelación, si procede | El comentario no publicado se descarta | Permanece en UI-17 |

### UI-18. Notificaciones
- Actor(es): Todos los perfiles
- Requisitos y casos de uso: CU-23 (flujo principal, FA-1 a FA-4, FE-1, FE-2, FE-3); FR-24, FR-36, FR-42
- Acceso: Botón «Avisos» de la barra superior (con contador) desde cualquier pantalla.
- Objetivo: Atender los avisos y elegir por qué canal se reciben.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-18.html))

![UI-18 Notificaciones](../prototipos/UI-18.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Pestañas | Mis notificaciones, bandeja global, preferencias | «Bandeja global» solo para Administrador (FA-2) | Pestaña activa resaltada |
| (2) Lista de notificaciones | Mensaje, fecha, leída, resuelta, requiere acción | Muestra los avisos permitidos | Leído y resuelto se distinguen con texto |
| (3) «Abrir» | Elemento relacionado | Abre el elemento (UI-14, UI-17, UI-10…) | Sin acceso al contenido: aviso (FE-1) |
| (4) Botón «Marcar como leída» | Notificación | Cambia a leída | El contador de «Avisos» se actualiza |
| (5) Botón «Marcar como resuelta» | Notificación que requiere acción | Cambia a resuelta | Solo en avisos que lo permiten |
| (6) Preferencias de recepción | Canal por tipo de aviso | Guarda en la aplicación, por correo o en resumen diario (FA-1, FA-4) | Mensaje «Preferencias guardadas» |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Estado actualizado | Permanece en UI-18 o abre el elemento |
| Error relevante: ya resuelta por otro usuario (FE-3) | «Este aviso ya está resuelto» | Se recarga la lista |
| Error relevante: error al guardar estado o preferencias (FE-2) | Mensaje con identificador de error; no se pierden los cambios marcados | Permanece en UI-18 |
| Cancelación, si procede | Salir de preferencias sin guardar no cambia nada | Permanece en UI-18 |

### UI-19. Informes
- Actor(es): Usuario operativo (su ámbito), Administrador (global)
- Requisitos y casos de uso: CU-26 (flujo principal, FA-1, FA-2, FA-3, FE-1, FE-2, FE-3); FR-25, FR-37, NFR-12, NFR-17
- Acceso: Menú lateral «Informes».
- Objetivo: Obtener informes de facturación y cobros filtrados y exportarlos.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-19.html))

![UI-19 Informes](../prototipos/UI-19.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Filtros | Periodo, cliente, responsable, país, sector, estado, tipo, moneda | Definen el informe | Periodo obligatorio; filtros incoherentes marcados |
| (2) Botón «Generar informe» | Filtros | Genera el informe; los pesados se preparan en segundo plano (NFR-12) | Indicador «Generando…» y aviso al terminar |
| (3) Resultado | Totales y detalle | Muestra las cifras del ámbito autorizado | Aviso del ámbito aplicado |
| (4) Botones «Exportar CSV» y «Exportar PDF» | Informe | Crea el archivo y lo añade a «Informes generados» | Mensaje «Exportación lista» |
| (5) Lista «Informes generados» | Informe, fecha, caducidad | «Descargar» por enlace autenticado (FA-1) | Muestra hasta cuándo está disponible |
| (6) «Regenerar» | Informe expirado | Vuelve a generarlo con los mismos filtros si los permisos lo permiten (FA-2) | Si no es posible, mensaje (FE-2) |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Informe en pantalla y exportación disponible | Permanece en UI-19 |
| Error relevante: sin datos para los filtros (FE-3) | «No hay datos para estos filtros» | Permanece en UI-19 |
| Error relevante: información no autorizada (FE-1) | Los datos fuera del ámbito no se incluyen y se avisa | Permanece en UI-19 |
| Error relevante: no se puede regenerar (FE-2) | Mensaje con la causa | Generar uno nuevo |
| Cancelación, si procede | «Cancelar» detiene una generación en curso | Permanece en UI-19 |

### UI-20. Dashboard financiero
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-27 (flujo principal, FA-1, FA-2, FA-3, FE-1, FE-2, FE-3); FR-29, FR-41, UR-04, RB-02
- Acceso: Menú lateral «Dashboard» (solo Administrador o superior).
- Objetivo: Ver las cifras de facturación y cobro y el detalle que compone cada una.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-20.html))

![UI-20 Dashboard financiero](../prototipos/UI-20.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Filtros de periodo, empresa y moneda | Periodo, empresa, moneda de presentación | Recalculan las cifras (paso 5) | Filtro inválido: mensaje (FE-3) |
| (2) Tarjetas de indicadores | Facturado, cobrado, pendiente, vencido | Clic en una tarjeta muestra su desglose (UR-04) | Tarjeta seleccionada resaltada |
| (3) Objetivo del periodo | Objetivo y porcentaje alcanzado | Comparación informativa con el objetivo (FA-3) | No modifica ninguna factura |
| (4) Desglose | Facturas o cobros que forman la cifra | Clic en una factura abre UI-14 | Número de registros en el título |
| (5) «Volver al resumen» | Ninguno | Oculta el desglose | No aplica |
| (6) Nota de monedas | Texto | Explica la conversión solo para presentar (FA-2) | Siempre visible si hay varias monedas |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Cifras actualizadas | Desglose o UI-14 |
| Error relevante: información insuficiente para una cifra (FE-1) | La tarjeta muestra «sin datos suficientes» con el motivo | Permanece en UI-20 |
| Error relevante: acceso no autorizado (FE-2) | La opción no aparece; por enlace directo, «Sin permiso» | UI-03 |
| Cancelación, si procede | No aplica | No aplica |

### UI-21. Objetivos y centros de coste
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-28 (flujo principal, FA-1, FA-2, FE-1, FE-3); FR-40, FR-41
- Acceso: Menú lateral «Objetivos y centros de coste».
- Objetivo: Mantener objetivos informativos y las categorías que se usan en los informes.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-21.html))

![UI-21 Objetivos y centros de coste](../prototipos/UI-21.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Tabla de objetivos | Periodo, valor, quién y cuándo | Historial de objetivos | No aplica |
| (2) «Modificar» | Objetivo | Abre el campo de nuevo valor | No aplica |
| (3) Nuevo valor y «Confirmar» | Valor | Guarda con valor anterior y nuevo (FR-41) | Valor positivo; comparación con el anterior |
| (4) Tabla de centros y proyectos | Nombre, tipo, activo, asociados | Renombrar no altera el histórico (FR-40) | No aplica |
| (5) «+ Nuevo centro o proyecto» | Nombre y tipo | Crea la categoría (FA-1); la clasificación de un cliente o factura se hace desde su ficha (FA-2) | Nombre único |
| (6) Aviso al eliminar | Asociaciones | Impide eliminar con asociaciones y ofrece desactivar (FE-3) | Texto con el número de asociaciones |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Objetivo actualizado» o «Categoría guardada» | Permanece en UI-21 |
| Error relevante: valor o categoría inválidos (FE-1) | Campo marcado | Permanece en UI-21 |
| Error relevante: categoría con información asociada (FE-3) | Aviso y opción «Desactivar» | Permanece en UI-21 |
| Cancelación, si procede | Salir sin confirmar no cambia nada | Permanece en UI-21 |

### UI-22. Configuración de alertas
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-24 (flujo principal, FA-1, FE-1, FE-2); FR-42
- Acceso: Menú lateral «Alertas».
- Objetivo: Definir reglas cerradas que generen avisos de cobro o seguimiento.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-22.html))

![UI-22 Configuración de alertas](../prototipos/UI-22.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Tabla de alertas | Regla, umbral, activa | «Editar» y «Desactivar» (FA-1) | Confirmación al desactivar |
| (2) Botón «Nueva alerta» | Ninguno | Abre el formulario de la derecha | No aplica |
| (3) Tipo de regla | DIAS_VENCIDA o IMPORTE_PENDIENTE | Solo reglas del catálogo cerrado (sin motor BPMN) | Obligatorio |
| (4) Parámetro | Días o importe | Valor de la regla | Error si no es válido (FE-1) |
| (5) Vista previa | Texto de la regla | Muestra cómo quedará la alerta (paso 5) | Se actualiza al escribir |
| (6) Botón «Confirmar» | Regla | Guarda la regla para evaluarla | Mensaje «Alerta guardada» |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | La alerta aparece en la tabla | Permanece en UI-22 |
| Error relevante: parámetro inválido (FE-1) | Error en el campo; no deja confirmar | Permanece en UI-22 |
| Error relevante: sin permiso (FE-2) | «No tienes permiso para cambiar alertas» | UI-03 |
| Cancelación, si procede | Cierra el formulario sin guardar | Permanece en UI-22 |

### UI-23. Plantillas de comunicación
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-22 (flujo principal, FA-1, FA-2, FE-1, FE-2); FR-26, BR-11
- Acceso: Menú lateral «Plantillas».
- Objetivo: Mantener los correos de factura y recordatorios con variables, idiomas y versiones.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-23.html))

![UI-23 Plantillas de comunicación](../prototipos/UI-23.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Tipo e idioma | TipoComunicacion e idioma | Cargan la versión vigente; «+ Otro idioma» crea una nueva (FA-1) | Muestra versión, autor y fecha |
| (2) Edición | Asunto y contenido | Editor de texto con variables | No aplica |
| (3) Variables disponibles | Lista de variables | Clic inserta la variable en el texto | No aplica |
| (4) Botón «Previsualizar» | Plantilla | Muestra el correo con datos de ejemplo | Alerta si falta o sobra una variable (FR-26) |
| (5) Previsualización | Correo de ejemplo | Resultado de la previsualización | Errores destacados |
| (6) Botón «Guardar nueva versión» | Plantilla | Guarda una versión nueva para envíos posteriores; las facturas emitidas no cambian (BR-11) | Mensaje «Versión v3 guardada» |
| (7) Botón «Historial de uso» | Ninguno | Lista qué versión se usó en cada envío (FA-2) | No aplica |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Versión v3 guardada» | Permanece en UI-23 |
| Error relevante: contenido o variable no válidos (FE-1) | Alerta en la previsualización; no deja guardar | Permanece en UI-23 |
| Error relevante: sin permiso (FE-2) | Plantilla en solo lectura | Permanece en UI-23 |
| Cancelación, si procede | «Descartar cambios» vuelve a la versión vigente | Permanece en UI-23 |

### UI-24. Usuarios y asignación de clientes
- Actor(es): Administrador con permiso, Superadministrador
- Requisitos y casos de uso: CU-31 (flujo principal, FA-1, FA-2, FA-3, FE-1 a FE-4); FR-07, FR-32, UR-06, NFR-08
- Acceso: Menú lateral «Usuarios».
- Objetivo: Invitar usuarios, asignarles rol y clientes y desactivarlos sin perder su rastro.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-24.html))

![UI-24 Usuarios y asignación de clientes](../prototipos/UI-24.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Tabla de usuarios | Nombre, correo, rol, estado, nº de clientes | Seleccionar un usuario muestra sus clientes | Estados de EstadoUsuario con texto |
| (2) Botón «Invitar usuario» | Ninguno | Abre el formulario de invitación | No aplica |
| (3) Formulario de invitación | Correo corporativo y rol | Envía la invitación; la cuenta se activa al definir la contraseña | Correo no corporativo (FE-1), usuario existente (FE-2), rol no permitido (FE-3) |
| (4) «Cambiar rol» y «Desactivar» | Usuario | Cambia el rol (FA-1) o desactiva la cuenta e invalida sus sesiones (FA-2) | Confirmación antes de desactivar; el historial se conserva |
| (5) Asignación de clientes | Clientes y nuevo responsable | Asigna o reasigna clientes (FA-3); las tareas pasan al nuevo responsable | Muestra cuántos clientes se reasignan |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Invitación enviada», «Rol cambiado», «Cuenta desactivada» o «Clientes reasignados» | Permanece en UI-24 |
| Error relevante: correo no corporativo o usuario ya existente (FE-1, FE-2) | Error en el campo: «El correo debe pertenecer al dominio corporativo…» o «El usuario ya existe» | Permanece en UI-24 |
| Error relevante: sin permiso para gestionar usuarios (FE-4) | La opción no aparece; por enlace directo, «Sin permiso» | UI-03 |
| Cancelación, si procede | Cerrar el formulario no envía nada | Permanece en UI-24 |

### UI-25. Acción masiva
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-32 (flujo principal, FA-1, FA-2, FE-1, FE-2, FE-3); FR-31, BR-12
- Acceso: Diálogo sobre UI-04 con «Acción masiva» tras seleccionar clientes.
- Objetivo: Aplicar la misma operación a varios clientes sabiendo exactamente a cuántos afecta.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-25.html))

![UI-25 Acción masiva](../prototipos/UI-25.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Acción | Reasignar o etiquetar | Desplegable con las acciones permitidas | Obligatorio |
| (2) Parámetro de la acción | Nuevo responsable o etiqueta | Cambia según la acción | Obligatorio |
| (3) Número exacto de afectados | Número de elementos y excluidos | Muestra el alcance antes de ejecutar (FR-31) y los excluidos con su motivo (FE-2) | Siempre visible |
| (4) Aviso de alto impacto | Regla de impacto | Pide confirmación reforzada y aprobación de otra persona (FA-2) | Solo en acciones de alto impacto |
| (5) Confirmación reforzada | Número tecleado | Debe coincidir con el número de afectados | «Confirmar» deshabilitado hasta que coincida |
| (6) Botón «Confirmar acción» | Acción y selección | Ejecuta y muestra el resumen; ofrece «Revertir acción» | Mensaje con el resultado y registro en auditoría |
| (7) Botón «Cancelar» | Ninguno | Cierra sin ejecutar (FA-1) | No aplica |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Resumen «2 clientes reasignados» y opción de revertir | UI-04 |
| Error relevante: selección vacía (FE-1) | «Selecciona al menos un elemento» | UI-04 |
| Error relevante: fallo durante la ejecución (FE-3) | Mensaje con identificador; no queda aplicada a medias | UI-04 |
| Cancelación, si procede | No se aplica nada | UI-04 |

### UI-26. Monitorización
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-33 (flujo principal, FA-1, FA-2, FE-1, FE-2); FR-38, FR-48, BR-08, NFR-09
- Acceso: Menú lateral «Monitorización».
- Objetivo: Comprobar el estado de las tareas automáticas, la cola de correos, las integraciones y las copias.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-26.html))

![UI-26 Monitorización](../prototipos/UI-26.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Última generación recurrente | Fecha, estado (EstadoEjecucion), resumen | Datos de EjecucionTarea de CU-11 | INTERRUMPIDA o con errores, destacado |
| (2) Cola de correos | Nº de comunicaciones EN_COLA | Clic muestra la lista | No aplica |
| (3) Errores de integración | Nº y último error | Clic muestra el detalle | No aplica |
| (4) Última copia de seguridad | Fecha y estado | Muestra la última correcta | No aplica |
| (5) Errores recientes | Fecha, origen, identificador, descripción | «Ver detalle» muestra el error con su identificador (paso 4) | Identificador copiable |
| (6) Métricas agregadas | Tiempos y tasas | Métricas sin datos individuales (FA-2) | No aplica |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Panel actualizado con la hora de consulta | Permanece en UI-26 |
| Error relevante: sin datos (FE-1) | «Sin ejecuciones registradas todavía» | Permanece en UI-26 |
| Error relevante: fuente no disponible (FE-2) | La tarjeta muestra «No disponible» y la causa | Permanece en UI-26 |
| Cancelación, si procede | No aplica | No aplica |

### UI-27. Registro de auditoría
- Actor(es): Superadministrador
- Requisitos y casos de uso: CU-34 (flujo principal, FA-1, FA-2, FE-1, FE-2); NFR-09
- Acceso: Menú lateral «Auditoría» (solo Superadministrador).
- Objetivo: Saber quién hizo qué y cuándo, con los valores anteriores y nuevos.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-27.html))

![UI-27 Registro de auditoría](../prototipos/UI-27.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Filtros | Usuario, acción, fecha, entidad | Filtran los eventos (paso 3) | Sin resultados: mensaje (FE-1) |
| (2) Lista de eventos | Fecha, usuario, acción, entidad | Seleccionar un evento muestra su detalle | Orden del más reciente al más antiguo |
| (3) Detalle del evento | Quién, qué, cuándo, valores anteriores y nuevos, identificador de error | Solo lectura (FA-2 para errores técnicos) | No editable |
| (4) «Ver historial de esta entidad» | Entidad | Filtra todos los eventos de esa entidad (FA-1) | No aplica |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Eventos filtrados | Permanece en UI-27 |
| Error relevante: sin resultados (FE-1) | «No hay eventos con estos filtros» | Permanece en UI-27 |
| Error relevante: acceso no autorizado (FE-2) | La opción no aparece; por enlace directo, «Sin permiso» | UI-03 |
| Cancelación, si procede | «Limpiar filtros» | Permanece en UI-27 |

### UI-28. Configuración del sistema
- Actor(es): Superadministrador
- Requisitos y casos de uso: CU-35 (flujo principal, FA-1, FA-2, FE-1, FE-2); CU-36 (flujo principal, FA-1, FA-2, FE-1, FE-2); FR-01, FR-05, FR-17, FR-39, BR-11, BR-16, BR-22
- Acceso: Menú lateral «Configuración» (solo Superadministrador).
- Objetivo: Mantener los parámetros de facturación, tarifas, recordatorios y funciones inteligentes.

**Boceto:** ([fuente editable](../prototipos/fuentes/UI-28.html))

![UI-28 Configuración del sistema](../prototipos/UI-28.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| (1) Pestañas | Facturación y tarifas; Recordatorios e IA | Agrupan CU-35 y CU-36 | Pestaña activa resaltada |
| (2) Series de facturación | Código, prefijo, último número | «+ Crear serie» (CU-35 FA-2); eliminar solo si no tiene facturas (FE-2) | Botón eliminar deshabilitado con el motivo |
| (3) Tabla de tarifas | Rangos de facturación y precio | Edición de rangos (CU-35 FA-1) | Rangos sin solapes |
| (4) Umbrales e impuestos | Umbral de descuento, de importe alto, impuestos | Parámetros de aprobación y cálculo | Valores positivos |
| (5) Aviso de aplicación futura | Fecha de efecto | Informa de que solo afecta a lo futuro (CU-35 paso 5) | Siempre visible antes de guardar |
| (6) Botón «Guardar cambios» | Parámetros | Pide confirmación y guarda con valor anterior y nuevo | Mensaje «Configuración guardada» |
| (7) Recordatorios e IA | Días de recordatorio previo, vencimiento, frecuencia; funciones inteligentes | CU-36; las sugerencias económicas siempre requieren confirmación humana | Valores incoherentes marcados (CU-36 FE-1) |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | «Configuración guardada. Se aplicará desde el 01/01/2027.» | Permanece en UI-28 |
| Error relevante: valores inválidos o incoherentes (CU-35 FE-1, CU-36 FE-1) | Campos marcados con el motivo | Permanece en UI-28 |
| Error relevante: serie en uso (CU-35 FE-2) | «No se puede eliminar una serie con facturas emitidas» | Permanece en UI-28 |
| Error relevante: servicio de IA no disponible (CU-36 FE-2) | Aviso; el sistema sigue funcionando sin IA (RB-03) | Permanece en UI-28 |
| Cancelación, si procede | «Descartar cambios» | Permanece en UI-28 |
## 5. Decisiones de usabilidad y accesibilidad
| Principio | Decisión concreta | Pantalla(s) |
|---|---|---|
| Consistencia y estándares | La misma estructura en todas las pantallas: barra superior con buscador, ayuda, «Avisos», usuario y «Cerrar sesión»; menú lateral por rol; título con las acciones a la derecha y la acción principal en botón oscuro. Las tablas siempre abren el detalle al hacer clic en la fila. | Todas |
| Consistencia y estándares | Los estados se muestran con el nombre del valor del diseño (por ejemplo VENCIDA, PARCIALMENTE_CONCILIADA, REBOTADA, PENDIENTE_ACTIVACION), igual en listados, fichas y bandejas, para que el usuario y el diseño hablen el mismo idioma. | UI-04, UI-05, UI-10, UI-11, UI-14, UI-16, UI-17 |
| Consistencia y estándares | Las operaciones cortas que no cambian de contexto se hacen en diálogos sobre la pantalla de origen; las largas o con varios pasos tienen pantalla propia. | UI-08, UI-09, UI-15, UI-25 frente a UI-06, UI-07, UI-12, UI-13 |
| Visibilidad del estado y feedback | Al entrar, la pantalla de trabajo diario muestra lo pendiente con contadores (FR-50). El botón «Avisos» indica cuántos quedan sin leer. | UI-03, UI-18 |
| Visibilidad del estado y feedback | Siempre se explica por qué algo está pendiente o retenido, con el motivo concreto (FR-18), y qué pasará al confirmar. | UI-10, UI-12, UI-13, UI-15 |
| Visibilidad del estado y feedback | Cada envío muestra canal, destinatario, versión de plantilla y resultado; los errores técnicos muestran su identificador para poder buscarlo en la auditoría (NFR-09). | UI-14, UI-26, UI-27 |
| Prevención de errores | La emisión se bloquea mientras falte un dato fiscal y se dice cuál falta, con un enlace a la ficha para completarlo (FR-20). | UI-13 |
| Prevención de errores | Toda acción masiva muestra el número exacto de afectados antes de ejecutarse; las de alto impacto piden escribir ese número y la aprobación de otra persona (FR-31). | UI-07, UI-25 |
| Prevención de errores | Los botones de las acciones no permitidas se deshabilitan y explican el motivo (autoaprobación, serie en uso, categoría con datos asociados) en lugar de fallar después. | UI-10, UI-21, UI-28 |
| Prevención de errores | Confirmaciones solo donde aportan seguridad (NFR-03): borrar un borrador, inactivar un contacto, desactivar una cuenta, operaciones excepcionales y acciones masivas. El resto de cambios se guarda sin preguntar y se puede revisar en la línea temporal. | UI-05, UI-12, UI-15, UI-24, UI-25 |
| Eficiencia y simplicidad | Autocompletado de país, moneda, vencimiento y tarifa (FR-30) y cálculo del prorrateo en el propio formulario, para cumplir el minuto de NFR-01. | UI-06, UI-12 |
| Eficiencia y simplicidad | Buscador global en la barra superior, filtros guardados y favoritos para llegar a un cliente o factura en uno o dos clics (NFR-02, FR-28, FR-44). | UI-04, UI-11 |
| Eficiencia y simplicidad | Una sola bandeja para todas las aprobaciones, con pestañas por tipo, en lugar de una pantalla por caso de uso. | UI-10 |
| Accesibilidad | Todos los controles tienen etiqueta visible y se pueden usar con teclado en un orden lógico (de arriba abajo y de izquierda a derecha); los diálogos atrapan el foco y se cierran con Escape (NFR-19). | Todas |
| Accesibilidad | El estado nunca se indica solo con color: siempre hay texto (por ejemplo, «VENCIDA» además del borde rojo, «✘ Datos fiscales del cliente»). El diseño definitivo debe mantener un contraste mínimo de 4,5:1. | Todas |
| Accesibilidad | El diseño admite zoom del navegador hasta el 200 % y en pantallas estrechas pasa a una columna con menú desplegable (NFR-04, NFR-19). | UI-03 (versión móvil) y todas |

## 6. Coherencia con el diseño del sistema
Cada acción de la interfaz llama a la API REST, que delega en el componente del bloque correspondiente de la arquitectura de la Entrega 2. La tabla relaciona cada caso de uso con la pantalla y la operación del diagrama de clases actualizado (`entrega2_updated/diagrama_clases.puml`) y, cuando interviene, con el patrón de diseño de `PatronesDiseno.md`.

| Caso de uso | Pantalla y acción | Componente / operación del diseño | Requisito |
|---|---|---|---|
| CU-30 | UI-01 / Entrar | Seguridad transversal, `UserAdmin`; `Usuario.iniciarSesion()`, `ConfiguracionSistema.admiteCorreo()` | FR-06, NFR-08 |
| CU-30 FA-1 | UI-02 / Enviar enlace, Guardar contraseña | `UserAdmin`; `Usuario.recuperarContrasena()` | FR-06, NFR-17 |
| CU-29 | UI-03 / Abrir asunto | `DailyWork`; consultas de `Factura`, `MovimientoCobro`, `Comunicacion`, `SolicitudDescuento`, `AprobacionFactura` y `Tarea` | FR-50 |
| CU-15 | UI-04, UI-11 / Buscar, guardar filtro | `ClientMgmt`, `BillingEngine`; `FiltroGuardado.aplicar()`, control de ámbito en servidor | FR-28, NFR-07 |
| CU-01 | UI-06 / Guardar cliente | `ClientMgmt`; `Cliente.darDeAlta()`, `Cliente.comprobarDuplicado()`, `Suscripcion.calcularProrrateo()` con `PoliticaPrimerPeriodo` (PD-08 Strategy) | FR-03, FR-11, FR-27 |
| CU-01 FA-1 a FA-3 | UI-05, UI-06 / Editar, contactos, etiquetas | `Cliente.editar()`, `Contacto.desactivar()`, `ClienteContacto`, `Cliente.etiquetar()` | FR-04, FR-33, FR-44 |
| CU-01 FA-4 | UI-06 / Excepción comercial | `ExcepcionComercial`; `Suscripcion.asignarPolitica()` (PD-08 Strategy) | FR-47, BR-18 |
| CU-03 | UI-07 / Previsualizar, confirmar | `CSVImport`; `ImportacionCSV.validar()`, `previsualizar()`, `confirmar()`, `cancelar()`; `FilaImportacion.estado` | FR-08 |
| CU-04 | UI-05 / Añadir y completar tarea | `TasksExc`; `Tarea.completar()` | FR-32 |
| CU-05 | UI-08 / Confirmar | `SubMgmt`; `Suscripcion.pausar()`, `reactivar()`, `darDeBaja()` | FR-09, FR-16 |
| CU-06 | UI-10 / Aprobar o rechazar revisión | `PricingDisc`; `RevisionTarifaAnual.aprobar()`, `rechazar()` | FR-10 |
| CU-07 | UI-09 / Enviar solicitud | `PricingDisc`; `UsuarioOperativo.solicitarDescuento()`, `SolicitudDescuento.superaUmbral()` | FR-18 |
| CU-08, CU-09 | UI-10 / Aprobar, rechazar, escalar | `PricingDisc`; `Administrador.aprobarDescuento()`, `SolicitudDescuento.aprobar()`, `rechazar()`, `escalar()`, `Superadministrador.resolverEscalado()` | FR-18, BR-12 |
| CU-10 | UI-12 / Guardar borrador | `BillingEngine`; `LineaFactura.calcularImporte()`, `Factura.calcularTotales()`, `Factura.detectarCausaRetencion()` | FR-02, FR-13 |
| CU-12 | UI-13 / Confirmar emisión | `BillingEngine`; `FachadaFacturacion.emitirFactura()` (PD-03 Facade), que usa `Factura.validarDatosFiscales()`, `SerieFacturacion.asignarSiguienteNumero()` y `Factura.generarPDF()` (SEC_04) | FR-01, FR-12, FR-20, BR-10 |
| CU-13 | UI-10 / Decidir factura retenida | `ApprovalsRect`; `Administrador.aprobarFacturaRetenida()`, `AprobacionFactura.aprobar()`, `rechazar()`, `solicitarInformacion()` | FR-13 |
| CU-14 | UI-15 / Confirmar o enviar a aprobación | `ApprovalsRect`; `OperacionExcepcional.aprobar()`, `ejecutar()`, `FacturaRectificativa`, `Factura.anular()` | FR-19, FR-45 |
| CU-15 FA-2 | UI-11, UI-14 / Descargar PDF | Motor documental; `Factura.documentoPDF` por enlace autenticado | FR-12, NFR-17 |
| CU-16 FA-2 | UI-16 / Movimientos pendientes | `Reconcil`; `FachadaCobros.ejecutarTarea()` y `notificarCobro()`, que reciben los cobros a través de `SistemaPagos` (PD-01 Adapter) | FR-15 |
| CU-17 | UI-16 / Asociar, deshacer | `Reconcil`; `FachadaCobros.verMovimientosPendientes()`, `seleccionarMovimiento()`, `asociar()`, `revertirConciliacion()` (PD-03 Facade, SEC_06 y SEC_06b) | FR-15, FR-21, FR-22 |
| CU-18 FA-1 | UI-14, UI-17 / Reenviar | `CommsMgr`; `Comunicacion.reenviar()`, `FabricaCanal.enviar()` (PD-04 Factory Method) y `CanalEmail` como adaptador del correo (PD-02 Adapter) | FR-46 |
| CU-19 | UI-17 / Corregir contacto, reenviar, cerrar | `CanalEmail.procesarAviso()` (PD-02), `Comunicacion.registrarResultado()`, que avisa a `NotificadorUsuarios` y `GestorIncidencias` (PD-06 Observer); `Incidencia.resolver()` | FR-23 |
| CU-21 | UI-14 / Suspender o reanudar recordatorios | `CommsMgr`; `SuspensionRecordatorios` (motivo, fecha de revisión), `reanudar()` | FR-05 |
| CU-22 | UI-23 / Previsualizar, guardar versión | `CommsMgr`; `PlantillaComunicacion.previsualizar()`, nueva versión | FR-26, BR-11 |
| CU-23 | UI-18 / Leída, resuelta, preferencias | `DailyWork`; `Notificacion.marcarLeida()`, `marcarResuelta()`, `Usuario.preferenciasNotificacion` | FR-24 |
| CU-24 | UI-22 / Confirmar alerta | `ReglaAlerta` (tipo, umbral, activa), `evaluar()` | FR-42 |
| CU-25 | UI-17 / Crear incidencia, comentar con mención | `IssuesMgr`; `Incidencia`, `Comentario`; la mención avisa mediante PD-06 Observer | FR-34, FR-35, FR-36, BR-20 |
| CU-26 | UI-19 / Generar, exportar, regenerar | `ReportsDash`, workers; `Informe.generar()`, `exportar()`, `regenerar()` | FR-25, FR-37 |
| CU-27 | UI-20 / Filtrar, desglosar | `ReportsDash`; consultas de `Factura`, `MovimientoCobro` y `ObjetivoFacturacion` | FR-29 |
| CU-28 | UI-21 / Modificar objetivo, categorías | `ReportsDash`; `ObjetivoFacturacion.modificar()`, `CentroCoste` | FR-40, FR-41 |
| CU-31 | UI-24 / Invitar, cambiar rol, desactivar, reasignar | `UserAdmin`; `Administrador.invitarUsuario()`, `cambiarRol()`, `Usuario.desactivar()`, `Cliente.cambiarResponsable()` | FR-07, FR-32 |
| CU-32 | UI-25 / Confirmar acción, revertir | `UserAdmin`; `AccionMasiva.mostrarAlcance()`, `EjecutorAccionesMasivas.ejecutar()`, `revertir()`, `ReasignarClientes`, `EtiquetarClientes` (PD-07 Command) | FR-31 |
| CU-33 | UI-26 / Ver detalle de error | Monitorización; `EjecucionTarea` (estado, resumen, errores), `Comunicacion` EN_COLA, `EventoAuditoria.idError` | FR-38, FR-48 |
| CU-34 | UI-27 / Filtrar, abrir evento | Auditoría; `Superadministrador.consultarAuditoria()`, `EventoAuditoria` | NFR-09 |
| CU-35, CU-36 | UI-28 / Guardar cambios | `SysConfig`; `Superadministrador.modificarConfiguracion()`, `ConfiguracionSistema.validar()` y `recargar()` (PD-05 Singleton), `SerieFacturacion`, `Impuesto`, `RangoTarifa` | FR-01, FR-05, FR-17, FR-39 |

### Contrato de interfaz de sistema (complementario, si resulta útil)
Se documentan las tres operaciones por las que actores que no son personas entran en el sistema. No se proponen protocolos nuevos: son las entradas que la arquitectura de la Entrega 2 ya prevé en la API REST y en los adaptadores.

**1. Consulta de deuda por un sistema externo (CU-37)**
- Operación / proveedor / consumidor: consultar la deuda pendiente de un cliente / API REST de Turbine (`ExtControl`) / sistema externo autorizado (CRM o ERP).
- Entradas (tipo, formato, origen): identificador del cliente (texto) en la ruta de la petición; credencial de la API en la cabecera; petición HTTPS.
- Salidas (tipo, formato, destino): JSON con el cliente, sus facturas pendientes (número, fecha de vencimiento, total, saldo pendiente y moneda) y la deuda total por moneda; importes como texto decimal para no perder céntimos (NFR-06).
- Precondiciones y postcondiciones: credencial válida y con permiso sobre ese cliente; la consulta no modifica datos y queda registrada (CU-37 paso 6).
- Errores y restricciones; protocolo si procede: credencial inválida (401, FE-1), sin permiso (403, FE-2), operación prohibida como modificar una recurrencia (403, FE-3, BR-21), petición mal formada (400, FE-4). HTTPS obligatorio (NFR-17).

**2. Aviso de cobro del sistema de pagos (CU-16)**
- Operación / proveedor / consumidor: `FachadaCobros.notificarCobro()` / Turbine / Stripe o Revolut a través de su adaptador (PD-01 Adapter).
- Entradas (tipo, formato, origen): evento del proveedor con su identificador, importe, moneda, fecha, concepto y referencia, en el formato propio del proveedor. El adaptador lo convierte en un `MovimientoCobro`.
- Salidas (tipo, formato, destino): confirmación de recepción al proveedor; `MovimientoCobro` registrado y conciliado automáticamente si la referencia es clara.
- Precondiciones y postcondiciones: el evento procede de la fuente configurada. Después, el movimiento queda CONCILIADO o PENDIENTE_CONCILIACION y aparece en UI-16.
- Errores y restricciones; protocolo si procede: evento duplicado, que se descarta sin contarlo dos veces por la unicidad de (fuente, id externo) (CU-16 FE-1); fallo de la integración, que se registra con su identificador y se recupera en la consulta periódica (FE-2).

**3. Aviso de entrega o rebote del proveedor de correo (CU-18, CU-19)**
- Operación / proveedor / consumidor: `CanalEmail.procesarAviso(idComunicacion, estado)` / Turbine / proveedor de correo (PD-02 Adapter).
- Entradas (tipo, formato, origen): identificador de la comunicación, que viajó como dato del mensaje, y estado del proveedor (por ejemplo «delivered» o «bounced»).
- Salidas (tipo, formato, destino): `Comunicacion.registrarResultado()` con ENTREGADA o REBOTADA; en un rebote, la notificación al responsable y la incidencia de entrega (PD-06 Observer), visibles en UI-03, UI-17 y UI-18.
- Precondiciones y postcondiciones: la comunicación existe y estaba ENVIADA. Un rebote no marca la factura como notificada (FR-23).
- Errores y restricciones; protocolo si procede: un aviso de una comunicación desconocida o con un estado no reconocido se registra como error de integración (UI-26) y no cambia ningún dato.

## 7. Revisión del diseño
**Método.** No se ha hecho una evaluación con usuarios reales ni una evaluación heurística formal con evaluadores externos. La revisión ha sido interna y ha consistido en tres comprobaciones:
1. Cobertura. Se ha comprobado que cada caso de uso de la Entrega 1 con actor humano tiene al menos una pantalla, y que cada flujo alternativo y de excepción tiene una respuesta en la tabla de situaciones o en la de elementos.
2. Coherencia con la Entrega 2. Se ha comprobado que cada acción de la interfaz corresponde a una operación del diagrama de clases actualizado o a un componente de la arquitectura (sección 6), y que los estados que se muestran son los valores de las enumeraciones del diseño.
3. Repaso de los requisitos de usabilidad y accesibilidad (NFR-01 a NFR-05 y NFR-19) pantalla por pantalla.

**Problemas detectados y cambios realizados.**

| Problema detectado | Cambio realizado |
|---|---|
| Las aprobaciones de CU-06, CU-08, CU-09, CU-13 y CU-14 FA-3 llevaban a cinco pantallas casi iguales | Se unifican en una sola bandeja con pestañas por tipo (UI-10) |
| CU-11, CU-16, CU-18, CU-20 y CU-37 no tienen actor humano, pero sus resultados tienen que verse | No tienen pantalla propia; sus resultados se muestran en UI-03, UI-14, UI-16, UI-17 y UI-26, y sus entradas se documentan como contrato de interfaz (sección 6) |
| En el boceto de la acción masiva, el número de afectados no coincidía con la selección del listado | Se corrige para que el diálogo muestre el mismo número que la selección de UI-04 |
| El primer modelo de navegación en un solo diagrama era ilegible | Se divide en cuatro diagramas (general, clientes, facturación y aprobaciones y cobros) |
| La emisión podía fallar tarde por un dato fiscal | La vista previa (UI-13) comprueba los datos antes de confirmar y bloquea el botón con el motivo |

**Pendiente.** Validar los bocetos con usuarios de TurbineH (por ejemplo, con las tareas de NFR-01 cronometradas) y aplicar la identidad visual corporativa (NFR-05) en un prototipo de mayor fidelidad.
