/**
 * ============================================================================
 * IMPORTADOR.JS
 * ============================================================================
 * Traducción de excel/importador.py. Lee el archivo Excel (ya cargado en el
 * navegador como ArrayBuffer, nunca sale del equipo de la persona usuaria) y
 * lo convierte en Segmentos que el motor entiende.
 *
 * Requiere que la librería ExcelJS esté cargada antes que este script (ver
 * <script src=".../exceljs.min.js"> en el HTML) -- expone el global
 * `ExcelJS` que se usa aquí.
 * ============================================================================
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports && typeof require === "function") {
    module.exports = fabrica(require("../nucleo/constructorJornadas.js"), require("../nucleo/modelos.js"));
  } else {
    raiz.Importador = fabrica(raiz.ConstructorJornadas, raiz.Modelos);
  }
})(typeof self !== "undefined" ? self : this, function (ConstructorJornadas, Modelos) {
  "use strict";

  const { resolverSegmento } = ConstructorJornadas;
  const { TipoIncidencia, crearIncidencia } = Modelos;

  const PALABRAS_CLAVE_ENCABEZADO = new Set([
    "codigo", "código", "ficha", "rut", "dni", "nombre",
    "departamento", "fecha", "entrada", "salida",
  ]);

  /** Normaliza el valor de una celda a texto simple (para encabezados). */
  function celdaATexto(valor) {
    if (valor === null || valor === undefined) return "";
    if (typeof valor === "object" && valor.text) return String(valor.text).trim(); // rich text
    if (valor instanceof Date) return valor.toISOString();
    return String(valor).trim();
  }

  /** Lee todas las filas de una hoja como arreglos de valores "crudos"
   * (1 arreglo por fila, ya sin el índice 0 vacío que usa ExcelJS). */
  function filasCrudas(worksheet) {
    const filas = [];
    worksheet.eachRow({ includeEmpty: true }, (row) => {
      const valores = row.values.slice(1); // ExcelJS: índice 0 vacío
      filas.push(valores);
    });
    return filas;
  }

  function detectarFilaEncabezado(worksheet, maxFilasARevisar) {
    maxFilasARevisar = maxFilasARevisar || 30;
    let mejorFila = 1;
    let mejorPuntaje = 0;
    const filas = filasCrudas(worksheet).slice(0, maxFilasARevisar);

    filas.forEach((fila, indice) => {
      const numeroFila = indice + 1;
      const celdasNormalizadas = new Set(
        fila.filter((c) => c !== null && c !== undefined && String(c).trim() !== "")
          .map((c) => celdaATexto(c).toLowerCase())
      );
      let puntaje = 0;
      celdasNormalizadas.forEach((c) => { if (PALABRAS_CLAVE_ENCABEZADO.has(c)) puntaje += 1; });
      if (puntaje > mejorPuntaje) {
        mejorPuntaje = puntaje;
        mejorFila = numeroFila;
      }
    });

    return mejorPuntaje >= 3 ? mejorFila : 1;
  }

  function leerVistaPrevia(worksheet, filaEncabezado, maxFilas) {
    maxFilas = maxFilas || 12;
    const todasLasFilas = filasCrudas(worksheet);
    const encabezados = (todasLasFilas[filaEncabezado - 1] || []).map(celdaATexto);
    const datos = todasLasFilas.slice(filaEncabezado, filaEncabezado + maxFilas);
    return { encabezados, datos };
  }

  /** {campoInterno: 'Nombre de columna'} -> {campoInterno: índice 0-based}.
   * Si hay columnas duplicadas, se usa la PRIMERA aparición (mismo criterio
   * que la versión Python, para el caso real de "Salida" repetida). */
  function indiceColumnas(encabezados, mapeo) {
    const indicePorNombre = new Map();
    encabezados.forEach((nombre, i) => {
      if (nombre && !indicePorNombre.has(nombre)) indicePorNombre.set(nombre, i);
    });
    const resultado = {};
    for (const [campo, nombreColumna] of Object.entries(mapeo)) {
      if (nombreColumna && indicePorNombre.has(nombreColumna)) {
        resultado[campo] = indicePorNombre.get(nombreColumna);
      }
    }
    return resultado;
  }

  function aTexto(valor) {
    if (valor === null || valor === undefined) return "";
    if (typeof valor === "object" && valor.text) return String(valor.text).trim();
    return String(valor).trim();
  }

  /** ExcelJS entrega las fechas/horas de celda como objetos Date en UTC
   * (representan el valor "ingenuo" tal como está en la hoja, sin zona
   * horaria real) -- por eso aquí se leen con los getters *UTC*, no los
   * locales, para no desplazar la hora accidentalmente. */
  function aFecha(valor) {
    if (valor === null || valor === undefined || valor === "") return null;
    if (valor instanceof Date) {
      const y = valor.getUTCFullYear();
      const m = String(valor.getUTCMonth() + 1).padStart(2, "0");
      const d = String(valor.getUTCDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
    if (typeof valor === "string") {
      const texto = valor.trim();
      let m = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); // DD/MM/YYYY
      if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
      m = texto.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); // YYYY-MM-DD
      if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
    }
    return null;
  }

  function aHora(valor) {
    if (valor === null || valor === undefined || valor === "") return null;
    if (valor instanceof Date) {
      return { horas: valor.getUTCHours(), minutos: valor.getUTCMinutes(), segundos: valor.getUTCSeconds() };
    }
    if (typeof valor === "string") {
      const m = valor.trim().match(/^(\d{1,2}):(\d{2})(:(\d{2}))?$/);
      if (m) return { horas: Number(m[1]), minutos: Number(m[2]), segundos: Number(m[4] || 0) };
    }
    if (typeof valor === "number") {
      // ExcelJS a veces entrega horas puras como fracción de día (0-1)
      const totalSegundos = Math.round(valor * 24 * 60 * 60);
      return {
        horas: Math.floor(totalSegundos / 3600),
        minutos: Math.floor((totalSegundos % 3600) / 60),
        segundos: totalSegundos % 60,
      };
    }
    return null;
  }

  /** Lee todas las marcaciones de la hoja y las convierte en Segmentos.
   * `mapeo`: { codigo, ficha, rut, nombre, departamento, fecha, entrada, salida }. */
  function leerMarcaciones(worksheet, mapeo, filaEncabezado) {
    const todasLasFilas = filasCrudas(worksheet);
    const encabezados = (todasLasFilas[filaEncabezado - 1] || []).map(celdaATexto);
    const indices = indiceColumnas(encabezados, mapeo);

    const camposIdentificacion = ["codigo", "ficha", "rut"];
    if (!camposIdentificacion.some((c) => c in indices)) {
      throw new Error(
        "El mapeo de columnas debe incluir al menos uno de estos campos para identificar " +
        `al trabajador: código, ficha o RUT. (Encabezado detectado en la fila ${filaEncabezado}; ` +
        "corrígela si no es la correcta)."
      );
    }
    if (!("fecha" in indices) || !("entrada" in indices) || !("salida" in indices)) {
      throw new Error(
        "El mapeo de columnas debe incluir obligatoriamente: fecha, entrada y salida. " +
        `(Encabezado detectado en la fila ${filaEncabezado}; corrígela si no es la correcta).`
      );
    }

    const segmentos = [];
    const incidencias = [];
    const infoTrabajadores = new Map();
    let totalFilasLeidas = 0;

    const filasDeDatos = todasLasFilas.slice(filaEncabezado);

    filasDeDatos.forEach((fila, indiceRelativo) => {
      const numeroFila = filaEncabezado + 1 + indiceRelativo;
      totalFilasLeidas += 1;

      const obtener = (campo) => {
        const idx = indices[campo];
        return idx !== undefined ? fila[idx] : null;
      };

      const codigo = aTexto(obtener("codigo"));
      const ficha = aTexto(obtener("ficha"));
      const rut = aTexto(obtener("rut"));
      const nombre = aTexto(obtener("nombre"));
      const departamento = aTexto(obtener("departamento"));
      const trabajadorId = codigo || ficha || rut;

      if (!trabajadorId) {
        incidencias.push(
          crearIncidencia(
            TipoIncidencia.TRABAJADOR_SIN_IDENTIFICACION,
            `Fila ${numeroFila}: no se pudo identificar al trabajador (código, ficha y RUT vacíos).`,
            "Revisar esta fila manualmente en el archivo original."
          )
        );
        return;
      }

      if (!infoTrabajadores.has(trabajadorId)) {
        infoTrabajadores.set(trabajadorId, { codigo, ficha, rut, nombre, departamento });
      }

      const fechaFilaTexto = aFecha(obtener("fecha"));
      if (!fechaFilaTexto) {
        incidencias.push(
          crearIncidencia(
            TipoIncidencia.FECHA_INVALIDA,
            `Fila ${numeroFila} (trabajador ${trabajadorId}): la fecha está vacía o no se pudo interpretar.`,
            "Revisar el formato de fecha en el archivo original.",
            trabajadorId
          )
        );
        return;
      }

      const horaEntrada = aHora(obtener("entrada"));
      const horaSalida = aHora(obtener("salida"));

      segmentos.push(resolverSegmento(trabajadorId, fechaFilaTexto, horaEntrada, horaSalida, numeroFila));
    });

    return { segmentos, incidencias, infoTrabajadores, totalFilasLeidas };
  }

  return { detectarFilaEncabezado, leerVistaPrevia, leerMarcaciones, indiceColumnas };
});
