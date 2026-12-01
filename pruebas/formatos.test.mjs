import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMATOS, KPIS, datosIniciales, calcular, validar, htmlImpresion, nombreArchivo, nivelDeNota, limpiarPlantilla, registrarFormatos, formatosDisponibles, formato } from '../movil/js/formatos.js';
import { NOMBRES_FORMATO } from '../movil/js/tablero.js';

const aud = { nombre: 'Ana Pérez', sap: '50012345', nave: 'Secos', turno: 'Mañana' };

test('los 5 formatos arman datos iniciales con el perfil del auditor', () => {
  assert.equal(FORMATOS.length, 5);
  for (const f of FORMATOS) {
    const d = datosIniciales(f.id, aud, new Date('2026-11-30T15:00:00Z'));
    assert.equal(d.auditor, 'Ana Pérez', f.id);
    assert.equal(d.sap, '50012345', f.id);
    assert.ok(validar(f.id, d).length > 0, `${f.id}: vacío no se puede enviar`);
  }
});

test('Formato 1: sugiere puntajes, pondera y da la nota final', () => {
  const d = datosIniciales('f1', aud);
  d.supervisor = 'Carlos'; d.periodo = '2026-11';
  const res = { k1: 99.6, k2: 104, k3: 0, k4: 100, k5: 0 };
  d.kpis.forEach((k) => { k.resultado = res[k.id]; });
  assert.deepEqual(validar('f1', d), []);
  const m = calcular('f1', d);
  assert.deepEqual(m.kpis.map((k) => k.sugerido), [4, 4, 4, 4, 4]);
  assert.equal(m.nota, 4); assert.equal(m.nivel, 'Bueno');
  d.kpis[0].puntaje = 5; // el supervisor sube el 1
  assert.equal(calcular('f1', d).nota, 4.35);
  d.kpis[2].resultado = 3; d.kpis[2].puntaje = '';
  const m2 = calcular('f1', d);
  assert.equal(m2.kpis[2].puntaje, 1);
  assert.ok(m2.hallazgos.some((h) => /Calidad/.test(h.item) && h.critico));
  assert.equal(KPIS.reduce((s, k) => s + k.peso, 0).toFixed(2), '1.00');
  assert.equal(nivelDeNota(4.6), 'Sobresaliente'); assert.equal(nivelDeNota(1.2), 'Crítico');
});

test('Formato 2: 3 a 5 pallets, conformidad y reproceso por ítem crítico', () => {
  const d = datosIniciales('f2', aud);
  d.ruta = 'R12 Ara 345'; d.supervisor = 'Carlos';
  for (const p of d.pallets) for (const it of p.items) it.valor = 'si';
  d.pallets[1].items[1].valor = 'no'; d.pallets[1].items[1].obs = 'Atún 170 g trocado por 80 g';
  assert.deepEqual(validar('f2', d), []);
  const m = calcular('f2', d);
  assert.equal(m.revisados, 3); assert.equal(m.aprobados, 2); assert.equal(m.conformidad, 66.7);
  assert.equal(m.reproceso, 'Sí');
  d.pallets[1].items[1].valor = 'si'; d.pallets[1].items[5].valor = 'no'; d.pallets[1].items[5].obs = 'vinipel suelto';
  assert.equal(calcular('f2', d).reproceso, 'No');
  d.pallets[2].items[0].valor = ''; assert.ok(validar('f2', d).some((x) => /faltan/.test(x)));
});

test('Formato 3: vehículo, estibas, temperatura de fríos y precinto', () => {
  const d = datosIniciales('f3', { ...aud, nave: 'Fríos' });
  d.placa = 'TSX123'; d.ruta = 'R5';
  d.vehiculo.forEach((it) => { it.valor = 'si'; });
  d.estibas_manifiesto = 12; d.estibas_cargadas = 11; d.temp_vehiculo = 6; d.precinto = 'A123';
  const m = calcular('f3', d);
  assert.equal(m.apto, false);
  assert.ok(m.hallazgos.some((h) => h.item === 'Estibas'));
  assert.ok(m.hallazgos.some((h) => /Temperatura/.test(h.item)));
});

