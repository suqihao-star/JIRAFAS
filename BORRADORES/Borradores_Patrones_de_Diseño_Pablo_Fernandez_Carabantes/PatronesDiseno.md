# Patrones de diseno
**Equipo:** Jirafas · **Versión:** 1.0

## 1. Resumen

Los patrones se han elegido a partir de problemas concretos del diseno de la Entrega 2, no por cubrir todas las categorías. Cada uno se aplica sobre clases que ya existían o sobre clases nuevas que se han añadido al diagrama de clases actualizado (`entrega2_updated/diagrama_clases.puml`).

| ID | Patrón | Categoría | Problema concreto | Elemento afectado |
|---|---|---|---|---|
| PD-01 | Adapter | Estructural | Stripe y Revolut tienen interfaces y formatos de datos distintos a los que espera el sistema | `SistemaPagos`, `AdaptadorStripe`, `AdaptadorRevolut` (bloque D) |
| PD-02 | Adapter | Estructural | El proveedor de correo tiene su propia librería, su formato de mensaje y sus propios estados de entrega y rebote, distintos de los de `Comunicacion` | `CanalEnvio`, `CanalEmail`, `ClienteApiCorreo` (bloque D) |
| PD-03 | Facade | Estructural | Emitir una factura o conciliar un cobro exige llamar a muchas clases en un orden delicado, y la API no debería conocerlas todas | `FachadaFacturacion` (bloque C), `FachadaCobros` (bloque D) |
| PD-04 | Factory Method | Creacional | Cada comunicación se envía por correo o por WhatsApp, y el código de envío no debe llenarse de condicionales por canal | `FabricaCanal`, `CanalEnvio` y sus implementaciones (bloque D) |
| PD-05 | Singleton | Creacional | Varios módulos leen los mismos parámetros de configuración y todos deben ver los mismos valores | `ConfiguracionSistema` (bloque F) |
| PD-06 | Observer | Comportamiento | Un rebote de correo o una mención deben avisar a usuarios y abrir incidencias sin que el origen conozca a quién avisa | `SujetoObservable`, `ObservadorEvento`, `Comunicacion`, `Comentario` (bloques D, E y F) |
| PD-07 | Command | Comportamiento | Las acciones masivas deben mostrar su alcance, ejecutarse y poder deshacerse por completo | `AccionMasiva`, `EjecutorAccionesMasivas` (bloque F) |
| PD-08 | Strategy | Comportamiento | El importe del primer periodo de una suscripción cambia según la excepción comercial aprobada | `Suscripcion`, `PoliticaPrimerPeriodo` (bloque B) |

**Patrones estudiados que no se aplican.** Composite, porque no hay jerarquías parte-todo que se recorran igual (las composiciones UML del diseno, como factura y líneas, no son árboles). Decorator y Bridge, porque no hay funcionalidades que se combinen ni dos dimensiones que varíen a la vez. Proxy, porque el control de acceso lo hace la seguridad transversal de la API. Abstract Factory, porque no hay familias de objetos relacionados. Builder y Prototype, porque ninguna creación es lo bastante compleja ni se copian objetos. State, porque los estados de factura son una enumeración y el comportamiento por estado lo controlan pocas operaciones. Template Method, porque no hay algoritmos con pasos comunes y pasos variables. Mediator e Iterator, porque no hay objetos que se comuniquen entre todos ni colecciones propias que recorrer.

## 2. Documentación de cada aplicación

### PD-01. Adapter en la integración con Stripe y Revolut

**Contexto y trazabilidad:** bloque D, componente `Reconcil` de la arquitectura. Casos de uso CU-16 (registrar movimiento de cobro) y CU-17 (conciliar pagos). Requisitos FR-15 (conectarse con Stripe o Revolut y poder incorporar otras fuentes de pago) y BR-06 (las integraciones externas deben estar encapsuladas para aislar el modelo de factura de cambios de proveedor).

**Problema de diseno:** el sistema necesita obtener los pagos como objetos `MovimientoCobro`, con importes en `Decimal` (NFR-06) y su fuente, identificador externo, moneda y referencia. Cada proveedor entrega los pagos con su propia librería y su propio formato: Stripe, por ejemplo, da los importes en céntimos y las fechas en segundos, y Revolut usa otros métodos y otros datos. Si `FachadaCobros` llamara directamente a cada librería, tendría que conocer los dos formatos, tendría condicionales por proveedor y, al añadir otra fuente de pago o cambiar de proveedor, habría que modificar la lógica de cobros. Eso es justo lo que prohíbe BR-06.

**Intención y justificación:** Adapter convierte la interfaz de una clase en otra que el cliente espera. Aquí el sistema define la interfaz que necesita (`SistemaPagos.consultarPagos()`), que ya existía en la Entrega 2, y cada proveedor tiene un adaptador que traduce su librería a esa interfaz. Favorece el bajo acoplamiento y el principio abierto/cerrado: el código de cobros no cambia cuando cambia el proveedor. Es preferible a llamar a la librería directamente porque concentra en una sola clase todo lo que depende de cada proveedor.

