/*
 * Raíz de composición: crea el almacenamiento, el reloj, los adaptadores, las fábricas, los observadores,
 * el ejecutor de acciones masivas y las fachadas, y los conecta. Las vistas solo reciben las fachadas.
 */
(function (T) {
  'use strict';
  const {
    Almacen, Reloj, ConfiguracionSistema, Planificador, FachadaSesion, FachadaClientes, FachadaFacturacion, FachadaCobros,
    FachadaSeguimiento, FachadaAdministracion, NotificadorUsuarios, GestorIncidencias, EjecutorAccionesMasivas,
    ClienteApiStripe, ClienteApiRevolut, AdaptadorStripe, AdaptadorRevolut, ClienteApiCorreo, FabricaCanalEmail, FabricaCanalWhatsApp,
  } = T;

  class Sistema {
    /**
     * @param opciones.almacen  Almacen (pruebas) o AlmacenLocal (navegador)
     * @param opciones.horaFija hora fija para que las pruebas sean reproducibles
     */
    constructor(opciones = {}) {
      const almacen = opciones.almacen || new Almacen();
      const reloj = new Reloj(almacen, opciones.horaFija || null);
      const ctx = { almacen, reloj, sistema: this, comoSistema: false };
      ctx.observadores = [new NotificadorUsuarios(almacen, reloj), new GestorIncidencias(almacen, reloj)]; // PD-06
      ctx.ejecutorAcciones = new EjecutorAccionesMasivas(almacen, reloj); // PD-07 Invoker
      // Los datos de las APIs simuladas viven en el almacén; los envoltorios se crean al usarlos.
      Object.defineProperties(ctx, {
        apis: { get: () => ({ stripe: new ClienteApiStripe(almacen.externos.stripe), revolut: new ClienteApiRevolut(almacen.externos.revolut), correo: new ClienteApiCorreo(almacen.externos.correo) }) },
        sistemasPagos: { get: () => [new AdaptadorStripe(ctx.apis.stripe), new AdaptadorRevolut(ctx.apis.revolut)] }, // PD-01
        fabricas: { get: () => ({ EMAIL: new FabricaCanalEmail(ctx.apis.correo, (id) => almacen.comunicacion(id)), WHATSAPP_SIMULADO: new FabricaCanalWhatsApp(almacen.externos.whatsapp) }) }, // PD-04
      });
      this.ctx = ctx;
      this.almacen = almacen;
      this.reloj = reloj;
      this.fachadaSesion = new FachadaSesion(ctx);
      this.fachadaClientes = new FachadaClientes(ctx);
      this.fachadaFacturacion = new FachadaFacturacion(ctx); // PD-03
      this.fachadaCobros = new FachadaCobros(ctx); // PD-03
      this.fachadaSeguimiento = new FachadaSeguimiento(ctx);
      this.fachadaAdministracion = new FachadaAdministracion(ctx);
      this.planificador = new Planificador(this);
    }
    /** Carga el estado guardado o, si no hay, los datos de demostración. */
    static iniciar(opciones = {}) {
      const s = new Sistema(opciones);
      if (opciones.datosIniciales === false) { s.almacen.estado.hoy = opciones.hoy || '2026-12-08'; ConfiguracionSistema.obtenerInstancia().recargar({}); return s; }
      if (!s.almacen.cargar()) s.cargarDatosIniciales();
      ConfiguracionSistema.obtenerInstancia().recargar(s.almacen.configuracion); // PD-05: la única instancia lee su fila
      return s;
    }
    cargarDatosIniciales() {
      this.almacen.borrar();
      T.cargarDatosIniciales(this);
      ConfiguracionSistema.obtenerInstancia().recargar(this.almacen.configuracion);
      this.almacen.guardar();
    }
    /** Las fachadas, que son lo único que usan las vistas. */
    get fachadas() {
      return { sesion: this.fachadaSesion, clientes: this.fachadaClientes, facturacion: this.fachadaFacturacion, cobros: this.fachadaCobros, seguimiento: this.fachadaSeguimiento, administracion: this.fachadaAdministracion };
    }
  }

  T.Sistema = Sistema;
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
