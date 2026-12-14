# Cambios respecto a la Entrega 2

Esta carpeta contiene los artefactos de la Entrega 2 que cambian por la aplicación de los patrones de diseño (ver `report/PatronesDiseno.md`). El resto de artefactos de la Entrega 2 (modelo entidad-relacion, arquitectura y las demas secuencias) no cambian.

## Diagrama de clases

Archivos: `diagrama_clases.puml` (completo) y `diagrama_clases_bloque_A.puml` a `diagrama_clases_bloque_F.puml`. Imágenes en `img/`.

| Bloque | Cambio | Patrón |
|---|---|---|
| A | `Cliente` añade `etiquetar(e)` y `quitarEtiqueta(e)` | PD-07 Command |
| B | Nuevas `PoliticaPrimerPeriodo`, `ProrrateoEstandar`, `SinProrrateo`, `PrimerMesGratis`; `Suscripcion` añade `asignarPolitica(p)` y la asociación `politica` | PD-08 Strategy |
| C | Nuevas `FachadaFacturacion` y `ResultadoOperacion` | PD-03 Facade |
| D | Nueva `FachadaCobros` | PD-03 Facade |
| D | Nuevos `AdaptadorStripe`, `AdaptadorRevolut`, `ClienteApiStripe`, `ClienteApiRevolut` | PD-01 Adapter |
| D | Nuevas `FabricaCanal`, `FabricaCanalEmail`, `FabricaCanalWhatsApp`, `CanalEmail`, `CanalWhatsApp`; la dependencia «se envía por» de `Comunicacion` a `CanalEnvio` se sustituye por la asociación `fabrica` hacia `FabricaCanal` | PD-04 Factory Method |
| D | `CanalEmail` (nueva por PD-04) incluye además `api`, `procesarAviso(idComunicacion, estado)` y `convertir(c)`; nueva `ClienteApiCorreo` («externa») | PD-02 Adapter |
| D y E | `Comunicacion` y `Comentario` heredan de `SujetoObservable`; nuevos `NotificadorUsuarios` y `GestorIncidencias` en E | PD-06 Observer |
| F | Nuevos `SujetoObservable`, `ObservadorEvento`, `EventoDominio` y la enumeración `TipoEvento` | PD-06 Observer |
| F | `ConfiguracionSistema` añade la instancia estática, el constructor privado, `obtenerInstancia()` y `recargar()` | PD-05 Singleton |
| F | `AccionMasiva` pasa a ser abstracta; nuevos `ReasignarClientes`, `EtiquetarClientes` y `EjecutorAccionesMasivas` | PD-07 Command |


## Diagramas de secuencia

Archivos en `secuencias/`. El cambio común es el nombre de la línea de vida «control»: `:Sistema` pasa a ser la fachada que coordina el caso de uso. Sus automensajes (`comprobarAutorizacion`, `buscarFacturaPorReferencia`…) son ahora operaciones privadas de esa fachada en el diagrama de clases.

| Diagrama | Antes | Ahora |
|---|---|---|
| SEC_03 CU-11 Generar facturas recurrentes | `:Sistema`; un `alt` de FA-4 decide si el periodo está exento por una excepción comercial | `:FachadaFacturacion`; además, por PD-08 Strategy, la fachada llama a `calcularProrrateo(periodo)`, la política de la suscripción calcula el importe y un importe 0 indica periodo exento |
| SEC_04 CU-12 Emitir factura | `:Sistema` | `:FachadaFacturacion` |
| SEC_05 CU-16 Registrar cobro | `:Sistema` | `:FachadaCobros` |
| SEC_06 CU-17 Conciliar pagos | `:Sistema` | `:FachadaCobros` |
| SEC_06b CU-17 FA-3 Deshacer conciliación | `:Sistema` | `:FachadaCobros` |

SEC_01, SEC_02 y SEC_07 no cambian: siguen usando `:Sistema` como controlador de la capa de aplicación, como se explicó en la Entrega 2.