**Participantes:**

| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| Client | `FachadaCobros` | Pide los pagos nuevos y los registra como movimientos de cobro |
| Target | `SistemaPagos` | Interfaz que espera el sistema: `consultarPagos(desde)` devuelve `MovimientoCobro` |
| Adapter | `AdaptadorStripe`, `AdaptadorRevolut` | Implementan `SistemaPagos`, llaman a su librería y convierten cada pago en un `MovimientoCobro` |
| Adaptee | `ClienteApiStripe`, `ClienteApiRevolut` | Librerías externas de cada proveedor, con su interfaz propia (no se modifican) |

**Estructura:** ([fuente](../sources/PD-01_adapter_clases.puml))

![PD-01 Adapter, diagrama de clases](../diagrams/PD-01_adapter_clases.svg)

**Comportamiento:** el Planificador lanza la consulta periódica de pagos (J3, CU-16 FA-1). `FachadaCobros` llama a `consultarPagos()` sin saber qué proveedor hay detrás. El adaptador de Stripe pide los cargos a su librería, pasa la fecha a segundos y, por cada cargo, crea un `MovimientoCobro` con `fuente = STRIPE`, el identificador del cargo y el importe pasado de céntimos a `Decimal`. Después, la fachada comprueba duplicados con `esDuplicado()` como en la Entrega 2. ([fuente](../sources/PD-01_adapter_secuencia.puml))

![PD-01 Adapter, diagrama de secuencia](../diagrams/PD-01_adapter_secuencia.svg)

**Consecuencias:** el dominio no depende de ningún proveedor y la conversión de formatos está en un único sitio por proveedor. Un cambio futuro concreto: FR-15 pide poder incorporar otras fuentes de pago (la enumeración `FuenteCobro` ya tiene el valor `OTRA`); bastaría con un adaptador nuevo que implemente `SistemaPagos`, sin tocar `FachadaCobros`, `MovimientoCobro` ni `Conciliacion`. Como coste, hay una clase más por proveedor, y si un proveedor cambia su librería hay que mantener su adaptador.

**Integración:** se añaden al bloque D `AdaptadorStripe`, `AdaptadorRevolut` y las librerías externas (`ClienteApiStripe`, `ClienteApiRevolut`, con estereotipo «externa») en el [diagrama de clases actualizado](../entrega2_updated/diagrama_clases.puml). La arquitectura de la Entrega 2 ya incluía el componente «Adaptador Stripe / Revolut» y la decisión «Puertos y adaptadores», así que no cambia. El modelo de datos tampoco cambia: los movimientos se siguen guardando en `MOVIMIENTO_COBRO`.

### PD-02. Adapter en el envío de correos y los avisos del proveedor de correo

**Contexto y trazabilidad:** bloque D, componente `CommsMgr` y componente «Adaptador correo electrónico» de la arquitectura. Casos de uso CU-18 (enviar comunicación al cliente: pasos 4 a 6, FE-1 correo rebotado y FE-2 proveedor no disponible) y CU-19 (gestionar rebote de correo: pasos 1 y 2). Requisitos BR-06 (las integraciones externas principales, entre ellas el correo, deben estar encapsuladas para aislar el modelo de cambios de proveedor), FR-46 (registrar canal, intento y resultado de cada envío) y FR-23 (si un correo rebota, avisar al responsable y crear una incidencia de entrega).

**Problema de diseno:** el sistema trabaja con objetos `Comunicacion` (tipo, idioma, destinatario, PDF adjunto) y con sus propios estados (`ENVIADA`, `ENTREGADA`, `REBOTADA`, `FALLIDA`). El proveedor de correo tiene su propia librería: pide el mensaje en su formato, devuelve su propio identificador y avisa de las entregas y los rebotes con sus propios códigos (por ejemplo, «delivered» o «bounced»). Si `Comunicacion` o las fachadas usaran esa librería directamente, el formato del proveedor se extendería por el bloque D y cambiar de proveedor obligaría a modificar la lógica de comunicaciones, que es lo que prohíbe BR-06. Además, la Entrega 2 ya tenía el componente «Adaptador correo electrónico» en la arquitectura, pero ninguna clase lo representaba en el diagrama de clases.

**Intención y justificación:** igual que en PD-01, Adapter convierte la interfaz de una clase en otra que el cliente espera. La interfaz que espera el sistema ya existía en la Entrega 2: `CanalEnvio.enviar(c)`. `CanalEmail` la implementa y traduce en los dos sentidos: al enviar, convierte la `Comunicacion` en el mensaje del proveedor; al recibir un aviso, convierte el estado del proveedor en el estado de la comunicación y llama a `registrarResultado()`. Se aprovecha que `CanalEmail` ya es el producto concreto de PD-04, así que no hace falta otra clase: el objeto que crea la fábrica es el propio adaptador. Favorece el bajo acoplamiento y el principio abierto/cerrado.

**Participantes:**

| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| Client | `FabricaCanal` (en concreto, `FabricaCanalEmail`) | Usa el canal que crea a través de la interfaz `CanalEnvio`; no conoce la librería del proveedor |
| Target | `CanalEnvio` | Interfaz que espera el sistema: `enviar(c)` |
| Adapter | `CanalEmail` | Implementa `CanalEnvio`; convierte la comunicación en el mensaje del proveedor y traduce sus avisos con `procesarAviso()` |
| Adaptee | `ClienteApiCorreo` | Librería externa del proveedor de correo, con su propia interfaz y sus propios estados (no se modifica) |

**Estructura:** ([fuente](../sources/PD-02_adapter_correo_clases.puml))

![PD-02 Adapter, diagrama de clases](../diagrams/PD-02_adapter_correo_clases.svg)

**Comportamiento:** al enviar una factura (CU-18), la fábrica llama a `enviar(c)` de `CanalEmail`. El adaptador convierte la comunicación en un mensaje del proveedor con `convertir(c)` (destinatario, plantilla en el idioma de la comunicación y PDF adjunto) e incluye el identificador de la comunicación como dato del mensaje. Después llama a `enviarMensaje(m)` de la librería. Si el proveedor no responde, `enviar(c)` devuelve falso y la comunicación queda en cola para reintentar el envío (CU-18 FE-2). Más tarde el proveedor avisa de que el correo ha rebotado (CU-19, paso 1): `procesarAviso(idComunicacion, "bounced")` traduce «bounced» a REBOTADA y llama a `registrarResultado("REBOTADA")` de la comunicación, que desde ahí sigue como en PD-06. Un aviso «delivered» se traduce a ENTREGADA (CU-19, paso 8). ([fuente](../sources/PD-02_adapter_correo_secuencia.puml))

![PD-02 Adapter, diagrama de secuencia](../diagrams/PD-02_adapter_correo_secuencia.svg)

**Consecuencias:** todo lo que depende del proveedor de correo está en una sola clase, y el resto del bloque D solo conoce `CanalEnvio` y los estados propios de `Comunicacion`. Un cambio futuro concreto: si Turbine cambia de proveedor de correo, solo cambia `CanalEmail` (su librería y la traducción de estados), sin tocar `Comunicacion`, las fábricas, las fachadas ni los observadores de PD-06. Como costes, `CanalEmail` tiene dos papeles (producto concreto en PD-04 y adaptador aquí), la traducción de estados hay que mantenerla si el proveedor cambia sus códigos, y el identificador de la comunicación tiene que viajar en el mensaje para poder relacionar cada aviso con su comunicación.

**Integración:** en el bloque D, `CanalEmail` (que se añade por PD-04) incluye además el atributo `api` y las operaciones `procesarAviso()` y `convertir()`. Se añade la librería externa `ClienteApiCorreo` (estereotipo «externa») con las dependencias `CanalEmail ..> ClienteApiCorreo : traduce` y `CanalEmail ..> Comunicacion : registra el aviso`, en el [diagrama de clases actualizado](../entrega2_updated/diagrama_clases.puml). En PD-06 (Observer), quien llama a `registrarResultado()` cuando llega un rebote es `CanalEmail`. La arquitectura no cambia: `CanalEmail` es la clase del componente «Adaptador correo electrónico». El modelo de datos tampoco cambia: el resultado se guarda en `COMUNICACION.estado` y el identificador que viaja en el mensaje es `id_comunicacion`.

### PD-03. Facade en la facturación y los cobros

**Contexto y trazabilidad:** bloques C y D, componentes `BillingEngine` y `Reconcil`. Casos de uso CU-11, CU-12 (facturación) y CU-16, CU-17 (cobros). Requisitos BR-07 y FR-49 (la API aplica las mismas reglas que la interfaz) y BR-09, BR-10 (emisión inmutable y numeración).

**Problema de diseno:** emitir una factura no es una sola llamada. Hay que comprobar la autorización, validar los datos fiscales, detectar si debe quedar retenida, numerar dentro de una sección crítica, emitir, generar el PDF, registrar la auditoría y enviar la factura, en ese orden (SEC_04). Conciliar un cobro tiene una cadena parecida. Sin una fachada, la API REST tendría que conocer todas esas clases y el orden correcto, y una llamada desde un sistema externo podría saltarse un paso. Además, en la Entrega 2 estas coordinaciones aparecían en las secuencias como `:Sistema`, sin una clase responsable en el diagrama de clases.

**Intención y justificación:** Facade proporciona una interfaz unificada y sencilla para un subsistema complejo. `FachadaFacturacion` y `FachadaCobros` ofrecen una operación por cada petición de usuario (`emitirFactura`, `asociar`, `revertirConciliacion`…) y dentro coordinan a las clases del dominio. Así la web y los sistemas externos entran por el mismo sitio y con las mismas reglas (BR-07). Las reglas siguen estando en las clases del dominio (`Factura.validarDatosFiscales()`, `SerieFacturacion.asignarSiguienteNumero()`…); la fachada solo decide el orden y los límites de la transacción.

