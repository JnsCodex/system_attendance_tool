const test = require("node:test");
const assert = require("node:assert/strict");
const { generarContenidoCsv } = require("../../src/utilidades/exportarCsv.js");

test("genera CSV simple con encabezado y filas", () => {
  const csv = generarContenidoCsv([{ a: "1", b: "2" }, { a: "3", b: "4" }], ["a", "b"]);
  assert.equal(csv, "a,b\n1,2\n3,4");
});

test("escapa valores con comas, comillas y saltos de linea", () => {
  const csv = generarContenidoCsv([{ nota: 'Dice "hola", adios\nfin' }], ["nota"]);
  assert.equal(csv, 'nota\n"Dice ""hola"", adios\nfin"');
});

test("valores nulos o indefinidos se exportan como celda vacia", () => {
  const csv = generarContenidoCsv([{ a: null, b: undefined }], ["a", "b"]);
  assert.equal(csv, "a,b\n,");
});
