/**
 * ============================================================================
 * MODELOS.JS
 * ============================================================================
 * ¿Qué hace este archivo?
 *
 * Define las "fichas" de datos que usa todo el motor: qué es una Jornada,
 * un Segmento (marcación cruda), una Incidencia, y las Reglas Laborales por
 * defecto. Es la traducción directa a JavaScript de core/modelos.py de la
 * versión Python -- mismos nombres de campos (adaptados a camelCase, que es
 * la convención de JavaScript), misma lógica.
 *
 * Este archivo NO sabe nada de Excel ni de la página web: es lógica pura,
 * para que se pueda probar de forma aislada (ver pruebas/).
 *
 * Compatible tanto con <script> en el navegador (expone `window.Modelos`)
 * como con Node.js (usado en las pruebas automáticas).
 * ============================================================================
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports && typeof require === "function") {
    module.exports = fabrica();
  } else {
    raiz.Modelos = fabrica();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const TipoIncidencia = Object.freeze({
    ENTRADA_SIN_SALIDA: "ENTRADA_SIN_SALIDA",
    SALIDA_SIN_ENTRADA: "SALIDA_SIN_ENTRADA",
    MARCACION_DUPLICADA: "MARCACION_DUPLICADA",
    JORNADA_DEMASIADO_LARGA: "JORNADA_DEMASIADO_LARGA",
    JORNADA_DEMASIADO_CORTA: "JORNADA_DEMASIADO_CORTA",
    HORARIO_INCONSISTENTE: "HORARIO_INCONSISTENTE",
    FECHA_INVALIDA: "FECHA_INVALIDA",
    DATOS_INCOMPLETOS: "DATOS_INCOMPLETOS",
    TRABAJADOR_SIN_IDENTIFICACION: "TRABAJADOR_SIN_IDENTIFICACION",
    REGISTRO_CORRUPTO: "REGISTRO_CORRUPTO",
  });

  /** Convierte "HH:MM:SS" o "HH:MM" a minutos desde medianoche (0-1439.xx). */
  function horaAMinutos(horaTexto) {
    const partes = horaTexto.split(":").map(Number);
    const [h, m, s = 0] = partes;
    return h * 60 + m + s / 60;
  }

  /** Reglas laborales por defecto -- el equivalente a ReglasLaborales() en
   * Python. Todas las duraciones se expresan en MINUTOS (no hay tipo
   * "timedelta" en JavaScript, así que minutos es la unidad estándar de
   * todo el motor). */
  function reglasPorDefecto() {
    return {
      diurnoInicioMin: horaAMinutos("06:01:00"),
      diurnoFinMin: horaAMinutos("21:59:59"),
      nocturnoInicioMin: horaAMinutos("22:00:00"),
      nocturnoFinMin: horaAMinutos("06:00:00"),
      horaCorteMin: horaAMinutos("06:00:00"),
      tiempoMaximoEntreMarcacionesMin: 120,
      jornadaOrdinariaMin: 8 * 60,
      inicioHorasExtrasMin: 8 * 60,
      porcentajeExtra25: 0.25,
      porcentajeExtra35: 0.35,
      jornadaMaximaRazonableMin: 16 * 60,
      jornadaMinimaRazonableMin: 15,
    };
  }

  function crearIncidencia(tipo, descripcion, recomendacion, trabajadorId, fecha) {
    return {
      tipo,
      descripcion,
      recomendacion: recomendacion || "",
      trabajadorId: trabajadorId || "",
      fecha: fecha || null, // string "YYYY-MM-DD" o null
    };
  }

  return { TipoIncidencia, horaAMinutos, reglasPorDefecto, crearIncidencia };
});