**Participantes:**

| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| Client | `ApiRest` (componente API REST de la arquitectura) | Recibe las peticiones de la web y de los sistemas externos y las delega en la fachada |
| Facade | `FachadaFacturacion`, `FachadaCobros` | Ofrecen operaciones simples y coordinan el subsistema en el orden correcto |
| Clases del subsistema | `Factura`, `SerieFacturacion`, `AprobacionFactura`, `EjecucionTarea`, `FabricaCanal`, `EventoAuditoria`, `SistemaPagos`, `MovimientoCobro`, `Conciliacion` | Aplican cada regla de negocio; no saben que existe la fachada |

**Estructura:** ([fuente](../sources/PD-03_facade_clases.puml))

![PD-03 Facade, diagrama de clases](../diagrams/PD-03_facade_clases.svg)

`ResultadoOperacion` recoge el resultado explícito que ya se usaba en SEC_04 (correcto, o error con su causa e identificador).

**Comportamiento:** el usuario pide emitir un borrador. La API solo llama a `emitirFactura(idFactura)`. Dentro, la fachada comprueba la autorización, valida los datos fiscales, comprueba que no hay causa de retención, numera y emite dentro de la sección crítica, registra la auditoría y envía la factura. El diagrama muestra el camino principal; los flujos alternativos y de error son los de SEC_04. ([fuente](../sources/PD-03_facade_secuencia.puml))

![PD-03 Facade, diagrama de secuencia](../diagrams/PD-03_facade_secuencia.svg)

**Consecuencias:** la API y el dominio quedan desacoplados, y el orden de los pasos está en un único sitio. Un cambio futuro concreto: si se añade otro punto de entrada (por ejemplo, otra integración por la API de CU-37), usará la misma fachada y aplicará las mismas reglas sin repetir código. Como coste, la fachada podría crecer hasta convertirse en una clase que lo hace todo; para evitarlo, solo coordina y las reglas se quedan en las clases del dominio, y hay una fachada por subsistema en lugar de una para todo.

**Integración:** se añaden `FachadaFacturacion` y `ResultadoOperacion` al bloque C y `FachadaCobros` al bloque D. Las operaciones privadas de las fachadas son los automensajes que en la Entrega 2 hacía `:Sistema` (`comprobarAutorizacion`, `buscarFacturaPorReferencia`, `registrarDiferenciaPendiente`…). En las secuencias actualizadas, la línea de vida «control» pasa a ser `:FachadaFacturacion` en SEC_03 y SEC_04, y `:FachadaCobros` en SEC_05, SEC_06 y SEC_06b. Además, `FachadaCobros.asociar()` recibe los importes asignados, que era una de las diferencias documentadas en la Entrega 2. En la arquitectura no aparece ningún componente nuevo: cada fachada es la entrada de su módulo.

### PD-04. Factory Method en los canales de envío

**Contexto y trazabilidad:** bloque D, componente `CommsMgr`. Caso de uso CU-18 (enviar comunicación al cliente), usado por CU-12 y CU-20. Requisitos FR-46 (envío por correo y, si hay consentimiento, por WhatsApp de forma simulada, registrando canal, intento y resultado), FR-35 y BR-06.

**Problema de diseno:** cada `Comunicacion` tiene un `canal` (EMAIL o WHATSAPP_SIMULADO) y se envía por un objeto que implementa `CanalEnvio`. Si cada sitio que envía tuviera que decidir qué clase crear («si es correo, crea un canal de correo; si es WhatsApp…»), el código de envío de facturas, recordatorios y reenvíos se llenaría de condicionales, y al cambiar un canal habría que tocarlos todos. Es el mismo problema que el ejemplo de notificaciones visto en clase, aquí sobre la interfaz `CanalEnvio`, que ya existía en la Entrega 2.

**Intención y justificación:** Factory Method define una interfaz para crear objetos y deja que las subclases decidan qué clase concreta crean. `FabricaCanal` declara `crearCanal()` y ofrece `enviar(c)`, que crea el canal y envía. Cada fábrica concreta sabe qué canal crear. La comunicación solo conoce su fábrica. Favorece el principio abierto/cerrado: un canal nuevo no obliga a modificar el código que envía.

**Participantes:**

| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| Client | `Comunicacion` | Pide a su fábrica que la envíe; no conoce el canal concreto |
| Creator | `FabricaCanal` | Declara `crearCanal()` y usa el canal creado en `enviar(c)` |
| ConcreteCreator | `FabricaCanalEmail`, `FabricaCanalWhatsApp` | Crean `CanalEmail` o `CanalWhatsApp` |
| Product | `CanalEnvio` | Interfaz común: `enviar(c)` |
| ConcreteProduct | `CanalEmail`, `CanalWhatsApp` | Envían por correo o por WhatsApp simulado; `CanalEmail` es además el adaptador de la librería de correo (PD-02) |

**Estructura:** ([fuente](../sources/PD-04_factory_method_clases.puml))

