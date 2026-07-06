const test = require("node:test");
const assert = require("node:assert/strict");

const Modelos = require("../../src/recursos/scripts/nucleo/modelos.js");
const { procesarHoja } = require("../../src/recursos/scripts/servicios/procesador.js");

function hojaFalsa(filas) {
  return {
    eachRow(opciones, callback) {
      filas.forEach((valores, i) => callback({ values: [undefined, ...valores] }, i + 1));
    },
  };
}

test("pipeline completo: archivo de ejemplo con cruce de medianoche y fila incompleta", async () => {
  const hoja = hojaFalsa([
    ["Cod Empleado", "Nombre Completo", "Area", "Fecha Marcacion", "Hora Entrada", "Hora Salida"],
    ["T001", "Ana Torres", "Ventas", "08/06/2026", "08:00", "17:00"],
    ["T002", "Luis Pérez", "Logística", "08/06/2026", "20:58", "23:59"],
    ["T002", "Luis Pérez", "Logística", "09/06/2026", "00:00", "02:52"],
    ["T003", "Marta Ruiz", "Contabilidad", "08/06/2026", "09:00", ""],
  ]);

  const mapeo = {
    codigo: "Cod Empleado", nombre: "Nombre Completo", departamento: "Area",
    fecha: "Fecha Marcacion", entrada: "Hora Entrada", salida: "Hora Salida",
  };

  const resultado = await procesarHoja(hoja, mapeo, Modelos.reglasPorDefecto(), 1);

  assert.equal(resultado.jornadas.length, 2);
  assert.ok(resultado.incidencias.some((i) => i.trabajadorId === "T003"));

  const jornadaLuis = resultado.jornadas.find((j) => j.trabajadorId === "T002");
  assert.equal(jornadaLuis.horasTotalesMin, 5 * 60 + 54);
});

test("pipeline completo: archivo real con metadatos previos y columna duplicada", async () => {
  const hoja = hojaFalsa([
    ["Informe de asistencia"],
    ["Compañía:", "Trapani"],
    ["Código", "Nombre", "Fecha", "Entrada", "Salida", "Obs", "Salida"],
    ["E001", "Juan Pérez", "01/06/2026", "07:00", "12:00", "", ""],
    ["E001", "Juan Pérez", "01/06/2026", "13:00", "18:00", "", ""],
  ]);

  const { detectarFilaEncabezado } = require("../../src/recursos/scripts/excel/importador.js");
  const filaEncabezado = detectarFilaEncabezado(hoja);
  assert.equal(filaEncabezado, 3);

  const mapeo = { codigo: "Código", nombre: "Nombre", fecha: "Fecha", entrada: "Entrada", salida: "Salida" };
  const resultado = await procesarHoja(hoja, mapeo, Modelos.reglasPorDefecto(), filaEncabezado);

  assert.equal(resultado.jornadas.length, 1);
  assert.equal(resultado.jornadas[0].horasTotalesMin, 11 * 60); // 07:00 a 18:00
  assert.equal(resultado.jornadas[0].tiempoRefrigerioMin, 60); // hueco de almuerzo
});
