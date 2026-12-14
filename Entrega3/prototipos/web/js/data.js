/* Datos de demostración, coherentes con los bocetos (UI-01 a UI-28). */
'use strict';

T.seed = function seed() {
  const PASS = 'Turbine2026!';
  const users = [
    { id: 'u-ana', name: 'Ana Ruiz', email: 'ana.ruiz@turbineh.com', role: 'OPERATIVO', estado: 'ACTIVO', password: PASS, twofa: false },
    { id: 'u-marta', name: 'Marta Gil', email: 'marta.gil@turbineh.com', role: 'ADMIN', estado: 'ACTIVO', password: PASS, twofa: false },
    { id: 'u-jorge', name: 'Jorge Peña', email: 'jorge.pena@turbineh.com', role: 'SUPERADMIN', estado: 'ACTIVO', password: PASS, twofa: true },
    { id: 'u-pedro', name: 'Pedro Lara', email: 'pedro.lara@turbineh.com', role: 'OPERATIVO', estado: 'INVITADO', password: '', twofa: false },
    { id: 'u-rosa', name: 'Rosa Vidal', email: 'rosa.vidal@turbineh.com', role: 'OPERATIVO', estado: 'DESACTIVADO', password: PASS, twofa: false },
  ];

  const contact = (nombre, correo, tipos, extra = {}) => ({ id: T.uid('ct'), nombre, correo, tipos, idioma: 'es', whatsapp: false, activo: true, rebota: false, ...extra });
  const sub = (plan, precio, extra = {}) => ({ id: T.uid('sub'), plan, precio, estado: 'ACTIVA', desde: '2026-01-01', descuentos: [], cambios: [], ...extra });
  const client = (o) => ({
    pais: 'España', moneda: 'EUR', sector: 'Energía', estado: 'ACTIVO', tags: [], contacts: [], subs: [],
    condiciones: 30, inicio: '2026-01-01', documento: '', centro: 'cc-norte', timeline: [], domicilio: '', ...o,
  });

  const clients = [
    client({
      id: 'c-alfa', comercial: 'Alfa Renovables S.L.', razon: 'Alfa Renovables S.L.', nif: 'B12345678', domicilio: 'C/ Mayor 1, 50001 Zaragoza',
      responsable: 'u-ana', tags: ['estratégico', 'riesgo de cobro'], inicio: '2026-10-14', documento: 'contrato_alfa.pdf', excepcion: { tipo: 'SIN_PRORRATEO', estado: 'APROBADA' },
      contacts: [
        contact('Luis Mora', 'pagos@alfa-renovables.es', ['FACTURACION', 'IMPAGOS'], { rebota: true }),
        contact('Eva Sanz', 'eva@alfa-renovables.es', ['CONTRATACION']),
      ],
      subs: [sub('Plan Pro', 1000, { desde: '2026-10-14' })],
      timeline: [
        { fecha: '2026-12-07', texto: 'Aviso de impago de F2026-000123 rebotado' },
        { fecha: '2026-11-15', texto: 'Cobro 1.210,00 EUR conciliado' },
        { fecha: '2026-11-01', texto: 'Factura F2026-000123 emitida' },
        { fecha: '2026-10-14', texto: 'Excepción comercial «sin prorrateo» aprobada' },
        { fecha: '2026-10-14', texto: 'Alta del cliente' },
      ],
    }),
    client({
      id: 'c-alfaserv', comercial: 'Alfa Servicios Técnicos', razon: 'Alfa Servicios Técnicos S.L.', nif: 'B87654321', domicilio: 'Av. Cataluña 22, 50014 Zaragoza',
      responsable: 'u-ana', sector: 'Servicios', tags: ['partner'],
      contacts: [contact('Raúl Ibáñez', 'admin@alfaserv.es', ['FACTURACION'])], subs: [sub('Plan Básico', 500)],
      timeline: [{ fecha: '2026-01-01', texto: 'Alta del cliente' }],
    }),
    client({
      id: 'c-alfahidro', comercial: 'Alfa Hidro', razon: 'Alfa Hidro S.L. (en constitución)', nif: '', domicilio: '', fiscalIncompleto: true,
      responsable: 'u-ana', estado: 'PENDIENTE_ACTIVACION', tags: ['beta'], inicio: '2027-01-15',
      contacts: [contact('Nuria Gascón', 'nuria@alfahidro.es', ['CONTRATACION'])], subs: [sub('Plan Básico', 500, { estado: 'PENDIENTE', desde: '2027-01-15' })],
      timeline: [{ fecha: '2026-12-02', texto: 'Alta con inicio futuro (15/01/2027) y datos fiscales incompletos' }],
    }),
    client({
      id: 'c-brisa', comercial: 'Brisa Eólica S.A.', razon: 'Brisa Eólica S.A.', nif: 'A11111111', domicilio: 'Paseo de la Castellana 100, 28046 Madrid',
      responsable: 'u-ana', tags: ['estratégico'], condiciones: 10,
      contacts: [contact('Carmen Ortiz', 'facturas@brisaeolica.com', ['FACTURACION', 'IMPAGOS'])],
      subs: [sub('Plan Business', 2000, { descuentos: [{ id: 'd-88', tipo: 'PORCENTAJE', valor: 5, desde: '2026-12-01', hasta: '2027-02-28', motivo: 'Cliente estratégico' }] })],
      timeline: [{ fecha: '2026-12-06', texto: 'Descuento del 5 % aprobado (Marta Gil)' }, { fecha: '2026-12-01', texto: 'Factura F2026-000131 emitida' }],
    }),
    client({
      id: 'c-cierzo', comercial: 'Cierzo Energía', razon: 'Cierzo Energía S.L.', nif: 'B33333333', domicilio: 'C/ Coso 45, 50003 Zaragoza',
      responsable: 'u-ana', tags: [],
      contacts: [contact('Jaime Royo', 'contabilidad@cierzoenergia.es', ['FACTURACION', 'IMPAGOS'])], subs: [sub('Plan Básico', 500)],
      timeline: [{ fecha: '2026-11-20', texto: 'Cobro parcial de 300,00 EUR conciliado (F2026-000118)' }],
    }),
    client({
      id: 'c-solar', comercial: 'Solar Norte', razon: 'Solar Norte S.L.', nif: 'B44444444', domicilio: '', responsable: 'u-ana', sector: 'Energía', condiciones: 30,
      contacts: [contact('Iker Etxeberria', 'admin@solarnorte.eus', ['FACTURACION'])], subs: [],
      timeline: [{ fecha: '2026-12-03', texto: 'Alta del cliente (falta el domicilio fiscal)' }],
    }),
    client({
      id: 'c-hidrosur', comercial: 'Hidro Sur', razon: 'Hidro Sur S.A.', nif: 'A55555555', domicilio: 'Av. de la Palmera 12, 41012 Sevilla', responsable: 'u-ana',
      contacts: [contact('Lucía Navarro', 'administracion@hidrosur.es', ['FACTURACION'])], subs: [],
      timeline: [{ fecha: '2026-12-05', texto: 'Factura puntual aprobada, pendiente de emitir' }],
    }),
    client({
      id: 'c-vientosur', comercial: 'Viento Sur S.L.', razon: 'Viento Sur S.L.', nif: 'B66666666', domicilio: 'C/ Larios 5, 29005 Málaga', responsable: 'u-marta',
      contacts: [contact('Pablo Cano', 'pagos@vientosur.es', ['FACTURACION', 'IMPAGOS'])], subs: [sub('Plan Básico', 500)],
    }),
    client({
      id: 'c-mareas', comercial: 'Mareas del Atlántico S.L.', razon: 'Mareas del Atlántico S.L.', nif: 'B77777777', domicilio: 'Rúa do Vilar 8, 15705 Santiago', responsable: 'u-marta',
      contacts: [contact('Antía Souto', 'facturacion@mareasatlantico.gal', ['FACTURACION'])], subs: [sub('Plan Pro', 1000)],
    }),
  ];

  // Cartera adicional de Marta Gil (12 clientes en total, como en UI-24).
  const extra = [
    ['Galerna Offshore S.A.', 'A20000001', 3500, 'Bilbao'], ['Tramontana Parques S.L.', 'B20000002', 4200, 'Girona'],
    ['Levante Eólico S.L.', 'B20000003', 2800, 'Valencia'], ['Ábrego Energía S.L.', 'B20000004', 5100, 'Cádiz'],
    ['Cumbres del Moncayo S.L.', 'B20000005', 3900, 'Tarazona'], ['Sotavento Renovables S.L.', 'B20000006', 2600, 'A Coruña'],
    ['Rías Altas Eólica S.A.', 'A20000007', 4800, 'Ferrol'], ['Mistral Ingeniería S.L.', 'B20000008', 3300, 'Barcelona'],
    ['Vendaval Power S.L.', 'B20000009', 6100, 'Albacete'], ['Siroco Solar S.L.', 'B20000010', 4500, 'Almería'],
  ];
  extra.forEach(([n, nif, precio, ciudad], i) => {
    const slug = T.norm(n.split(' ')[0]).replace(/[^a-z]/g, '');
    clients.push(client({
      id: 'c-x' + i, comercial: n, razon: n, nif, domicilio: 'Polígono industrial, ' + ciudad, responsable: 'u-marta',
      sector: i % 3 === 2 ? 'Industria' : 'Energía', tags: i % 4 === 0 ? ['estratégico'] : [], centro: i % 2 ? 'cc-norte' : 'cc-sur',
      contacts: [contact('Administración', 'facturas@' + slug + '.es', ['FACTURACION', 'IMPAGOS'])],
      subs: [sub(precio >= 4000 ? 'Plan Business' : 'Plan Pro', precio)],
      timeline: [{ fecha: '2026-01-01', texto: 'Alta del cliente' }],
    }));
  });

  const line = (concepto, cantidad, precio, iva = 21, descuento = 0) => ({ concepto, cantidad, precio, descuento, iva });
  const comm = (fecha, tipo, destinatario, plantilla, resultado) => ({ id: T.uid('cm'), fecha, tipo, canal: 'EMAIL', destinatario, plantilla, resultado });
  const inv = (o) => ({
    serie: 'F2026', tipo: 'RECURRENTE', estado: 'EMITIDA', pagado: 0, comms: [], history: [], recordatorios: { suspendidos: false },
    creadoPor: 'u-ana', ...o,
  });

  const invoices = [
    inv({
      id: 'i-123', numero: 'F2026-000123', clientId: 'c-alfa', emision: '2026-11-01', vencimiento: '2026-12-01', periodo: '2026-11',
      lines: [line('Plan Pro noviembre', 1, 1000)],
      comms: [
        comm('2026-11-01', 'FACTURA', 'pagos@alfa-renovables.es', 'v3 (es)', 'ENTREGADA'),
        comm('2026-11-28', 'RECORDATORIO_PREVIO', 'pagos@alfa-renovables.es', 'v2 (es)', 'ENTREGADA'),
        { ...comm('2026-12-07', 'AVISO_IMPAGO', 'pagos@alfa-renovables.es', 'v2 (es)', 'REBOTADA'), id: 'cm-123-aviso', incidente: 'INC-0042' },
      ],
      history: [
        { fecha: '2026-11-01', texto: 'EMITIDA (número F2026-000123)' },
        { fecha: '2026-12-02', texto: 'VENCIDA' },
        { fecha: '2026-12-07', texto: 'Aviso de impago rebotado, incidencia INC-0042' },
      ],
    }),
    inv({ id: 'i-099', numero: 'F2026-000099', clientId: 'c-alfa', tipo: 'PUNTUAL', emision: '2026-10-14', vencimiento: '2026-11-13', lines: [line('Puesta en marcha y migración de datos', 1, 1000)], pagado: 1210 }),
    inv({ id: 'i-090', numero: 'F2026-000090', clientId: 'c-brisa', emision: '2026-10-01', vencimiento: '2026-10-10', periodo: '2026-10', lines: [line('Plan Business octubre', 1, 2000)], pagado: 2420 }),
    inv({ id: 'i-101', numero: 'F2026-000101', clientId: 'c-brisa', emision: '2026-11-20', vencimiento: '2026-11-30', periodo: '2026-11', lines: [line('Plan Business noviembre', 1, 2000)] }),
    inv({ id: 'i-131', numero: 'F2026-000131', clientId: 'c-brisa', emision: '2026-12-01', vencimiento: '2026-12-10', periodo: '2026-12', lines: [line('Plan Business diciembre', 1, 2000)] }),
    inv({ id: 'i-088', numero: 'F2026-000088', clientId: 'c-cierzo', emision: '2026-10-16', vencimiento: '2026-11-15', periodo: '2026-10', lines: [line('Plan Básico octubre', 1, 500)] }),
    inv({ id: 'i-118', numero: 'F2026-000118', clientId: 'c-cierzo', emision: '2026-11-01', vencimiento: '2026-11-30', periodo: '2026-11', lines: [line('Plan Básico noviembre', 1, 500)], pagado: 300 }),
    inv({ id: 'i-140', numero: 'F2026-000140', clientId: 'c-cierzo', tipo: 'PUNTUAL', emision: '2026-11-12', vencimiento: '2026-12-12', lines: [line('Visita técnica de calibración', 1, 500)] }),
    inv({ id: 'i-092', numero: 'F2026-000092', clientId: 'c-vientosur', tipo: 'PUNTUAL', emision: '2026-10-21', vencimiento: '2026-11-20', lines: [line('Sustitución de anemómetro', 1, 1000)], creadoPor: 'u-marta' }),
    inv({ id: 'i-107', numero: 'F2026-000107', clientId: 'c-mareas', emision: '2026-10-26', vencimiento: '2026-11-25', periodo: '2026-10', lines: [line('Plan Pro octubre', 1, 1000)], creadoPor: 'u-marta' }),
    inv({ id: 'i-112', numero: 'F2026-000112', clientId: 'c-vientosur', emision: '2026-10-29', vencimiento: '2026-11-28', periodo: '2026-10', lines: [line('Plan Básico octubre', 1, 500)], creadoPor: 'u-marta' }),
    // Borradores y facturas pendientes de aprobación
    inv({
      id: 'i-solar', numero: null, clientId: 'c-solar', tipo: 'PUNTUAL', estado: 'BORRADOR', emision: null, vencimiento: null, dias: 60,
      lines: [line('Instalación de sensores', 10, 1500), line('Puesta en marcha', 1, 0)],
    }),
    inv({
      id: 'i-hidrosur', numero: null, clientId: 'c-hidrosur', tipo: 'PUNTUAL', estado: 'APROBADA', emision: null, vencimiento: null, dias: 30,
      lines: [line('Auditoría energética de la central', 1, 2500)],
      history: [{ fecha: '2026-12-04', texto: 'Retenida para aprobación (importe alto)' }, { fecha: '2026-12-05', texto: 'APROBADA por Marta Gil' }],
    }),
    inv({
      id: 'i-vsret', numero: null, clientId: 'c-vientosur', tipo: 'PUNTUAL', estado: 'RETENIDA', emision: null, vencimiento: null, dias: 30, creadoPor: 'u-marta',
      lines: [line('Repotenciación de aerogenerador', 1, 12000)], history: [{ fecha: '2026-12-05', texto: 'Retenida para aprobación (importe alto)' }],
    }),
    inv({
      id: 'i-brret', numero: null, clientId: 'c-brisa', tipo: 'PUNTUAL', estado: 'RETENIDA', emision: null, vencimiento: null, dias: 45,
      lines: [line('Ampliación de red de sensores', 1, 10000)], history: [{ fecha: '2026-12-04', texto: 'Retenida para aprobación (importe alto y vencimiento de 45 días)' }],
    }),
  ];

  // Facturas recurrentes de la cartera de Marta (octubre a diciembre); se numeran con los huecos libres de la serie.
  const used = new Set(invoices.filter((i) => i.numero).map((i) => Number(i.numero.slice(-6))));
  const free = [];
  for (let n = 40; n <= 145; n++) if (!used.has(n)) free.push(n);
  const movements = [];
  const gen = [];
  ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].forEach((ym) => {
    clients.filter((c) => c.id.startsWith('c-x')).forEach((c, k) => {
      const emision = ym + '-01';
      const total = T.r2(c.subs[0].precio * 1.21);
      const paid = ym !== '2026-12' || k % 3 === 0;
      gen.push(inv({
        id: 'i-' + c.id + '-' + ym, clientId: c.id, emision, vencimiento: T.addDays(emision, 30), periodo: ym, creadoPor: 'u-marta',
        lines: [line(c.subs[0].plan + ' ' + T.MONTHS[Number(ym.slice(5)) - 1], 1, c.subs[0].precio)], pagado: paid ? total : 0,
        comms: [comm(emision, 'FACTURA', c.contacts[0].correo, 'v3 (es)', 'ENTREGADA')],
        history: [{ fecha: emision, texto: 'EMITIDA' }],
      }));
    });
  });
  gen.sort((a, b) => a.emision.localeCompare(b.emision));
  gen.forEach((g, i) => {
    g.numero = 'F2026-' + T.pad(free[i]);
    g.history[0].texto = 'EMITIDA (número ' + g.numero + ')';
    if (g.pagado) {
      const fecha = T.addDays(g.emision, 12 + (i % 9));
      movements.push({
        id: 'm-' + g.id, fecha: fecha > T.TODAY ? T.TODAY : fecha, fuente: i % 2 ? 'TRANSFERENCIA' : 'STRIPE', importe: g.pagado,
        concepto: 'Pago ' + g.numero, referencia: g.numero, estado: 'CONCILIADO', asignaciones: [{ invId: g.id, importe: g.pagado }],
        conciliadoPor: 'Sistema (automática)', deshechos: [],
      });
    }
  });
  invoices.push(...gen);

  // Comunicaciones e historial por defecto de las facturas emitidas que no las traen; datos fiscales fijados al emitir.
  invoices.forEach((i) => {
    if (!i.numero) return;
    const c = clients.find((x) => x.id === i.clientId);
    i.snap = { comercial: c.comercial, razon: c.razon, nif: c.nif, domicilio: c.domicilio, pais: c.pais, moneda: c.moneda };
    if (i.tipo === 'RECURRENTE' && c.subs[0]) i.subId = c.subs[0].id;
    if (!i.comms.length) i.comms.push(comm(i.emision, 'FACTURA', c.contacts[0].correo, 'v3 (es)', 'ENTREGADA'));
    if (!i.history.length) i.history.push({ fecha: i.emision, texto: 'EMITIDA (número ' + i.numero + ')' });
  });

  movements.push(
    { id: 'm-1', fecha: '2026-12-07', fuente: 'STRIPE', importe: 1500, concepto: 'Pago con tarjeta ALFA RENOVABLES', referencia: '', estado: 'PENDIENTE_CONCILIACION', asignaciones: [], deshechos: [] },
    { id: 'm-2', fecha: '2026-12-06', fuente: 'REVOLUT', importe: 242, concepto: 'Pago Cierzo', referencia: 'F2026-0001?', estado: 'PENDIENTE_CONCILIACION', asignaciones: [], deshechos: [] },
    { id: 'm-3', fecha: '2026-11-15', fuente: 'TRANSFERENCIA', importe: 1210, concepto: 'Transferencia ALFA RENOVABLES SL', referencia: 'F2026-000099', estado: 'CONCILIADO', asignaciones: [{ invId: 'i-099', importe: 1210 }], conciliadoPor: 'Sistema (automática)', deshechos: [] },
    { id: 'm-4', fecha: '2026-11-20', fuente: 'TRANSFERENCIA', importe: 300, concepto: 'Cierzo Energía pago a cuenta', referencia: 'F2026-000118', estado: 'CONCILIADO', asignaciones: [{ invId: 'i-118', importe: 300 }], conciliadoPor: 'Ana Ruiz', deshechos: [] },
    { id: 'm-5', fecha: '2026-10-09', fuente: 'TRANSFERENCIA', importe: 2420, concepto: 'BRISA EOLICA SA', referencia: 'F2026-000090', estado: 'CONCILIADO', asignaciones: [{ invId: 'i-090', importe: 2420 }], conciliadoPor: 'Sistema (automática)', deshechos: [] },
  );

  const approvals = [
    {
      id: 'ap-1', tipo: 'DESCUENTO', clientId: 'c-alfa', solicitante: 'u-ana', fecha: '2026-12-08', estado: 'PENDIENTE', requiereSuper: true,
      resumen: 'Descuento 20 %', impacto: 600,
      payload: { subId: null, tipo: 'PORCENTAJE', valor: 20, desde: '2027-01-01', hasta: '2027-03-31', motivo: 'Compensación por incidencia de servicio en noviembre' },
    },
    {
      id: 'ap-2', tipo: 'DESCUENTO', clientId: 'c-brisa', solicitante: 'u-ana', fecha: '2026-12-07', estado: 'PENDIENTE', requiereSuper: false,
      resumen: 'Descuento 10 %', impacto: 600,
      payload: { subId: null, tipo: 'PORCENTAJE', valor: 10, desde: '2027-01-01', hasta: '2027-03-31', motivo: 'Renovación anticipada del contrato por dos años' },
    },
    { id: 'ap-3', tipo: 'FACTURA_RETENIDA', clientId: 'c-vientosur', solicitante: 'u-marta', fecha: '2026-12-05', estado: 'PENDIENTE', resumen: 'Factura puntual 14.520,00 EUR', impacto: 14520, payload: { invId: 'i-vsret', motivo: 'Importe alto (14.520,00 EUR supera 10.000,00 EUR)' } },
    { id: 'ap-4', tipo: 'FACTURA_RETENIDA', clientId: 'c-brisa', solicitante: 'u-ana', fecha: '2026-12-04', estado: 'PENDIENTE', resumen: 'Factura puntual 12.100,00 EUR', impacto: 12100, payload: { invId: 'i-brret', motivo: 'Importe alto (12.100,00 EUR) y vencimiento de 45 días (habitual: 10)' } },
    { id: 'ap-5', tipo: 'REVISION_TARIFA', clientId: 'c-cierzo', solicitante: 'u-ana', fecha: '2026-12-03', estado: 'PENDIENTE', resumen: 'Tarifa 500,00 → 800,00 EUR/mes', impacto: 3600, payload: { subId: null, anterior: 500, nuevo: 800, desde: '2027-01-01', motivo: 'Paso a tramo de facturación anual de 100.000 EUR (tabla de tarifas)' } },
    {
      id: 'ap-6', tipo: 'OPERACION_FACTURA', clientId: 'c-alfa', solicitante: 'u-marta', fecha: '2026-12-08', estado: 'PENDIENTE', resumen: 'Rectificar F2026-000123 (1.210,00 → 968,00)', impacto: 242,
      payload: { invId: 'i-123', op: 'RECTIFICAR', nuevas: [{ concepto: 'Plan Pro noviembre', precio: 800 }], motivo: 'Compensación pactada con el cliente: 20 % menos en noviembre por la parada técnica del servicio' },
    },
    {
      id: 'ap-88', tipo: 'DESCUENTO', clientId: 'c-brisa', solicitante: 'u-ana', fecha: '2026-11-30', estado: 'APROBADA', resumen: 'Descuento 5 %', impacto: 300,
      payload: { tipo: 'PORCENTAJE', valor: 5, desde: '2026-12-01', hasta: '2027-02-28', motivo: 'Cliente estratégico' },
      decision: { por: 'u-marta', fecha: '2026-12-06T10:31', motivo: 'Cliente estratégico' },
    },
  ];
  approvals.forEach((a) => {
    a.hilo = [];
    if (a.payload && 'subId' in a.payload && !a.payload.subId) a.payload.subId = clients.find((c) => c.id === a.clientId).subs[0].id;
    if (a.tipo === 'FACTURA_RETENIDA') {
      const inv = invoices.find((i) => i.id === a.payload.invId);
      a.payload.snap = { tipo: inv.tipo, dias: inv.dias, lines: JSON.parse(JSON.stringify(inv.lines)) };
    }
    if (a.tipo === 'OPERACION_FACTURA') a.payload.baseTotal = 1210;
  });

  const incidents = [
    {
      id: 'INC-0042', tipo: 'ENTREGA', clientId: 'c-alfa', invoiceId: 'i-123', commId: 'cm-123-aviso', titulo: 'Aviso de impago rebotado', prioridad: 'ALTA', estado: 'ABIERTA', responsable: 'u-ana', creada: '2026-12-07T09:05',
      detalle: 'Factura F2026-000123 · destinatario pagos@alfa-renovables.es · motivo del proveedor: buzón inexistente',
      comentarios: [{ autor: 'u-ana', fecha: '2026-12-08T09:12', texto: 'Llamo al cliente para confirmar el correo.' }],
    },
    {
      id: 'INC-0039', tipo: 'COBRO', clientId: 'c-brisa', invoiceId: 'i-101', titulo: 'Cobro de noviembre no recibido', prioridad: 'MEDIA', estado: 'EN_CURSO', responsable: 'u-ana', creada: '2026-12-02T11:40',
      detalle: 'El cliente indica que pagó por transferencia el 30/11, pero no aparece en los movimientos.',
      comentarios: [{ autor: 'u-marta', fecha: '2026-12-07T16:20', texto: '@Ana Ruiz pide al cliente el justificante de la transferencia.' }],
    },
  ];

  const notifications = [
    { id: 'n-1', userId: 'u-ana', fecha: '2026-12-07T09:05', tipo: 'ENTREGA', texto: 'Aviso de impago rebotado: F2026-000123', link: '#/incidencias/INC-0042', leida: false, resuelta: false, accion: true },
    { id: 'n-2', userId: 'u-ana', fecha: '2026-12-07T16:20', tipo: 'MENCION', texto: 'Marta Gil te ha mencionado en INC-0039', link: '#/incidencias/INC-0039', leida: true, resuelta: false },
    { id: 'n-3', userId: 'u-ana', fecha: '2026-12-06T10:31', tipo: 'APROBACION', texto: 'Descuento aprobado: Brisa Eólica S.A.', link: '#/clientes/c-brisa', leida: true, resuelta: true },
    { id: 'n-4', userId: 'u-marta', fecha: '2026-12-08T08:40', tipo: 'APROBACION', texto: 'Nueva solicitud: Descuento 20 % · Alfa Renovables S.L.', link: '#/aprobaciones/ap-1', leida: false, resuelta: false },
    { id: 'n-5', userId: 'u-marta', fecha: '2026-12-07T12:10', tipo: 'APROBACION', texto: 'Nueva solicitud: Descuento 10 % · Brisa Eólica S.A.', link: '#/aprobaciones/ap-2', leida: false, resuelta: false },
    { id: 'n-6', userId: 'u-marta', fecha: '2026-12-04T17:00', tipo: 'APROBACION', texto: 'Factura retenida: Brisa Eólica S.A. (12.100,00 EUR)', link: '#/aprobaciones/ap-4', leida: false, resuelta: false },
    { id: 'n-7', userId: 'u-marta', fecha: '2026-12-03T10:15', tipo: 'APROBACION', texto: 'Revisión de tarifa: Cierzo Energía', link: '#/aprobaciones/ap-5', leida: false, resuelta: false },
    { id: 'n-8', userId: 'u-jorge', fecha: '2026-12-08T08:40', tipo: 'APROBACION', texto: 'Descuento 20 % de Alfa Renovables supera el umbral (15 %)', link: '#/aprobaciones/ap-1', leida: false, resuelta: false },
    { id: 'n-9', userId: 'u-jorge', fecha: '2026-12-08T09:30', tipo: 'APROBACION', texto: 'Operación sobre F2026-000123 solicitada por Marta Gil', link: '#/aprobaciones/ap-6', leida: false, resuelta: false },
    { id: 'n-10', userId: 'u-jorge', fecha: '2026-12-05T13:00', tipo: 'APROBACION', texto: 'Factura retenida de Marta Gil: Viento Sur S.L.', link: '#/aprobaciones/ap-3', leida: false, resuelta: false },
    { id: 'n-11', userId: 'u-jorge', fecha: '2026-12-08T07:15', tipo: 'ALERTA', texto: 'Error de integración: Revolut no responde', link: '#/monitorizacion', leida: false, resuelta: false },
  ];

  const prefs = {};
  users.forEach((u) => {
    prefs[u.id] = {
      Pagos: { app: true, correo: false, resumen: true }, Vencimientos: { app: true, correo: false, resumen: true },
      'Incidencias y menciones': { app: true, correo: true, resumen: false }, Aprobaciones: { app: true, correo: true, resumen: false },
      'Alertas configuradas': { app: true, correo: true, resumen: false },
    };
  });

  const tasks = [
    { id: 't-1', clientId: 'c-alfa', texto: 'Llamar para actualizar contacto de pagos', fecha: '2026-12-09', responsable: 'u-ana', hecha: false },
    { id: 't-2', clientId: 'c-cierzo', texto: 'Enviar contrato firmado', fecha: '2026-12-15', responsable: 'u-ana', hecha: false },
    { id: 't-3', clientId: 'c-mareas', texto: 'Revisar renovación del contrato', fecha: '2026-12-18', responsable: 'u-marta', hecha: false },
  ];

  const tvars = {
    FACTURA: ['empresa', 'contacto', 'numero_factura', 'importe', 'vencimiento', 'enlace_pdf'],
    RECORDATORIO_PREVIO: ['empresa', 'contacto', 'numero_factura', 'importe', 'vencimiento', 'responsable'],
    AVISO_IMPAGO: ['empresa', 'contacto', 'numero_factura', 'importe', 'vencimiento', 'responsable'],
    BIENVENIDA: ['empresa', 'contacto', 'responsable'],
  };
  const templates = [
    { id: 'tp-1', tipo: 'FACTURA', idioma: 'es', versiones: [
      { v: 1, asunto: 'Factura {numero_factura}', cuerpo: 'Hola, {contacto}:\nAdjuntamos la factura {numero_factura}.', autor: 'u-marta', fecha: '2026-01-10' },
      { v: 2, asunto: 'Factura {numero_factura} de TurbineH', cuerpo: 'Hola, {contacto}:\nAdjuntamos la factura {numero_factura} de {empresa} por {importe}.', autor: 'u-marta', fecha: '2026-04-02' },
      { v: 3, asunto: 'Factura {numero_factura} de TurbineH', cuerpo: 'Hola, {contacto}:\nAdjuntamos la factura {numero_factura} de {empresa} por {importe}, con vencimiento el {vencimiento}.\nPuedes descargarla aquí: {enlace_pdf}\n\nUn saludo,\nTurbineH', autor: 'u-marta', fecha: '2026-09-15' },
    ] },
    { id: 'tp-2', tipo: 'RECORDATORIO_PREVIO', idioma: 'es', versiones: [
      { v: 1, asunto: 'Recordatorio: factura {numero_factura}', cuerpo: 'Hola, {contacto}:\nTe recordamos que la factura {numero_factura} vence el {vencimiento}.', autor: 'u-marta', fecha: '2026-01-10' },
      { v: 2, asunto: 'Recordatorio: la factura {numero_factura} vence el {vencimiento}', cuerpo: 'Hola, {contacto}:\nTe recordamos que la factura {numero_factura} de {empresa} por {importe} vence el {vencimiento}.\nSi ya la has pagado, ignora este mensaje.\n\nUn saludo,\n{responsable}', autor: 'u-marta', fecha: '2026-06-20' },
    ] },
    { id: 'tp-3', tipo: 'AVISO_IMPAGO', idioma: 'es', versiones: [
      { v: 1, asunto: 'Factura {numero_factura} vencida', cuerpo: 'Hola, {contacto}:\nLa factura {numero_factura} está vencida.', autor: 'u-marta', fecha: '2026-01-10' },
      { v: 2, asunto: 'Factura {numero_factura} pendiente de pago', cuerpo: 'Hola, {contacto}:\nLa factura {numero_factura} de {empresa} por {importe} venció el {vencimiento}. Contacta con {responsable} si necesitas ayuda o ya has realizado el pago.\n\nUn saludo,\nTurbineH', autor: 'u-marta', fecha: '2026-11-02' },
    ] },
    { id: 'tp-4', tipo: 'BIENVENIDA', idioma: 'es', versiones: [
      { v: 1, asunto: 'Bienvenido a TurbineH, {empresa}', cuerpo: 'Hola, {contacto}:\nTe damos la bienvenida. Tu persona de contacto será {responsable}.', autor: 'u-marta', fecha: '2026-01-10' },
    ] },
  ];

  const audit = [
    { id: 'au-1', ts: '2026-12-06T10:31', user: 'u-marta', accion: 'Aprobar descuento', entidad: 'SolicitudDescuento 88', detalle: 'Brisa Eólica S.A.', cambios: [{ campo: 'estado', antes: 'PENDIENTE', despues: 'APROBADA' }, { campo: 'motivoDecision', antes: '', despues: 'Cliente estratégico' }] },
    { id: 'au-2', ts: '2026-12-07T09:14', user: null, accion: 'Error técnico', entidad: 'EjecucionTarea 311', detalle: 'Envío de aviso de impago rebotado (F2026-000123)', cambios: [{ campo: 'resultado', antes: 'EN_COLA', despues: 'REBOTADA' }] },
    { id: 'au-3', ts: '2026-12-07T18:02', user: 'u-jorge', accion: 'Modificar configuración', entidad: 'ConfiguracionSistema', detalle: 'Fecha de efecto 01/01/2027', cambios: [{ campo: 'recordatorioVencimiento', antes: '3', despues: '5' }] },
  ];

  const config = {
    series: [
      { codigo: 'F2026', prefijo: 'F2026-', ultimo: 145, tipo: 'ORDINARIA' },
      { codigo: 'R2026', prefijo: 'F2026-R', ultimo: 12, tipo: 'RECTIFICATIVA' },
    ],
    tarifas: [{ hasta: 100000, precio: 800 }, { hasta: 500000, precio: 1000 }, { hasta: null, precio: 1400 }],
    planes: [{ nombre: 'Plan Básico', precio: 500 }, { nombre: 'Plan Pro', precio: 1000 }, { nombre: 'Plan Business', precio: 2000 }],
    umbralDescuento: 15, umbralImporte: 10000, impuestos: [21, 10], vencimientoGeneral: 30,
    recordatorioPrevio: 3, recordatorioVencimiento: 5, impagoCada: 2, ia: false, fechaEfecto: '2027-01-01', retencionInformes: 24,
  };

  return {
    version: 2, rev: 0, today: '2026-12-08', lastGenerated: '2026-12', configPending: null, invites: {}, alertSent: {}, mailLog: [], session: null, users, clients, invoices, movements, approvals, incidents, notifications, prefs, tasks, templates, tvars, audit, config,
    favs: { 'u-ana': ['c-alfa', 'c-alfaserv', 'c-brisa'], 'u-marta': ['c-mareas'], 'u-jorge': [] },
    savedFilters: { 'u-ana': [{ nombre: 'Mis impagados', f: { q: '', sector: '', estadoFactura: 'IMPAGADA', tag: '', fav: false } }], 'u-marta': [], 'u-jorge': [] },
    alerts: [
      { id: 'al-1', regla: 'DIAS_VENCIDA', umbral: 15, activa: true },
      { id: 'al-2', regla: 'IMPORTE_PENDIENTE', umbral: 5000, activa: true },
    ],
    objectives: [
      { periodo: '2026-12', valor: 120000, por: 'u-marta', fecha: '2026-12-01' },
      { periodo: '2027-01', valor: 125000, por: 'u-marta', fecha: '2026-12-01' },
    ],
    costCenters: [
      { id: 'cc-norte', nombre: 'Eólica Norte', tipo: 'CENTRO_COSTE', activo: true },
      { id: 'cc-sur', nombre: 'Eólica Sur', tipo: 'CENTRO_COSTE', activo: true },
      { id: 'cc-piloto', nombre: 'Piloto sensores', tipo: 'PROYECTO', activo: true },
    ],
    reports: [
      { id: 'r-1', nombre: 'Facturación oct-nov (PDF)', formato: 'PDF', generado: '2026-12-08T10:02', genMs: Date.now() - 3600000, expMs: Date.now() + 23 * 3600000, user: 'u-ana', filtros: { desde: '2026-10-01', hasta: '2026-11-30', responsable: 'u-ana', tipo: 'RECURRENTE' } },
      { id: 'r-2', nombre: 'Impagos septiembre (CSV)', formato: 'CSV', generado: '2026-10-01T09:00', genMs: Date.now() - 68 * 86400000, expMs: Date.now() - 67 * 86400000, user: 'u-ana', filtros: { desde: '2026-09-01', hasta: '2026-09-30', responsable: 'u-ana', estado: 'IMPAGADA' } },
    ],
    monitor: {
      generacion: { ts: '2026-12-01T06:00', estado: 'COMPLETADA', errores: 0 },
      backup: { ts: '2026-12-08T03:00', estado: 'COMPLETADA' },
      cola: [
        { id: 'q-1', tipo: 'RECORDATORIO_PREVIO', destinatario: 'facturas@brisaeolica.com', estado: 'EN_COLA' },
        { id: 'q-2', tipo: 'RECORDATORIO_PREVIO', destinatario: 'contabilidad@cierzoenergia.es', estado: 'EN_COLA' },
        { id: 'q-3', tipo: 'AVISO_IMPAGO', destinatario: 'pagos@vientosur.es', estado: 'REINTENTO' },
      ],
      errores: [
        { ts: '2026-12-08T07:15', origen: 'CONSULTA_PAGOS', ident: 'E-20261208-0007', desc: 'Revolut no responde; se reintentará', detalle: 'Tiempo de espera agotado (30 s) al consultar movimientos de la cuenta EUR. Siguiente intento automático en 15 minutos. Los cobros ya importados no se ven afectados.' },
      ],
      metricas: { tiempoGeneracion: '4 min', fallosEnvio: '1,2 %' },
    },
    login: {},
    resetTokens: {},
    incCounter: 42,
  };
};