![PD-04 Factory Method, diagrama de clases](../diagrams/PD-04_factory_method_clases.svg)

**Comportamiento:** al emitirse una factura se crea su comunicación de tipo FACTURA con canal EMAIL, y se le asigna la fábrica de su canal. Cuando se envía, la comunicación llama a `enviar(c)` de su fábrica, la fábrica crea un `CanalEmail` con `crearCanal()` y le pasa la comunicación. El resultado se registra con `registrarResultado()`, igual que en la Entrega 2 (FR-46). Si el contacto tiene consentimiento, se crea otra comunicación con canal WHATSAPP_SIMULADO y su propia fábrica. ([fuente](../sources/PD-04_factory_method_secuencia.puml))

![PD-04 Factory Method, diagrama de secuencia](../diagrams/PD-04_factory_method_secuencia.svg)

**Consecuencias:** el envío no depende de los canales concretos. Un cambio futuro concreto: FR-46 dice que WhatsApp es simulado; cuando se conecte a un servicio real solo cambiará `CanalWhatsApp` (o su fábrica), sin tocar `Comunicacion` ni las fachadas. Como coste, hay dos clases por canal (fábrica y producto).

**Integración:** se añaden al bloque D `FabricaCanal`, sus dos fábricas y los dos canales. La dependencia «se envía por» entre `Comunicacion` y `CanalEnvio` se sustituye por la asociación `Comunicacion "0..*" --> "1" FabricaCanal : fabrica`. `CanalEmail` es a la vez el adaptador del proveedor de correo, que ya aparecía en la arquitectura (ver PD-02). El modelo de datos no cambia: el canal se sigue guardando en `COMUNICACION.canal`.

### PD-05. Singleton en la configuración del sistema

**Contexto y trazabilidad:** bloque F, componente `SysConfig`. Casos de uso CU-35 y CU-36 (configurar facturación, tarifas, recordatorios y funciones inteligentes). La configuración la usan otros bloques: el umbral de descuento (FR-18, CU-08), el umbral de importe alto (FR-13, CU-12), los días de recordatorio (CU-20) y el dominio corporativo (CU-31).

**Problema de diseno:** `ConfiguracionSistema` es única para todo el sistema (en el modelo de datos ya es una tabla de una sola fila). Si cada módulo creara su propio objeto de configuración, podría quedarse con valores antiguos después de que el Superadministrador cambie un parámetro, y un descuento o una retención se decidirían con umbrales distintos según el módulo.

**Intención y justificación:** Singleton asegura que una clase tenga una sola instancia y da un punto de acceso global a ella. El constructor de `ConfiguracionSistema` pasa a ser privado y se obtiene siempre con `obtenerInstancia()`. Cuando el Superadministrador modifica la configuración, se llama a `recargar()` y todos los módulos ven los nuevos valores, porque comparten el mismo objeto.

**Participantes:**

| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| Singleton | `ConfiguracionSistema` | Guarda su única instancia (`instancia`), la ofrece con `obtenerInstancia()` y la actualiza con `recargar()` |
| Clientes | `SolicitudDescuento`, `Factura`, `Administrador`, `Superadministrador` | Leen los parámetros desde la única instancia |

**Estructura:** ([fuente](../sources/PD-05_singleton_clases.puml))

![PD-05 Singleton, diagrama de clases](../diagrams/PD-05_singleton_clases.svg)

**Comportamiento:** cuando `SolicitudDescuento.superaUmbral()` necesita el umbral, pide la configuración con `ConfiguracionSistema.obtenerInstancia()` y lee `umbralDescuento`. Si el Superadministrador cambia el umbral (CU-35), se guarda en la base de datos y se llama a `recargar()`; la siguiente solicitud ya compara con el valor nuevo. No se incluye diagrama de secuencia porque la colaboración es una sola llamada.

**Consecuencias:** todos los módulos usan los mismos parámetros. Un cambio futuro concreto: si se añade un parámetro nuevo en CU-36, se añade un atributo en un único sitio y todos los módulos lo ven. Como costes, es un estado global, lo que complica las pruebas (hay que reiniciar la instancia entre pruebas), y si la aplicación se ejecuta en varios procesos cada uno tiene su propia instancia, así que cada proceso debe recargarla al cambiar la configuración. La fuente de verdad sigue siendo la fila de `CONFIGURACION_SISTEMA`.

**Integración:** en el bloque F, `ConfiguracionSistema` añade el atributo estático `instancia`, el constructor privado y las operaciones `obtenerInstancia()` y `recargar()`. Se añaden al diagrama las dependencias de los clientes hacia ella. El modelo de datos no cambia.

### PD-06. Observer en los avisos por rebotes y menciones

**Contexto y trazabilidad:** bloques D y E, componentes `CommsMgr`, `IssuesMgr` y `DailyWork`. Casos de uso CU-19 (gestionar rebote de correo, que incluye CU-25), CU-23 (notificaciones y canales) y CU-25 (incidencias y comentarios). Requisitos FR-46 (registrar el resultado de cada envío), FR-23 (si un correo rebota, el sistema avisa al responsable del cliente y crea una incidencia de entrega), FR-24 (el responsable interno recibe los eventos relevantes, según sus preferencias) y FR-36 (una mención genera una notificación).

