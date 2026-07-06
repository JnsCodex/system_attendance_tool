const test = require("node:test");
const assert = require("node:assert/strict");

const Modelos = require("../../src/recursos/scripts/nucleo/modelos.js");
const { resolverSegmento, construirJornadas } = require("../../src/recursos/scripts/nucleo/constructorJornadas.js");
const { clasificarHoras, calcularHorasExtra } = require("../../src/recursos/scripts/nucleo/clasificadorHoras.js");

function reglas(overrides) {
  return Object.assign(Modelos.reglasPorDefecto(), overrides || {});
}

test("cruce de medianoche: fusión de dos filas -> una sola jornada de 05:54", () => {
  const seg1 = resolverSegmento("T001", "2026-06-08", { horas: 20, minutos: 58 }, { horas: 23, minutos: 59 }, 1);
  const seg2 = resolverSegmento("T001", "2026-06-09", { horas: 0, minutos: 0 }, { horas: 2, minutos: 52 }, 2);

  const { jornadas } = construirJornadas([seg1, seg2], reglas());

  assert.equal(jornadas.length, 1);
  const j = jornadas[0];
  assert.equal(j.fechaTrabajada, "2026-06-08");
  assert.equal(j.horasTotalesMin, 5 * 60 + 54);
});

test("cruce de medianoche: distribución diurno/nocturno = 1:02 / 4:52", () => {
  const seg1 = resolverSegmento("T001", "2026-06-08", { horas: 20, minutos: 58 }, { horas: 23, minutos: 59 }, 1);
  const seg2 = resolverSegmento("T001", "2026-06-09", { horas: 0, minutos: 0 }, { horas: 2, minutos: 52 }, 2);
  const { jornadas } = construirJornadas([seg1, seg2], reglas());
  const j = jornadas[0];

  const { diurnasMin, nocturnasMin } = clasificarHoras(j.entradaDt, j.salidaDt, reglas());
  assert.equal(diurnasMin, 62); // 1:02
  assert.equal(nocturnasMin, 292); // 4:52
  assert.equal(diurnasMin + nocturnasMin, j.horasTotalesMin);
});

test("ejemplo simple del enunciado: 20:00 -> 02:00 = 2h diurnas, 4h nocturnas", () => {
  const seg = resolverSegmento("T002", "2026-06-08", { horas: 20, minutos: 0 }, { horas: 2, minutos: 0 }, 1);
  const { jornadas } = construirJornadas([seg], reglas());
  const j = jornadas[0];
  const { diurnasMin, nocturnasMin } = clasificarHoras(j.entradaDt, j.salidaDt, reglas());
  assert.equal(diurnasMin, 120);
  assert.equal(nocturnasMin, 240);
});

test("jornada diurna simple 08:00-17:00: todo diurno", () => {
  const seg = resolverSegmento("T003", "2026-06-08", { horas: 8, minutos: 0 }, { horas: 17, minutos: 0 }, 1);
  const { jornadas } = construirJornadas([seg], reglas());
  const { diurnasMin, nocturnasMin } = clasificarHoras(jornadas[0].entradaDt, jornadas[0].salidaDt, reglas());
  assert.equal(diurnasMin, 9 * 60);
  assert.equal(nocturnasMin, 0);
});

test("jornada totalmente nocturna 23:00-05:00: todo nocturno", () => {
  const seg = resolverSegmento("T004", "2026-06-08", { horas: 23, minutos: 0 }, { horas: 5, minutos: 0 }, 1);
  const { jornadas } = construirJornadas([seg], reglas());
  const { diurnasMin, nocturnasMin } = clasificarHoras(jornadas[0].entradaDt, jornadas[0].salidaDt, reglas());
  assert.equal(diurnasMin, 0);
  assert.equal(nocturnasMin, 6 * 60);
});

test("gap mayor al umbral: dos jornadas independientes", () => {
  const r = reglas({ tiempoMaximoEntreMarcacionesMin: 120 });
  const seg1 = resolverSegmento("T005", "2026-06-08", { horas: 8, minutos: 0 }, { horas: 12, minutos: 0 }, 1);
  const seg2 = resolverSegmento("T005", "2026-06-08", { horas: 18, minutos: 0 }, { horas: 22, minutos: 0 }, 2);
  const { jornadas } = construirJornadas([seg1, seg2], r);
  assert.equal(jornadas.length, 2);
});

test("jornada partida dentro del umbral se fusiona (refrigerio informativo, no se descuenta)", () => {
  const r = reglas({ tiempoMaximoEntreMarcacionesMin: 120 });
  const seg1 = resolverSegmento("T006", "2026-06-08", { horas: 8, minutos: 0 }, { horas: 12, minutos: 0 }, 1);
  const seg2 = resolverSegmento("T006", "2026-06-08", { horas: 13, minutos: 0 }, { horas: 17, minutos: 0 }, 2);
  const { jornadas } = construirJornadas([seg1, seg2], r);
  assert.equal(jornadas.length, 1);
  assert.equal(jornadas[0].horasTotalesMin, 9 * 60); // span completo 8:00-17:00
  assert.equal(jornadas[0].tiempoRefrigerioMin, 60);
});

test("entrada sin salida genera incidencia y ninguna jornada", () => {
  const seg = resolverSegmento("T007", "2026-06-08", { horas: 8, minutos: 0 }, null, 1);
  const { jornadas, incidenciasGlobales } = construirJornadas([seg], reglas());
  assert.equal(jornadas.length, 0);
  assert.equal(incidenciasGlobales.length, 1);
  assert.equal(incidenciasGlobales[0].tipo, Modelos.TipoIncidencia.ENTRADA_SIN_SALIDA);
});

test("trabajador sin identificación", () => {
  const seg = resolverSegmento("", "2026-06-08", { horas: 8, minutos: 0 }, { horas: 17, minutos: 0 }, 1);
  const { jornadas, incidenciasGlobales } = construirJornadas([seg], reglas());
  assert.equal(jornadas.length, 0);
  assert.equal(incidenciasGlobales[0].tipo, Modelos.TipoIncidencia.TRABAJADOR_SIN_IDENTIFICACION);
});

test("jornada demasiado larga marca incidencia", () => {
  const r = reglas({ jornadaMaximaRazonableMin: 16 * 60 });
  const seg = resolverSegmento("T008", "2026-06-08", { horas: 6, minutos: 0 }, { horas: 23, minutos: 30 }, 1);
  const { jornadas } = construirJornadas([seg], r);
  assert.equal(jornadas.length, 1);
  assert.ok(jornadas[0].incidencias.some((i) => i.tipo === Modelos.TipoIncidencia.JORNADA_DEMASIADO_LARGA));
});

test("horas extra: sin exceso no hay extra", () => {
  const { extra25Min, extra35Min } = calcularHorasExtra(8 * 60, reglas());
  assert.equal(extra25Min, 0);
  assert.equal(extra35Min, 0);
});

test("horas extra: exceso dentro del tramo 25%", () => {
  const r = reglas({ jornadaOrdinariaMin: 8 * 60, inicioHorasExtrasMin: 2 * 60 });
  const { extra25Min, extra35Min } = calcularHorasExtra(9 * 60, r);
  assert.equal(extra25Min, 60);
  assert.equal(extra35Min, 0);
});

test("horas extra: exceso supera el tramo 25% y pasa a 35%", () => {
  const r = reglas({ jornadaOrdinariaMin: 8 * 60, inicioHorasExtrasMin: 2 * 60 });
  const { extra25Min, extra35Min } = calcularHorasExtra(11 * 60, r);
  assert.equal(extra25Min, 120);
  assert.equal(extra35Min, 60);
});
