/**
 * ============================================================================
 * PROCESADOR.JS
 * ============================================================================
 * Traducción de procesador.py: conecta, en orden, todos los módulos ya
 * construidos para transformar un archivo Excel en un resultado completo.
 * Corre enteramente en el navegador -- el archivo del usuario nunca sale de
 * su equipo.
 * ============================================================================
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports && typeof require === "function") {
    module.exports = fabrica(
      require("../excel/importador.js"),
      require("../validaciones/validadorDatos.js"),
      require("../nucleo/constructorJornadas.js"),
      require("../nucleo/clasificadorHoras.js")
    );
  } else {
    raiz.Procesador = fabrica(raiz.Importador, raiz.ValidadorDatos, raiz.ConstructorJornadas, raiz.ClasificadorHoras);
  }
})(typeof self !== "undefined" ? self : this, function (Importador, ValidadorDatos, ConstructorJornadas, ClasificadorHoras) {
  "use strict";

  function ceder() {
    return new Promise((resolve) => setTimeout(resolve, 0));
  }

  /**
   * @param {Worksheet} worksheet hoja de ExcelJS ya cargada
   * @param {object} mapeo mapeo de columnas
   * @param {object} reglas reglas laborales
   * @param {number} filaEncabezado
   * @param {function} avisar (porcentaje, mensaje) => void, opcional
   */
  async function procesarHoja(worksheet, mapeo, reglas, filaEncabezado, avisar) {
    const notificar = avisar || function () {};
    const inicio = performance.now();

    notificar(10, "Leyendo el archivo Excel...");
    await ceder();
    const importado = Importador.leerMarcaciones(worksheet, mapeo, filaEncabezado);

    notificar(35, "Revisando marcaciones duplicadas...");
    await ceder();
    const incidenciasDuplicados = ValidadorDatos.detectarDuplicadosExactos(importado.segmentos);

    notificar(50, "Reconstruyendo jornadas laborales (incluye cruces de medianoche)...");
    await ceder();
    const { jornadas, incidenciasGlobales } = ConstructorJornadas.construirJornadas(importado.segmentos, reglas);

    notificar(75, "Clasificando horas diurnas, nocturnas y extras...");
    await ceder();
    jornadas.forEach((j) => {
      const { diurnasMin, nocturnasMin } = ClasificadorHoras.clasificarHoras(j.entradaDt, j.salidaDt, reglas);
      j.horasDiurnasMin = diurnasMin;
      j.horasNocturnasMin = nocturnasMin;

      const horasNetas = j.horasTotalesMin - j.tiempoRefrigerioMin;
      const { extra25Min, extra35Min } = ClasificadorHoras.calcularHorasExtra(horasNetas, reglas);
      j.horasExtra25Min = extra25Min;
      j.horasExtra35Min = extra35Min;
    });

    const todasIncidencias = importado.incidencias
      .concat(incidenciasDuplicados)
      .concat(incidenciasGlobales)
      .concat(jornadas.flatMap((j) => j.incidencias));

    const fin = performance.now();
    notificar(100, "Procesamiento completado.");

    return {
      jornadas,
      incidencias: todasIncidencias,
      infoTrabajadores: importado.infoTrabajadores,
      totalFilasLeidas: importado.totalFilasLeidas,
      tiempoEjecucionSegundos: (fin - inicio) / 1000,
    };
  }

  return { procesarHoja };
});