**Problema de diseno:** cuando un correo rebota, hay que avisar al responsable interno del cliente y abrir una incidencia de entrega. Cuando un comentario menciona a alguien, hay que avisarle. Si `Comunicacion` (bloque D) y `Comentario` hicieran esto directamente, tendrían que conocer `Notificacion`, `Incidencia` y las preferencias de cada usuario, y cada reacción nueva obligaría a modificarlas. El cobro y el envío quedarían acoplados al seguimiento.

**Intención y justificación:** Observer define una dependencia uno a muchos para que, cuando un objeto cambia, sus dependientes reciban el aviso automáticamente. `Comunicacion` y `Comentario` son sujetos: solo saben que tienen observadores que implementan `ObservadorEvento`. `NotificadorUsuarios` y `GestorIncidencias` deciden qué hacer con cada evento. Favorece el bajo acoplamiento y la inversión de dependencias: los sujetos dependen de una interfaz, no de las clases de seguimiento.

**Participantes:**

| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| Subject | `SujetoObservable` | Guarda los observadores y les avisa con `notificar(e)` |
| ConcreteSubject | `Comunicacion`, `Comentario` | Avisan cuando una comunicación rebota (`REBOTE_CORREO`) o cuando un comentario menciona a un usuario (`MENCION`) |
| Observer | `ObservadorEvento` | Interfaz con `actualizar(e)` |
| ConcreteObserver | `NotificadorUsuarios`, `GestorIncidencias` | Crean la `Notificacion` para el responsable o el mencionado según sus preferencias; abren la `Incidencia` de entrega ante un rebote |
| (evento) | `EventoDominio` | Lleva el tipo de evento y qué elemento lo originó |

**Estructura:** ([fuente](../sources/PD-06_observer_clases.puml))

![PD-06 Observer, diagrama de clases](../diagrams/PD-06_observer_clases.svg)

**Comportamiento:** el proveedor de correo avisa de que el correo de una factura ha rebotado (CU-19, paso 1) y `CanalEmail`, que hace de adaptador (PD-02), traduce el aviso. `Comunicacion.registrarResultado()` cambia su estado a REBOTADA, crea un `EventoDominio` de tipo `REBOTE_CORREO` y llama a `notificar(e)`. El notificador crea la notificación para el responsable interno del cliente y el gestor de incidencias abre una incidencia de tipo ENTREGA. La comunicación no sabe nada de notificaciones ni de incidencias. Los observadores se suscriben cuando la capa de aplicación crea la comunicación o el comentario. ([fuente](../sources/PD-06_observer_secuencia.puml))

![PD-06 Observer, diagrama de secuencia](../diagrams/PD-06_observer_secuencia.svg)

**Consecuencias:** los bloques D y E quedan desacoplados en este punto. Un cambio futuro concreto: FR-24 permite recibir avisos en un resumen diario; bastaría con otro observador que acumule los eventos para el resumen, sin tocar `Comunicacion` ni `Comentario`. Como costes, el orden en que se avisa a los observadores no está garantizado y el flujo es menos evidente al leer el código, por eso se documenta con el diagrama de secuencia.

**Integración:** se añaden al bloque F `SujetoObservable`, `ObservadorEvento`, `EventoDominio` y la enumeración `TipoEvento`, por ser elementos transversales. `Comunicacion` (D) y `Comentario` (E) heredan de `SujetoObservable`, y `NotificadorUsuarios` y `GestorIncidencias` se añaden al bloque E. La asociación «genera» entre `Comentario` y `Notificacion` se mantiene, porque guarda de qué comentario sale cada notificación. El modelo de datos no cambia: los eventos no se guardan; las notificaciones y las incidencias ya tienen su tabla.

### PD-07. Command en las acciones masivas

**Contexto y trazabilidad:** bloque F, componente `UserAdmin`. Caso de uso CU-32 (ejecutar acción masiva), con FA-2 (alto impacto: aprobación de otra persona) y FE-3 (si falla, se revierte todo). Requisitos FR-31 (mostrar el número exacto de elementos antes de ejecutar y exigir controles) y BR-12.

**Problema de diseno:** CU-32 pone como ejemplos reasignar clientes o etiquetarlos. Todas las acciones siguen el mismo ciclo: mostrar el alcance, confirmar, ejecutar sobre todos los elementos, registrar la auditoría y, si algo falla a mitad, deshacer lo hecho. En la Entrega 2, `AccionMasiva` era una sola clase con un `tipo` de texto; cada acción nueva habría obligado a añadir casos a `confirmar()` y `revertir()` dentro de la misma clase.

