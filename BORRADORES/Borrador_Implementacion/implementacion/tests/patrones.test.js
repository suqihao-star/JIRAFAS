/* Una prueba (al menos) por patrón de PatronesDiseno.md, con las mismas clases y roles. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { T, sistemaDemo, entrar, ANA, MARTA } = require('./ayuda.js');

test('PD-01 Adapter de pagos: Stripe y Revolut se usan a través de SistemaPagos', () => {
  const stripe = new T.ClienteApiStripe({ cargos: [{ id: 'ch_1', amount: 121000, currency: 'eur', status: 'succeeded', created: Date.parse('2026-12-08T08:00:00Z') / 1000, description: 'Pago', metadata: { factura: 'F2026-000064' } }, { id: 'ch_2', amount: 500, currency: 'eur', status: 'failed', created: Date.parse('2026-12-08T08:00:00Z') / 1000 }] });
  const revolut = new T.ClienteApiRevolut({ transacciones: [{ id: 'rv_1', state: 'completed', created_at: '2026-12-08T09:30:00Z', reference: 'F2026-000101', legs: [{ amount: '1000.50', currency: 'EUR', description: 'BRISA' }] }] });
  const sistemas = [new T.AdaptadorStripe(stripe), new T.AdaptadorRevolut(revolut)];
  sistemas.forEach((s) => assert.ok(s instanceof T.SistemaPagos)); // Target
  const [deStripe, deRevolut] = sistemas.map((s) => s.consultarPagos('2026-12-01T00:00'));
  // Cada Adaptee tiene su formato (céntimos y segundos / texto y fecha ISO); el Client recibe siempre MovimientoCobro.
  assert.equal(deStripe.length, 1, 'el cargo fallido no se convierte');
  assert.ok(deStripe[0] instanceof T.MovimientoCobro);
  assert.equal(deStripe[0].importe.formatear(), '1.210,00');
  assert.equal(deStripe[0].referencia, 'F2026-000064');
  assert.equal(deStripe[0].fuente, 'STRIPE');
  assert.ok(deRevolut[0] instanceof T.MovimientoCobro);
  assert.equal(deRevolut[0].importe.centimos, 100050);
  assert.equal(deRevolut[0].fuente, 'REVOLUT');
  // El Client (FachadaCobros) concilia sin saber de qué proveedor viene cada pago.
  const s = sistemaDemo();
  entrar(s, MARTA);
  const r = s.fachadaCobros.consultarPagos();
  assert.equal(r.nuevos, 2);
  assert.ok(r.conciliados >= 2);
  assert.equal(s.almacen.facturaPorNumero('F2026-000101').cobrado.formatear(), '1.000,00');
});

test('PD-02 Adapter de correo: CanalEmail adapta ClienteApiCorreo', () => {
  const datos = { enviados: [], disponible: true };
  const coms = {};
  const canal = new T.CanalEmail(new T.ClienteApiCorreo(datos), (id) => coms[id]);
  assert.ok(canal instanceof T.CanalEnvio);
  const c = new T.Comunicacion({ id: 'cm-1', idFactura: 'f', idCliente: 'c', numeroFactura: 'F2026-000123', tipo: 'FACTURA', correoDestinatario: 'pagos@alfa.es', asunto: 'Factura', cuerpo: 'Hola' });
  coms[c.id] = c;
  assert.equal(canal.enviar(c), true);
  const m = datos.enviados[0];
  assert.deepEqual(Object.keys(m).filter((k) => ['to', 'subject', 'html', 'attachments', 'custom_args'].includes(k)).sort(), ['attachments', 'custom_args', 'html', 'subject', 'to']);
  assert.equal(m.to[0].email, 'pagos@alfa.es'); // formato del proveedor, distinto del dominio
  // El aviso del proveedor («bounced») se traduce al estado del dominio.
  canal.procesarAviso('cm-1', 'bounced', '2026-12-08T10:00');
  assert.equal(c.estado, T.EstadoComunicacion.REBOTADA);
  // Si el proveedor no está disponible, el envío queda en cola (FR-35).
  datos.disponible = false;
  assert.equal(canal.enviar(new T.Comunicacion({ id: 'cm-2', correoDestinatario: 'x@y.es', tipo: 'FACTURA' })), false);
});

test('PD-03 Facade: FachadaFacturacion.emitirFactura ejecuta SEC_04 con una sola llamada', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  const borrador = s.fachadaFacturacion.buscarFacturas({}).find((x) => x.cliente.nombreComercial === 'Hidro Sur').factura;
  const serie = s.almacen.lista('series')[0];
  const antes = serie.ultimoNumero;
  const auditoria = s.almacen.lista('auditoria').length;
  const r = s.fachadaFacturacion.emitirFactura(borrador.id);
  assert.equal(r.correcto, true);
  assert.equal(borrador.numero, 'F2026-' + String(antes + 1).padStart(6, '0')); // numeración correlativa (BR-07)
  assert.ok(borrador.documentoPDF.startsWith('FACTURA ' + borrador.numero)); // PDF
  assert.equal(borrador.datosFiscalesEmision.razonSocial, 'Hidro Sur S.A.'); // datos fijados (BR-09)
  assert.ok(s.almacen.lista('comunicaciones').some((c) => c.idFactura === borrador.id && c.estado === 'ENVIADA')); // envío
  assert.ok(s.almacen.lista('auditoria').length > auditoria); // auditoría
  // FachadaCobros también es una fachada: una llamada asocia el cobro y actualiza factura y movimiento.
  const m = s.almacen.lista('movimientos').find((x) => x.concepto.includes('ALFA RENOVABLES'));
  const f = s.almacen.facturaPorNumero('F2026-000123');
  assert.equal(s.fachadaCobros.asociar(m.id, [{ idFactura: f.id, importe: '1210' }]).correcto, true);
  assert.equal(f.estado, 'PAGADA');
});

test('PD-04 Factory Method: cada fábrica crea su canal y Comunicacion no conoce la clase concreta', () => {
  const datos = { enviados: [], disponible: true };
  const fEmail = new T.FabricaCanalEmail(new T.ClienteApiCorreo(datos), () => null);
  const registro = [];
  const fWhats = new T.FabricaCanalWhatsApp(registro);
  [fEmail, fWhats].forEach((f) => assert.ok(f instanceof T.FabricaCanal));
  assert.ok(fEmail.crearCanal() instanceof T.CanalEmail);
  assert.ok(fWhats.crearCanal() instanceof T.CanalWhatsApp);
  const c1 = new T.Comunicacion({ id: 'a', correoDestinatario: 'x@y.es', tipo: 'FACTURA', numeroFactura: 'F1' });
  const c2 = new T.Comunicacion({ id: 'b', correoDestinatario: 'x@y.es', tipo: 'FACTURA', numeroFactura: 'F2', canal: 'WHATSAPP_SIMULADO' });
  c1.asignarFabrica(fEmail); c2.asignarFabrica(fWhats);
  c1.enviar('2026-12-08T09:00'); c2.enviar('2026-12-08T09:00');
  assert.equal(datos.enviados.length, 1);
  assert.equal(registro.length, 1);
  assert.equal(c1.estado, 'ENVIADA');
  assert.throws(() => new T.FabricaCanal().crearCanal(), /abstracta/);
});

test('PD-05 Singleton: una sola ConfiguracionSistema y todos los módulos ven el cambio', () => {
  const s = sistemaDemo();
  const a = T.ConfiguracionSistema.obtenerInstancia();
  assert.equal(a, T.ConfiguracionSistema.obtenerInstancia());
  assert.throws(() => new T.ConfiguracionSistema(), /Singleton/);
  const sus = s.almacen.suscripcion('s-brisa');
  const d = new T.SolicitudDescuento({ tipo: 'PORCENTAJE', valor: '20', idSuscripcion: sus.id });
  assert.equal(d.superaUmbral(sus.precioVigente), true); // umbral 15 %
  entrar(s, 'jorge.pena@turbineh.com');
  s.fachadaAdministracion.guardarConfiguracion({ umbralDescuento: '25' }); // UI-28 → recargar()
  assert.equal(a.umbralDescuento, '25');
  assert.equal(d.superaUmbral(sus.precioVigente), false); // el dominio lee la misma instancia
});

test('PD-06 Observer: un rebote avisa al responsable y abre una incidencia (una sola por factura)', () => {
  const s = sistemaDemo();
  entrar(s, ANA);
  const f = s.almacen.facturaPorNumero('F2026-000118');
  const [c] = s.fachadaFacturacion._enviar(f, 'AVISO_IMPAGO');
  assert.ok(c instanceof T.SujetoObservable);
  const avisos = s.almacen.lista('notificaciones').length;
  const incid = s.almacen.lista('incidencias').length;
  s.fachadaFacturacion.procesarAvisoCorreo(c.id, 'bounced');
  assert.equal(s.almacen.lista('notificaciones').length, avisos + 1); // NotificadorUsuarios
  const nueva = s.almacen.lista('incidencias').at(-1);
  assert.equal(s.almacen.lista('incidencias').length, incid + 1); // GestorIncidencias
  assert.equal(nueva.tipo, 'ENTREGA');
  assert.equal(nueva.idResponsable, 'u-ana');
  // CU-19 FA-1: otro rebote de la misma factura no abre una segunda incidencia.
  const [c2] = s.fachadaFacturacion._enviar(f, 'AVISO_IMPAGO');
  s.fachadaFacturacion.procesarAvisoCorreo(c2.id, 'bounced');
  assert.equal(s.almacen.lista('incidencias').length, incid + 1);
  // Comentario también es sujeto: una mención avisa al mencionado.
  s.fachadaSeguimiento.comentar(nueva.id, 'Lo miro con @marta.gil');
  assert.ok(s.almacen.lista('notificaciones').some((n) => n.idDestinatario === 'u-marta' && /mencionado/.test(n.mensaje)));
  // Los datos de demostración ya muestran el caso: INC-0042 la abrió el Observer.
  assert.ok(s.almacen.lista('incidencias').some((i) => i.codigo === 'INC-0042' && i.tipo === 'ENTREGA'));
});

test('PD-07 Command: AccionMasiva con ejecutar y deshacer a través de EjecutorAccionesMasivas', () => {
  const s = sistemaDemo();
  const usuario = entrar(s, MARTA);
  const clientes = ['c-cierzo', 'c-brisa'].map((id) => s.almacen.cliente(id));
  const cmd = new T.ReasignarClientes({ id: 'am-1', idsElementos: clientes.map((c) => c.id), idSolicitante: usuario.id, idNuevoResponsable: 'u-marta', nombreNuevoResponsable: 'Marta Gil' });
  assert.ok(cmd instanceof T.AccionMasiva);
  assert.equal(cmd.mostrarAlcance(), 2);
  s.ctx.ejecutorAcciones.ejecutar(cmd, clientes, usuario);
  assert.deepEqual(clientes.map((c) => c.idResponsable), ['u-marta', 'u-marta']);
  s.ctx.ejecutorAcciones.deshacer(cmd, clientes, usuario);
  assert.deepEqual(clientes.map((c) => c.idResponsable), ['u-ana', 'u-ana']);
  assert.equal(cmd.estado, 'REVERTIDA');
  assert.ok(s.almacen.lista('auditoria').some((e) => e.entidad === 'AccionMasiva' && /Deshacer/i.test(e.accion)));
});

test('PD-08 Strategy: la Suscripcion delega el primer periodo en su PoliticaPrimerPeriodo', () => {
  const precio = T.Dinero.de('1000');
  const politicas = [new T.ProrrateoEstandar(), new T.SinProrrateo(), new T.PrimerMesGratis()];
  politicas.forEach((p) => assert.ok(p instanceof T.PoliticaPrimerPeriodo));
  const s = new T.Suscripcion({ id: 's', plan: 'P', precioVigente: precio, fechaInicio: '2026-12-15' });
  // Cada estrategia recibe el contexto (la suscripción) y calcula el importe del primer periodo.
  assert.deepEqual(politicas.map((p) => p.calcularImporte(s).formatear()), ['548,39', '0,00', '0,00']);
  assert.equal(s.calcularProrrateo('2026-12').formatear(), '548,39'); // por defecto, estándar
  s.asignarPolitica(new T.SinProrrateo()); // se cambia en ejecución al aprobar la excepción
  assert.equal(s.calcularProrrateo('2026-12').formatear(), '0,00');
  assert.equal(s.calcularProrrateo('2027-01').formatear(), '1.000,00'); // fuera del primer periodo, la mensualidad
  assert.throws(() => s.asignarPolitica({}), /Política no válida/);
  // Al aprobar la excepción en la bandeja (CU-01 FA-4) se asigna la estrategia a la suscripción.
  const sis = sistemaDemo();
  entrar(sis, MARTA);
  const item = sis.fachadaAdministracion.bandejaAprobaciones().find((x) => x.tipo === 'excepcion');
  sis.fachadaAdministracion.decidir('excepcion', item.id, 'aprobar');
  const susBruma = sis.almacen.suscripcionesDe(item.idCliente)[0];
  assert.ok(susBruma.politica instanceof T.PrimerMesGratis);
});
