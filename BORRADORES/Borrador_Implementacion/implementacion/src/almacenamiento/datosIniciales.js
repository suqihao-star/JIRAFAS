/*
 * Datos de demostración, coherentes con los bocetos (UI-01 a UI-28): mismos usuarios, clientes, facturas clave
 * (F2026-000123, INC-0042…) y fecha de trabajo (martes 8/12/2026).
 * Casi todo se genera con las propias fachadas y el planificador (generación mensual, cobros, rebotes,
 * retenciones), de modo que el estado inicial sale de la lógica real y no de valores escritos a mano.
 *
 * Corrección respecto al prototipo: Alfa Renovables tiene la excepción «sin prorrateo» aprobada y se dio de alta
 * el 14/10, así que, según CU-11 FA-4, octubre no se cobra y la mensualidad completa empieza en noviembre
 * (el prototipo facturaba octubre completo).
 */
(function (T) {
  'use strict';
  const {
    Usuario, Cliente, Contacto, Suscripcion, Factura, LineaFactura, SerieFacturacion, Impuesto, RangoTarifa, PlantillaComunicacion,
    ObjetivoFacturacion, CentroCoste, ReglaAlerta, Incidencia, Comunicacion, MovimientoCobro, ExcepcionComercial, SinProrrateo,
    Dinero, Fecha, EstadoUsuario, EstadoCliente, TipoFactura, EstadoFactura, TipoComunicacion, EstadoComunicacion, TipoIncidencia,
    TipoExcepcion, Prioridad, TipoAlerta, TipoCentroCoste, FuenteCobro, ConfiguracionSistema, EstadoIncidencia,
  } = T;

  const CLAVE = 'Turbine2026!';

  T.cargarDatosIniciales = function cargarDatosIniciales(sistema) {
    const a = sistema.almacen, ctx = sistema.ctx, reloj = sistema.reloj;
    const F = sistema.fachadas;
    const dia = (f) => reloj.fijar(f);
    const como = (u, fn) => { const antes = a.estado.sesion; a.estado.sesion = u.id; try { return fn(); } finally { a.estado.sesion = antes; } };
    const sistemaHace = (fn) => { ctx.comoSistema = true; try { return fn(); } finally { ctx.comoSistema = false; } };

    dia('2026-10-01');
    a.configuracion = { ...ConfiguracionSistema.VALORES_POR_DEFECTO };
    ConfiguracionSistema.obtenerInstancia().recargar(a.configuracion);

    /* ---------------- usuarios (UI-24) */
    const ana = a.agregar('usuarios', Usuario.crear('Usuario operativo', { id: 'u-ana', nombre: 'Ana Ruiz', correoCorporativo: 'ana.ruiz@turbineh.com', contrasena: CLAVE }));
    const marta = a.agregar('usuarios', Usuario.crear('Administrador', { id: 'u-marta', nombre: 'Marta Gil', correoCorporativo: 'marta.gil@turbineh.com', contrasena: CLAVE }));
    const jorge = a.agregar('usuarios', Usuario.crear('Superadministrador', { id: 'u-jorge', nombre: 'Jorge Peña', correoCorporativo: 'jorge.pena@turbineh.com', contrasena: CLAVE, dobleFactorActivo: true }));
    a.agregar('usuarios', Usuario.crear('Usuario operativo', { id: 'u-pedro', nombre: 'Pedro Lara', correoCorporativo: 'pedro.lara@turbineh.com', estado: EstadoUsuario.INVITADO }));
    a.agregar('tokens', { id: 'act-pedro', token: 'act-pedro', tipo: 'ACTIVACION', idUsuario: 'u-pedro', caduca: '2026-12-15', usado: false });
    const rosa = a.agregar('usuarios', Usuario.crear('Usuario operativo', { id: 'u-rosa', nombre: 'Rosa Vidal', correoCorporativo: 'rosa.vidal@turbineh.com', contrasena: CLAVE }));
    rosa.desactivar();

    /* ---------------- configuración (UI-28) */
    a.agregar('series', new SerieFacturacion({ id: 'se-f2026', codigo: 'F2026', prefijo: 'F2026-', ultimoNumero: 40 }));
    [['IVA general', '21'], ['IVA reducido', '10'], ['Exento', '0']].forEach(([n, p], i) => a.agregar('impuestos', new Impuesto({ id: 'iv-' + i, nombre: n, porcentaje: p })));
    a.agregar('rangosTarifa', new RangoTarifa({ id: 'rt-1', facturacionMinima: '0', facturacionMaxima: '100000.00', precio: '500.00', fechaEfecto: '2026-01-01' }));
    a.agregar('rangosTarifa', new RangoTarifa({ id: 'rt-2', facturacionMinima: '100000.01', facturacionMaxima: '500000.00', precio: '1000.00', fechaEfecto: '2026-01-01' }));
    a.agregar('rangosTarifa', new RangoTarifa({ id: 'rt-3', facturacionMinima: '500000.01', facturacionMaxima: null, precio: '2000.00', fechaEfecto: '2026-01-01' }));
    const ccNorte = a.agregar('centrosCoste', new CentroCoste({ id: 'cc-norte', nombre: 'Zona Norte' }));
    const ccSur = a.agregar('centrosCoste', new CentroCoste({ id: 'cc-sur', nombre: 'Zona Sur' }));
    a.agregar('centrosCoste', new CentroCoste({ id: 'cc-offshore', nombre: 'Proyecto Offshore', tipo: TipoCentroCoste.PROYECTO }));
    [['2026-10', '40000'], ['2026-11', '45000'], ['2026-12', '50000']].forEach(([p, v]) => a.agregar('objetivos', new ObjetivoFacturacion({ id: 'ob-' + p, periodo: p, valor: v })));
    a.agregar('reglasAlerta', new ReglaAlerta({ id: 'al-1', tipo: TipoAlerta.DIAS_VENCIDA, umbral: '30' }));
    a.agregar('reglasAlerta', new ReglaAlerta({ id: 'al-2', tipo: TipoAlerta.IMPORTE_PENDIENTE, umbral: '5000.00' }));

    /* ---------------- plantillas (UI-23) */
    const pl = (tipo, idioma, version, asunto, contenido, activa = true) => a.agregar('plantillas', new PlantillaComunicacion({ id: 'pl-' + tipo + '-' + idioma + '-' + version, tipo, idioma, version, asunto, contenido, fecha: '2026-09-15T10:00', idAutor: 'u-marta', activa }));
    pl(TipoComunicacion.FACTURA, 'es', 2, 'Factura {numero}', 'Hola, {contacto}:\nAdjuntamos la factura {numero} por {importe}.\nUn saludo,\n{emisor}', false);
    pl(TipoComunicacion.FACTURA, 'es', 3, 'Factura {numero} de TurbineH', 'Hola, {contacto}:\nAdjuntamos la factura {numero} de {empresa} por {importe}, con vencimiento el {vencimiento}.\nUn saludo,\n{responsable} · {emisor}');
    pl(TipoComunicacion.FACTURA, 'en', 1, 'Invoice {numero} from TurbineH', 'Dear {contacto},\nPlease find attached invoice {numero} for {importe}, due on {vencimiento}.\nKind regards,\n{emisor}');
    pl(TipoComunicacion.RECORDATORIO_PREVIO, 'es', 2, 'Recordatorio: la factura {numero} vence el {vencimiento}', 'Hola, {contacto}:\nTe recordamos que la factura {numero} ({importe}) vence el {vencimiento}.\nUn saludo,\n{responsable}');
    pl(TipoComunicacion.VENCIMIENTO, 'es', 1, 'Factura {numero} vencida', 'Hola, {contacto}:\nLa factura {numero} venció el {vencimiento} y sigue pendiente ({importe}).\nUn saludo,\n{responsable}');
    pl(TipoComunicacion.AVISO_IMPAGO, 'es', 2, 'Aviso de impago: factura {numero}', 'Hola, {contacto}:\nNo hemos recibido el pago de la factura {numero} ({importe}), vencida el {vencimiento}. Si ya lo has hecho, ignora este aviso.\nUn saludo,\n{responsable}');
    pl(TipoComunicacion.DISPUTA_RESUELTA, 'es', 1, 'Resolución sobre la factura {numero}', 'Hola, {contacto}:\nHemos resuelto la consulta sobre la factura {numero}.\nUn saludo,\n{responsable}');

    /* ---------------- clientes de Marta (12, como en UI-24) */
    const cliente = (d) => { const c = a.agregar('clientes', new Cliente({ pais: 'España', moneda: 'EUR', sector: 'Energía', fechaInicio: '2026-01-01', ...d })); c.registrarEvento(c.fechaInicio, 'Alta del cliente'); return c; };
    const contacto = (id, nombre, correo, extra = {}) => new Contacto({ id, nombre, correo, tipos: ['FACTURACION', 'IMPAGOS'], ...extra });
    const suscripcion = (c, plan, precio, inicio = '2026-01-01') => a.agregar('suscripciones', new Suscripcion({ id: 's-' + c.id.slice(2), idCliente: c.id, plan, precioVigente: precio, fechaInicio: inicio }));
    const extras = [
      ['Galerna Offshore S.A.', 'A20000001', '3500', 'Bilbao'], ['Tramontana Parques S.L.', 'B20000002', '4200', 'Girona'], ['Levante Eólico S.L.', 'B20000003', '2800', 'Valencia'],
      ['Ábrego Energía S.L.', 'B20000004', '5100', 'Cádiz'], ['Cumbres del Moncayo S.L.', 'B20000005', '3900', 'Tarazona'], ['Sotavento Renovables S.L.', 'B20000006', '2600', 'A Coruña'],
      ['Rías Altas Eólica S.A.', 'A20000007', '4800', 'Ferrol'], ['Mistral Ingeniería S.L.', 'B20000008', '3300', 'Barcelona'], ['Vendaval Power S.L.', 'B20000009', '6100', 'Albacete'],
      ['Siroco Solar S.L.', 'B20000010', '4500', 'Almería'],
    ];
    const deMarta = extras.map(([n, nif, precio, ciudad], i) => {
      const slug = n.split(' ')[0].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      const c = cliente({ id: 'c-x' + i, nombreComercial: n, razonSocial: n, identificadorFiscal: nif, domicilioFiscal: 'Polígono industrial, ' + ciudad, ubicacion: ciudad, idResponsable: marta.id, sector: i % 3 === 2 ? 'Industria' : 'Energía', etiquetas: i % 4 === 0 ? ['estratégico'] : [], idCentroCoste: i % 2 ? ccNorte.id : ccSur.id, contactos: [contacto('ct-x' + i, 'Administración', 'facturas@' + slug + '.es')] });
      suscripcion(c, Number(precio) >= 4000 ? 'Plan Business' : 'Plan Pro', precio);
      return c;
    });
    const vientoSur = cliente({ id: 'c-vientosur', nombreComercial: 'Viento Sur S.L.', razonSocial: 'Viento Sur S.L.', identificadorFiscal: 'B66666666', domicilioFiscal: 'C/ Larios 5, 29005 Málaga', idResponsable: marta.id, idCentroCoste: ccSur.id, contactos: [contacto('ct-vs', 'Pablo Cano', 'pagos@vientosur.es')] });
    suscripcion(vientoSur, 'Plan Básico', '500');
    const mareas = cliente({ id: 'c-mareas', nombreComercial: 'Mareas del Atlántico S.L.', razonSocial: 'Mareas del Atlántico S.L.', identificadorFiscal: 'B77777777', domicilioFiscal: 'Rúa do Vilar 8, 15705 Santiago', idResponsable: marta.id, idCentroCoste: ccNorte.id, contactos: [contacto('ct-ma', 'Antía Souto', 'facturacion@mareasatlantico.gal')] });
    suscripcion(mareas, 'Plan Pro', '1000');

    /* ---------------- octubre y noviembre: generación mensual real y cobros */
    const cobro = (fecha, fuente, idExterno, importe, referencia, concepto) => { dia(fecha); return sistemaHace(() => F.cobros.notificarCobro(new MovimientoCobro({ fuente, idExterno, importe, fecha, referencia, concepto }))); };
    sistemaHace(() => F.facturacion.generarRecurrentes('2026-10'));
    a.lista('facturas').filter((f) => f.periodoFacturado === '2026-10' && f.idCliente !== vientoSur.id)
      .forEach((f, i) => cobro('2026-10-' + String(10 + (i % 9)).padStart(2, '0'), i % 2 ? FuenteCobro.REVOLUT : FuenteCobro.STRIPE, 'oct-' + i, f.total, f.numero, 'Pago ' + f.numero));
    dia('2026-11-01');
    sistemaHace(() => F.facturacion.generarRecurrentes('2026-11'));
    a.lista('facturas').filter((f) => f.periodoFacturado === '2026-11' && f.idCliente !== vientoSur.id && f.idCliente !== mareas.id)
      .forEach((f, i) => cobro('2026-11-' + String(12 + (i % 9)).padStart(2, '0'), i % 2 ? FuenteCobro.REVOLUT : FuenteCobro.STRIPE, 'nov-' + i, f.total, f.numero, 'Pago ' + f.numero));

    /* ---------------- clientes de Ana (como en los bocetos) */
    const alfa = cliente({ id: 'c-alfa', nombreComercial: 'Alfa Renovables S.L.', razonSocial: 'Alfa Renovables S.L.', identificadorFiscal: 'B12345678', domicilioFiscal: 'C/ Mayor 1, 50001 Zaragoza', ubicacion: 'Zaragoza', idResponsable: ana.id, etiquetas: ['estratégico', 'riesgo de cobro'], fechaInicio: '2026-10-14', documentoFirmado: 'contrato_alfa.pdf', idCentroCoste: ccNorte.id, contactos: [contacto('ct-alfa1', 'Luis Mora', 'pagos@alfa-renovables.es'), contacto('ct-alfa2', 'Eva Sanz', 'eva@alfa-renovables.es', { tipos: ['CONTRATACION'] })] });
    const xAlfa = new ExcepcionComercial({ id: 'x-alfa', tipo: TipoExcepcion.SIN_PRORRATEO, idSolicitante: ana.id, fechaSolicitud: '2026-10-13T10:00' });
    xAlfa.aprobar(marta); alfa.agregarExcepcion(xAlfa);
    const sAlfa = suscripcion(alfa, 'Plan Pro', '1000', '2026-10-14');
    sAlfa.asignarPolitica(new SinProrrateo()); // PD-08: excepción aprobada
    alfa.registrarEvento('2026-10-14', 'Excepción «sin prorrateo» aprobada (Marta Gil): octubre sin cargo, mensualidad completa desde noviembre');
    const alfaServ = cliente({ id: 'c-alfaserv', nombreComercial: 'Alfa Servicios Técnicos', razonSocial: 'Alfa Servicios Técnicos S.L.', identificadorFiscal: 'B87654321', domicilioFiscal: 'Av. Cataluña 22, 50014 Zaragoza', idResponsable: ana.id, sector: 'Servicios', etiquetas: ['partner'], idCentroCoste: ccNorte.id, contactos: [contacto('ct-as', 'Raúl Ibáñez', 'admin@alfaserv.es')] });
    suscripcion(alfaServ, 'Plan Básico', '500');
    const alfaHidro = cliente({ id: 'c-alfahidro', nombreComercial: 'Alfa Hidro', razonSocial: 'Alfa Hidro S.L. (en constitución)', identificadorFiscal: '', domicilioFiscal: '', idResponsable: ana.id, estado: EstadoCliente.PENDIENTE_ACTIVACION, etiquetas: ['beta'], fechaInicio: '2027-01-15', contactos: [contacto('ct-ah', 'Nuria Gascón', 'nuria@alfahidro.es', { tipos: ['CONTRATACION'] })] });
    alfaHidro.agregarExcepcion(new ExcepcionComercial({ id: 'x-ah', tipo: TipoExcepcion.INICIO_FUTURO, fechaInicioFutura: '2027-01-15', idSolicitante: ana.id }));
    suscripcion(alfaHidro, 'Plan Básico', '500', '2027-01-15').actualizarEstado('2026-12-08');
    const brisa = cliente({ id: 'c-brisa', nombreComercial: 'Brisa Eólica S.A.', razonSocial: 'Brisa Eólica S.A.', identificadorFiscal: 'A11111111', domicilioFiscal: 'Paseo de la Castellana 100, 28046 Madrid', ubicacion: 'Madrid', idResponsable: ana.id, etiquetas: ['estratégico'], vencimientoPactadoDias: 10, idCentroCoste: ccSur.id, contactos: [contacto('ct-br', 'Carmen Ortiz', 'facturas@brisaeolica.com', { consentimientoWhatsApp: true })] });
    const sBrisa = suscripcion(brisa, 'Plan Business', '2000');
    const cierzo = cliente({ id: 'c-cierzo', nombreComercial: 'Cierzo Energía', razonSocial: 'Cierzo Energía S.L.', identificadorFiscal: 'B33333333', domicilioFiscal: 'C/ Coso 45, 50003 Zaragoza', idResponsable: ana.id, idCentroCoste: ccNorte.id, contactos: [contacto('ct-ci', 'Jaime Royo', 'contabilidad@cierzoenergia.es')] });
    const sCierzo = suscripcion(cierzo, 'Plan Básico', '500');

    // Facturas históricas de Ana con los números de los bocetos.
    const serie = a.serie('se-f2026');
    const historica = (c, s, periodo, numero, fecha, lineas, tipo = TipoFactura.RECURRENTE) => {
      dia(fecha);
      const f = new Factura({ id: 'f-' + numero.slice(-3), idCliente: c.id, idSerie: serie.id, idSuscripcion: s ? s.id : null, periodoFacturado: periodo, tipo, fechaCreacion: fecha, estado: EstadoFactura.APROBADA, lineas: lineas.map(([concepto, cantidad, precio]) => new LineaFactura({ concepto, cantidad, precioUnitario: precio })) });
      f.numero = numero;
      f.emitir(numero, fecha, c, 30);
      f.generarPDF(ConfiguracionSistema.obtenerInstancia().datosEmisor);
      f.registrarHistorial(fecha, 'EMITIDA con el número ' + numero);
      a.agregar('facturas', f);
      const cm = a.agregar('comunicaciones', new Comunicacion({ id: 'cm-' + numero.slice(-3), idFactura: f.id, idCliente: c.id, numeroFactura: numero, tipo: TipoComunicacion.FACTURA, correoDestinatario: c.contactoFacturacion().correo, asunto: 'Factura ' + numero + ' de TurbineH', versionPlantilla: 'v3 (es)', numeroIntento: 1 }));
      cm.registrarResultado(EstadoComunicacion.ENVIADA, fecha + 'T08:00'); cm.registrarResultado(EstadoComunicacion.ENTREGADA, fecha + 'T08:01');
      f.marcarEnviada(); f.notificada = true;
      c.registrarEvento(fecha, 'Factura ' + numero + ' emitida (' + f.total.conMoneda() + ')');
      return f;
    };
    historica(brisa, sBrisa, '2026-10', 'F2026-000090', '2026-10-01', [['Plan Business octubre 2026', '1', '2000']]);
    historica(cierzo, sCierzo, '2026-10', 'F2026-000088', '2026-10-01', [['Plan Básico octubre 2026', '1', '500']]);
    historica(alfaServ, a.suscripcionesDe(alfaServ.id)[0], '2026-10', 'F2026-000095', '2026-10-01', [['Plan Básico octubre 2026', '1', '500']]);
    const f123 = historica(alfa, sAlfa, '2026-11', 'F2026-000123', '2026-11-01', [['Plan Pro noviembre 2026', '1', '1000']]);
    historica(brisa, sBrisa, '2026-11', 'F2026-000101', '2026-11-01', [['Plan Business noviembre 2026', '1', '2000']]);
    historica(cierzo, sCierzo, '2026-11', 'F2026-000118', '2026-11-01', [['Plan Básico noviembre 2026', '1', '500']]);
    historica(alfaServ, a.suscripcionesDe(alfaServ.id)[0], '2026-11', 'F2026-000119', '2026-11-01', [['Plan Básico noviembre 2026', '1', '500']]);
    historica(cierzo, null, null, 'F2026-000140', '2026-11-12', [['Visita técnica de calibración', '1', '500']], TipoFactura.PUNTUAL);
    alfa.registrarEvento('2026-10-31', 'Sin cargo en octubre 2026 (sin prorrateo)');
    serie.ultimoNumero = 145;

    cobro('2026-10-08', FuenteCobro.STRIPE, 'ch_brisa_oct', '2420.00', 'F2026-000090', 'Pago con tarjeta BRISA EOLICA');
    cobro('2026-10-20', FuenteCobro.REVOLUT, 'rv-as-oct', '605.00', 'F2026-000095', 'Transferencia ALFA SERVICIOS');
    cobro('2026-11-18', FuenteCobro.REVOLUT, 'rv-as-nov', '605.00', 'F2026-000119', 'Transferencia ALFA SERVICIOS');
    cobro('2026-11-20', FuenteCobro.REVOLUT, 'rv-ci-118', '300.00', 'F2026-000118', 'Pago parcial Cierzo');
    // INC-0041 (cerrada): el cobro parcial de Cierzo se revisó con el cliente.
    const inc41 = a.agregar('incidencias', new Incidencia({ id: 'i-41', codigo: 'INC-0041', tipo: TipoIncidencia.COBRO, prioridad: Prioridad.BAJA, descripcion: 'Cobro parcial de 300,00 EUR en F2026-000118: el cliente pagará el resto con la siguiente mensualidad.', fechaCreacion: '2026-11-20T10:15', idCliente: cierzo.id, idResponsable: ana.id }));
    inc41.resolver('Acordado con Jaime Royo por teléfono');

    // Descuento del 5 % aprobado para Brisa (se aplica desde diciembre).
    dia('2026-11-27');
    const d5 = como(ana, () => F.clientes.solicitarDescuento(brisa.id, { idSuscripcion: sBrisa.id, tipo: 'PORCENTAJE', valor: '5', motivo: 'Cliente estratégico: renovación anual', fechaVigencia: '2026-12-01', fechaFin: '2027-02-28' })).solicitud;
    dia('2026-11-28');
    como(marta, () => F.administracion.decidir('descuento', d5.id, 'aprobar'));

    /* ---------------- diciembre */
    dia('2026-12-01');
    sistemaHace(() => F.facturacion.generarRecurrentes('2026-12'));
    a.lista('facturas').filter((f) => f.periodoFacturado === '2026-12' && deMarta.some((c) => c.id === f.idCliente)).forEach((f, i) => {
      if (i % 3 === 0) cobro('2026-12-05', FuenteCobro.STRIPE, 'dic-' + i, f.total, f.numero, 'Pago ' + f.numero);
    });
    dia('2026-12-03');
    const solar = como(ana, () => F.clientes.darDeAltaCliente({ nombreComercial: 'Solar Norte', razonSocial: 'Solar Norte S.L.', identificadorFiscal: 'B44444444', domicilioFiscal: '', pais: 'España', moneda: 'EUR', sector: 'Energía', nombreContacto: 'Iker Etxeberria', correoContacto: 'admin@solarnorte.eus' }));
    const bSolar = como(ana, () => F.facturacion.crearBorrador(solar.id));
    como(ana, () => F.facturacion.guardarBorrador(bSolar.id, { lineas: [{ concepto: 'Instalación de sensores', cantidad: '10', precioUnitario: '1500', porcentajeImpuesto: '21' }, { concepto: 'Puesta en marcha', cantidad: '1', precioUnitario: '0', porcentajeImpuesto: '21' }], diasVencimiento: 60 }));
    dia('2026-12-04');
    const bBrisa = como(ana, () => F.facturacion.crearBorrador(brisa.id));
    como(ana, () => { F.facturacion.guardarBorrador(bBrisa.id, { lineas: [{ concepto: 'Ampliación de red de sensores', cantidad: '1', precioUnitario: '10000', porcentajeImpuesto: '21' }], diasVencimiento: 45 }); F.facturacion.emitirFactura(bBrisa.id); });
    const bruma = como(ana, () => F.clientes.darDeAltaCliente({ nombreComercial: 'Bruma Solar S.L.', razonSocial: 'Bruma Solar S.L.', identificadorFiscal: 'B55500011', domicilioFiscal: 'C/ Alfonso I 10, 50003 Zaragoza', pais: 'España', moneda: 'EUR', sector: 'Energía', nombreContacto: 'Sara Lacasa', correoContacto: 'administracion@brumasolar.es', plan: 'Plan Pro', precioVigente: '1000', fechaInicio: '2026-12-15', excepcion: TipoExcepcion.PRIMER_MES_GRATIS }));
    dia('2026-12-05');
    const hidroSur = como(ana, () => F.clientes.darDeAltaCliente({ nombreComercial: 'Hidro Sur', razonSocial: 'Hidro Sur S.A.', identificadorFiscal: 'A55555555', domicilioFiscal: 'Av. de la Palmera 12, 41012 Sevilla', pais: 'España', moneda: 'EUR', sector: 'Energía', nombreContacto: 'Lucía Navarro', correoContacto: 'administracion@hidrosur.es' }));
    const bHidro = como(ana, () => F.facturacion.crearBorrador(hidroSur.id));
    como(ana, () => F.facturacion.guardarBorrador(bHidro.id, { lineas: [{ concepto: 'Auditoría energética de la central', cantidad: '1', precioUnitario: '2500', porcentajeImpuesto: '21' }], diasVencimiento: '' }));
    const bVs = como(marta, () => F.facturacion.crearBorrador(vientoSur.id));
    como(marta, () => { F.facturacion.guardarBorrador(bVs.id, { lineas: [{ concepto: 'Repotenciación de aerogenerador', cantidad: '1', precioUnitario: '12000', porcentajeImpuesto: '21' }] }); F.facturacion.emitirFactura(bVs.id); });
    como(marta, () => F.clientes.crearRevisionTarifa(a.suscripcionesDe(mareas.id)[0].id, '650000'));
    cobro('2026-12-06', FuenteCobro.REVOLUT, 'rv-cierzo-1206', '242.00', 'F2026-0001?', 'Pago Cierzo');
    dia('2026-12-07');
    cobro('2026-12-07', FuenteCobro.STRIPE, 'ch_alfa_1207', '1500.00', '', 'Pago con tarjeta ALFA RENOVABLES');
    como(ana, () => F.clientes.solicitarDescuento(brisa.id, { idSuscripcion: sBrisa.id, tipo: 'PORCENTAJE', valor: '10', motivo: 'Ampliación del contrato a dos parques más', fechaVigencia: '2027-01-01', fechaFin: '2027-06-30' }));
    // Aviso de impago de F2026-000123 que rebota: el Observer crea INC-0042 y avisa a Ana (CU-19).
    f123.recordatorios = { RECORDATORIO_PREVIO: '2026-11-28', VENCIMIENTO: '2026-12-06' };
    sistemaHace(() => { a.lista('facturas').forEach((f) => f.marcarVencida('2026-12-07')); const [c] = F.facturacion._enviar(f123, TipoComunicacion.AVISO_IMPAGO); f123.recordatorios.AVISO_IMPAGO = '2026-12-07'; F.facturacion.procesarAvisoCorreo(c.id, 'bounced'); });

    /* ---------------- hoy: martes 8/12/2026 */
    dia('2026-12-08');
    a.lista('facturas').forEach((f) => f.marcarVencida('2026-12-08'));
    como(ana, () => {
      F.clientes.agregarTarea(alfa.id, 'Llamar a Luis Mora por el aviso rebotado', '2026-12-08');
      F.clientes.agregarTarea(solar.id, 'Pedir el domicilio fiscal a Solar Norte', '2026-12-09');
    });
    a.lista('reglasAlerta').forEach((r) => r.evaluar(a.lista('facturas'), a.lista('clientes'), '2026-12-08').forEach((x) => { r.avisados[x.clave] = '2026-12-08'; }));
    // Pagos que aún no se han consultado en los proveedores (se recogen con «Consultar pagos»).
    a.estado.ultimaConsultaPagos = '2026-12-08T07:00';
    const fMareasNov = a.lista('facturas').find((f) => f.idCliente === mareas.id && f.periodoFacturado === '2026-11');
    a.externos.stripe.cargos.push({ id: 'ch_3Pmareas', amount: fMareasNov ? fMareasNov.saldoPendiente.centimos : 121000, currency: 'eur', status: 'succeeded', created: Math.floor(Date.parse('2026-12-08T08:00:00Z') / 1000), description: 'Pago con tarjeta MAREAS DEL ATLANTICO', metadata: { factura: fMareasNov ? fMareasNov.numero : '' } });
    a.externos.revolut.transacciones.push({ id: 'rv-brisa-1208', state: 'completed', created_at: '2026-12-08T08:30:00Z', reference: 'F2026-000101', legs: [{ amount: '1000.00', currency: 'EUR', description: 'BRISA EOLICA pago a cuenta' }] });
    a.agregar('erroresIntegracion', { id: 'E-20261206-0001', fecha: '2026-12-06T04:00', origen: 'Revolut', descripcion: 'Revolut no responde (503); recuperado en la consulta siguiente' });
    const copia = a.agregar('ejecuciones', new T.EjecucionTarea({ id: 'ej-copia', tipo: T.TipoEjecucion.COPIA_SEGURIDAD, inicio: '2026-12-08T03:00' }));
    copia.terminar('2026-12-08T03:02', 'Copia diaria completa');
    // Avisos antiguos ya leídos: como en UI-18, Ana tiene uno sin leer (el rebote).
    a.lista('notificaciones').forEach((n) => { if (n.fecha < '2026-12-07') n.marcarLeida(); });
    a.lista('notificaciones').filter((n) => n.idDestinatario === ana.id && n.fecha >= '2026-12-07' && !/rebotado/.test(n.mensaje)).forEach((n) => n.marcarLeida());
    a.estado.sesion = null;
    void bruma; void jorge; void Dinero; void Fecha; void EstadoIncidencia;
  };
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