**Intención y justificación:** Command encapsula una petición como un objeto, de forma que se pueda ejecutar, guardar o deshacer. Cada acción masiva es un objeto que sabe ejecutarse (`confirmar()`) y deshacerse (`revertir()`). `EjecutorAccionesMasivas` aplica los controles comunes (selección vacía, alto impacto, reversión en caso de fallo) sin saber qué hace cada acción. Favorece el principio abierto/cerrado y separa quien lanza la acción de quien la ejecuta.

**Participantes:**

| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| Client | `Administrador` | Elige la acción y los elementos |
| Invoker | `EjecutorAccionesMasivas` | Muestra el alcance, pide confirmación, exige aprobación si es de alto impacto, ejecuta y revierte si falla; guarda el historial |
| Command | `AccionMasiva` (abstracta) | Declara `mostrarAlcance()`, `confirmar()` y `revertir()` |
| ConcreteCommand | `ReasignarClientes`, `EtiquetarClientes` | Ejecutan la acción y guardan lo necesario para deshacerla |
| Receiver | `Cliente` | Hace el cambio real: `cambiarResponsable()`, `etiquetar()`, `quitarEtiqueta()` |

**Estructura:** ([fuente](../sources/PD-07_command_clases.puml))

![PD-07 Command, diagrama de clases](../diagrams/PD-07_command_clases.svg)

**Comportamiento:** el Administrador reasigna dos clientes a otro responsable. El ejecutor pide el alcance y muestra «se modificarán 2 clientes». Tras la confirmación llama a `confirmar()`. El primer cliente cambia de responsable, pero el segundo falla; entonces el ejecutor llama a `revertir()` y el primer cliente recupera su responsable anterior, de modo que ningún cliente queda modificado (FE-3). Si todo va bien, se registra un `EventoAuditoria` con los valores anteriores y nuevos. ([fuente](../sources/PD-07_command_secuencia.puml))

![PD-07 Command, diagrama de secuencia](../diagrams/PD-07_command_secuencia.svg)

**Consecuencias:** todas las acciones masivas tienen los mismos controles y la misma forma de deshacerse. Un cambio futuro concreto: una acción masiva nueva será una subclase de `AccionMasiva` con su `confirmar()` y su `revertir()`, y los controles de FR-31 se aplicarán sin escribirlos otra vez. Como coste, hay una clase por tipo de acción, y cada una tiene que guardar el estado anterior para poder deshacerse; para revertir después de terminar se usan los `valoresAnteriores` que ya guarda `EventoAuditoria`.

**Integración:** en el bloque F, `AccionMasiva` pasa a ser abstracta, con `confirmar()` y `revertir()` abstractas; se añaden `ReasignarClientes`, `EtiquetarClientes` y `EjecutorAccionesMasivas`. En el bloque A, `Cliente` añade `etiquetar(e)` y `quitarEtiqueta(e)`, que trabajan sobre su atributo `etiquetas`. El modelo de datos no cambia: `ACCION_MASIVA.tipo` distingue la subclase y las etiquetas ya tenían sus tablas.

### PD-08. Strategy en el importe del primer periodo

**Contexto y trazabilidad:** bloque B, componente `SubMgmt`. Casos de uso CU-01 (alta con excepción comercial, FA-4) y CU-11 (FA-2 y FA-4 de la generación recurrente). Requisitos FR-11 y BR-17 (regla de prorrateo única y documentada), BR-18 y FR-47 (excepciones comerciales: primer mes gratuito, sin prorrateo, inicio futuro).

**Problema de diseno:** el importe del primer periodo depende de la excepción comercial aprobada. Sin excepción se aplica la regla única de prorrateo. Con «sin prorrateo», el mes de alta no se cobra y la mensualidad completa empieza el mes siguiente. Con «primer mes gratuito», no se cobra la primera mensualidad (especificación de CU-11). En la Entrega 2 esta decisión estaba en un `alt` de SEC_03, dentro de `:Sistema`. Con condicionales, cada excepción nueva obliga a modificar el cálculo, y la regla de BR-17 queda mezclada con las excepciones.

**Intención y justificación:** Strategy define una familia de algoritmos, encapsula cada uno y los hace intercambiables. Cada forma de calcular el primer periodo es una clase que implementa `PoliticaPrimerPeriodo`. `Suscripcion` guarda la política que le corresponde y `calcularProrrateo()` le delega el cálculo. Así la regla única de BR-17 está en una sola clase (`ProrrateoEstandar`) y se puede probar por separado.

**Participantes:**

| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| Context | `Suscripcion` | Guarda su política y le delega el cálculo en `calcularProrrateo(periodo)` |
| Strategy | `PoliticaPrimerPeriodo` | Interfaz con `calcularImporte(s, periodo)` |
| ConcreteStrategy | `ProrrateoEstandar`, `SinProrrateo`, `PrimerMesGratis` | Regla única de prorrateo; mes de alta sin cobro; primera mensualidad gratis |

**Estructura:** ([fuente](../sources/PD-08_strategy_clases.puml))

![PD-08 Strategy, diagrama de clases](../diagrams/PD-08_strategy_clases.svg)