test('Formato 4: conteo ciego da exactitud por línea', () => {
  const d = datosIniciales('f4', aud);
  d.pallet = 'LPN1'; d.tienda = 'Ara 12'; d.liberado = 'Sí';
  d.lineas = [{ sku: '1', contado: 10, sistema: 10 }, { sku: '2', contado: 4, sistema: 5 }, { sku: '3', contado: 6, sistema: 6, trocado: true }, { sku: '4', contado: 8, sistema: 8 }];
  assert.deepEqual(validar('f4', d), []);
  const m = calcular('f4', d);
  assert.equal(m.exactitud, 50); assert.equal(m.faltantes, 1); assert.equal(m.trocados, 1);
});

test('Formato 5: reclamo crítico abierto', () => {
  const d = datosIniciales('f5', aud);
  d.tienda = 'Ara 99'; d.tipo = 'Vencido / próximo a vencer'; d.accion = 'Revisar FEFO'; d.cantidad = 3;
  const m = calcular('f5', d);
  assert.equal(m.critico, true); assert.equal(m.abierta, true);
});

test('hoja de impresión con nombre y SAP; nombre del PDF', () => {
  const d = datosIniciales('f2', aud);
  const h = htmlImpresion('f2', d, { auditor: aud, registro: { id: 'R1', creado: '2026-11-30T15:00:00Z' } });
  assert.match(h, /AUDITORÍA AL AUDITOR/); assert.match(h, /SAP 50012345/); assert.match(h, /Ana Pérez/);
  assert.equal(nombreArchivo('f2', d, aud), 'FORMATO 2 - Chequeo en muelle 3 a 5 pallets - ' + d.fecha + ' - Ana Perez - SAP 50012345.pdf');
  assert.doesNotMatch(htmlImpresion('f1', { ...datosIniciales('f1', aud), supervisor: '<script>' }, { auditor: aud }), /<script>/);
});

test('formato personalizado: se limpia, se registra y funciona como los fijos', () => {
  const ia = { codigo: 'FT-01', titulo: 'Revisión de muelle', encabezado: [{ etiqueta: 'Auditor' }, { etiqueta: 'Muelle', requerido: true }],
    secciones: [{ tipo: 'checklist', titulo: 'Muelle', items: [{ titulo: 'Piso limpio', critico: true }, 'Luz'] }, { tipo: 'kpis' }, { tipo: 'lineas', titulo: 'Pallets', columnas: ['Pallet', { etiqueta: 'OK', tipo: 'sino' }] }] };
  const { formato: def } = limpiarPlantilla(ia, { id: 'p-test01' });
  assert.deepEqual(limpiarPlantilla(def).formato, def, 'limpiar dos veces da lo mismo');
  assert.deepEqual(def.encabezado.map((c) => c.id), ['fecha', 'auditor', 'sap', 'muelle']);
  assert.deepEqual(def.secciones.map((s) => s.tipo), ['checklist', 'lineas']);
  registrarFormatos([{ id: 'p-test01', version: 3, activo: true, definicion: def }]);
  assert.equal(FORMATOS.length, 5);
  assert.equal(formatosDisponibles().length, 6);
  assert.equal(formato('p-test01').version, 3);
  assert.equal(NOMBRES_FORMATO['p-test01'], 'Revisión de muelle');
  const d = datosIniciales('p-test01', aud);
  assert.equal(d.auditor, 'Ana Pérez'); assert.equal(d.sap, '50012345');
  d.muelle = '4';
  const lista = def.secciones[0].id;
  d[lista] = [{ n: 1, valor: 'no', obs: 'Hay vinipel' }, { n: 2, valor: 'si', obs: '' }];
  assert.deepEqual(validar('p-test01', d), []);
  const m = calcular('p-test01', d);
  assert.equal(m.conformidad, 50); assert.equal(m.hallazgos[0].critico, true);
  assert.match(htmlImpresion('p-test01', d, { auditor: aud }), /SAP 50012345/);
  registrarFormatos([{ id: 'p-test01', activo: false, definicion: def }]);
  assert.equal(formatosDisponibles().length, 5);
  assert.ok(formato('p-test01'), 'el desactivado se sigue encontrando (para sus registros)');
  registrarFormatos([]);
});
