const test = require("node:test");
const assert = require("node:assert/strict");

const { detectarFilaEncabezado, leerVistaPrevia, leerMarcaciones } = require("../../src/recursos/scripts/excel/importador.js");

/** Crea un objeto que imita la interfaz mínima de ExcelJS (`eachRow`) que
 * usa importador.js, a partir de un arreglo de arreglos (filas). Esto
 * permite probar toda la lógica de mapeo/detección sin depender de la
 * librería real ni de un archivo .xlsx de verdad. */
function hojaFalsa(filas) {
  return {
    eachRow(opciones, callback) {
      filas.forEach((valores, i) => {
        callback({ values: [undefined, ...valores] }, i + 1);
      });
    },
  };
}

test("detecta la fila de encabezado cuando hay metadatos antes de la tabla", () => {
  const hoja = hojaFalsa([
    ["Informe de asistencia"],
    ["Desde:", "01/06/2026"],
    ["Hasta:", "30/06/2026"],
    ["Compañía:", "Prueba SAC"],
    ["Código", "Nombre", "Fecha", "Entrada", "Salida"],
    ["E001", "Juan Pérez", "08/06/2026", "08:00", "17:00"],
  ]);
  assert.equal(detectarFilaEncabezado(hoja), 5);
});

test("sin metadatos previos, detecta la fila 1 como encabezado", () => {
  const hoja = hojaFalsa([
    ["Código", "Nombre", "Fecha", "Entrada", "Salida"],
    ["E001", "Juan Pérez", "08/06/2026", "08:00", "17:00"],
  ]);
  assert.equal(detectarFilaEncabezado(hoja), 1);
});

test("procesamiento completo con metadatos previos: 0 incidencias, 1 marcación leída", () => {
  const hoja = hojaFalsa([
    ["Informe de asistencia"],
    ["Compañía:", "Prueba SAC"],
    ["Código", "Nombre", "Fecha", "Entrada", "Salida"],
    ["E001", "Juan Pérez", "08/06/2026", "08:00", "17:00"],
  ]);
  const filaEncabezado = detectarFilaEncabezado(hoja);
  const mapeo = { codigo: "Código", nombre: "Nombre", fecha: "Fecha", entrada: "Entrada", salida: "Salida" };
  const resultado = leerMarcaciones(hoja, mapeo, filaEncabezado);

  assert.equal(resultado.segmentos.length, 1);
  assert.equal(resultado.incidencias.length, 0);
  assert.equal(resultado.segmentos[0].fechaFilaTexto, "2026-06-08");
});

test("columna 'Salida' duplicada: usa la primera aparición, no la última", () => {
  const hoja = hojaFalsa([
    ["Código", "Nombre", "Fecha", "Entrada", "Salida", "Observación", "Salida"],
    ["E001", "Juan Pérez", "08/06/2026", "08:00", "17:00", "", ""],
  ]);
  const mapeo = { codigo: "Código", nombre: "Nombre", fecha: "Fecha", entrada: "Entrada", salida: "Salida" };
  const resultado = leerMarcaciones(hoja, mapeo, 1);

  assert.equal(resultado.segmentos.length, 1);
  const seg = resultado.segmentos[0];
  assert.equal(seg.salidaDt.getHours(), 17);
  assert.equal(seg.salidaDt.getMinutes(), 0);
});

test("fila sin identificador de trabajador genera incidencia y se excluye", () => {
  const hoja = hojaFalsa([
    ["Código", "Nombre", "Fecha", "Entrada", "Salida"],
    ["", "Sin código", "08/06/2026", "08:00", "17:00"],
  ]);
  const mapeo = { codigo: "Código", nombre: "Nombre", fecha: "Fecha", entrada: "Entrada", salida: "Salida" };
  const resultado = leerMarcaciones(hoja, mapeo, 1);

  assert.equal(resultado.segmentos.length, 0);
  assert.equal(resultado.incidencias.length, 1);
});

test("vista previa devuelve encabezados y filas de datos según la fila indicada", () => {
  const hoja = hojaFalsa([
    ["Informe"],
    ["Código", "Nombre", "Fecha", "Entrada", "Salida"],
    ["E001", "Juan Pérez", "08/06/2026", "08:00", "17:00"],
    ["E002", "Ana Torres", "08/06/2026", "09:00", "18:00"],
  ]);
  const { encabezados, datos } = leerVistaPrevia(hoja, 2, 10);
  assert.deepEqual(encabezados, ["Código", "Nombre", "Fecha", "Entrada", "Salida"]);
  assert.equal(datos.length, 2);
  assert.equal(datos[0][0], "E001");
});

test("lanza error claro si falta mapear fecha/entrada/salida", () => {
  const hoja = hojaFalsa([
    ["Código", "Nombre"],
    ["E001", "Juan Pérez"],
  ]);
  const mapeo = { codigo: "Código", nombre: "Nombre" };
  assert.throws(() => leerMarcaciones(hoja, mapeo, 1), /fecha, entrada y salida/);
});