**Comportamiento:** cuando se aprueba una excepción comercial con efecto económico (CU-01 FA-4, aprobada mediante CU-08), la suscripción recibe su política con `asignarPolitica(p)`. Si no hay excepción aprobada, su política es `ProrrateoEstandar`. Al generar la primera factura, `calcularProrrateo(periodo)` llama a `calcularImporte()` de la política; con `PrimerMesGratis` devuelve 0. «Inicio futuro» no usa estrategia porque no cambia el importe, sino la fecha en que la suscripción empieza a facturar. ([fuente](../sources/PD-08_strategy_secuencia.puml))

![PD-08 Strategy, diagrama de secuencia](../diagrams/PD-08_strategy_secuencia.svg)

**Consecuencias:** desaparecen los condicionales por excepción y la regla de prorrateo queda aislada. Un cambio futuro concreto: si el cliente concreta el caso límite de BR-17 (por ejemplo, el alta el último día del mes), solo se modifica `ProrrateoEstandar`. Como coste, alguien tiene que elegir la política; se hace una sola vez, al aprobarse la excepción.

**Integración:** en el bloque B se añaden `PoliticaPrimerPeriodo` y sus tres implementaciones, la asociación `Suscripcion "0..*" --> "1" PoliticaPrimerPeriodo : politica` y la operación `Suscripcion.asignarPolitica(p)`. `calcularProrrateo(periodo)` mantiene su firma, así que SEC_01 y SEC_03 siguen siendo válidos. El modelo de datos no cambia: la política se deduce de `EXCEPCION_COMERCIAL.tipo` y `aprobada`.

## 3. Evolución del diseno

| Artefacto anterior | Cambio | Motivo / patrón | Versión o enlace actualizado |
|---|---|---|---|
| Diagrama de clases, bloque D | Nuevos `AdaptadorStripe`, `AdaptadorRevolut`, `ClienteApiStripe`, `ClienteApiRevolut` | PD-01 | [diagrama_clases.puml](../entrega2_updated/diagrama_clases.puml), [bloque D](../entrega2_updated/diagrama_clases_bloque_D.puml) |
| Diagrama de clases, bloque D | `CanalEmail` incluye además `api`, `procesarAviso()` y `convertir()`; nueva librería externa `ClienteApiCorreo` | PD-02 | [bloque D](../entrega2_updated/diagrama_clases_bloque_D.puml) |
| Diagrama de clases, bloques C y D | Nuevas `FachadaFacturacion`, `FachadaCobros` y `ResultadoOperacion` | PD-03 | [bloque C](../entrega2_updated/diagrama_clases_bloque_C.puml), [bloque D](../entrega2_updated/diagrama_clases_bloque_D.puml) |
| Secuencias SEC_03, SEC_04, SEC_05, SEC_06 y SEC_06b | La línea de vida «control» `:Sistema` pasa a ser `:FachadaFacturacion` o `:FachadaCobros`; sus automensajes son operaciones privadas de la fachada | PD-03 | [secuencias](../entrega2_updated/secuencias/) |
| Diagrama de clases, bloque D | Nuevas `FabricaCanal`, `FabricaCanalEmail`, `FabricaCanalWhatsApp`, `CanalEmail`, `CanalWhatsApp`; «se envía por» se sustituye por la asociación `fabrica` | PD-04 | [bloque D](../entrega2_updated/diagrama_clases_bloque_D.puml) |
| `ConfiguracionSistema` (bloque F) | Instancia estática, constructor privado, `obtenerInstancia()` y `recargar()` | PD-05 | [bloque F](../entrega2_updated/diagrama_clases_bloque_F.puml) |
| Diagrama de clases, bloques D, E y F | Nuevos `SujetoObservable`, `ObservadorEvento`, `EventoDominio`, `TipoEvento`, `NotificadorUsuarios`, `GestorIncidencias`; `Comunicacion` y `Comentario` heredan de `SujetoObservable` | PD-06 | [bloque E](../entrega2_updated/diagrama_clases_bloque_E.puml), [bloque F](../entrega2_updated/diagrama_clases_bloque_F.puml) |
| `AccionMasiva` (bloque F) y `Cliente` (bloque A) | `AccionMasiva` abstracta; nuevas `ReasignarClientes`, `EtiquetarClientes`, `EjecutorAccionesMasivas`; `Cliente.etiquetar()` y `Cliente.quitarEtiqueta()` | PD-07 | [bloque A](../entrega2_updated/diagrama_clases_bloque_A.puml), [bloque F](../entrega2_updated/diagrama_clases_bloque_F.puml) |
| `Suscripcion` (bloque B) | Nueva `PoliticaPrimerPeriodo` con tres implementaciones; `Suscripcion.asignarPolitica()` | PD-08 | [bloque B](../entrega2_updated/diagrama_clases_bloque_B.puml) |
| Modelo entidad-relación y arquitectura | Sin cambios: las clases nuevas son comportamiento y no añaden tablas ni componentes | Todos | Entrega 2 |

Las vistas por bloque actualizadas se han comprobado contra el diagrama completo: tienen los mismos atributos, operaciones y relaciones.
