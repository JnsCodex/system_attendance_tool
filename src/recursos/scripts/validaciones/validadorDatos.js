/**
 * ============================================================================
 * VALIDADORDATOS.JS
 * ============================================================================
 * Traducción de validaciones/validador_datos.py: detecta filas exactamente
 * duplicadas en los datos crudos (antes de construir jornadas).
 * ============================================================================
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports && typeof require === "function") {
    module.exports = fabrica(require("../nucleo/modelos.js"));
  } else {
    raiz.ValidadorDatos = fabrica(raiz.Modelos);
  }
})(typeof self !== "undefined" ? self : this, function (Modelos) {
  "use strict";

  const { TipoIncidencia, crearIncidencia } = Modelos;

  function claveSegmento(seg) {
    const e = seg.entradaDt ? seg.entradaDt.getTime() : "null";
    const s = seg.salidaDt ? seg.salidaDt.getTime() : "null";
    return `${seg.trabajadorId}|${seg.fechaFilaTexto}|${e}|${s}`;
  }

  function detectarDuplicadosExactos(segmentos) {
    const conteo = new Map();
    for (const seg of segmentos) {
      const clave = claveSegmento(seg);
      const entrada = conteo.get(clave);
      if (entrada) {
        entrada.veces += 1;
      } else {
        conteo.set(clave, { veces: 1, seg });
      }
    }

    const incidencias = [];
    for (const { veces, seg } of conteo.values()) {
      if (veces > 1) {
        incidencias.push(
          crearIncidencia(
            TipoIncidencia.MARCACION_DUPLICADA,
            `Trabajador ${seg.trabajadorId}: la marcación del ${seg.fechaFilaTexto} aparece repetida ${veces} veces en el archivo original.`,
            "Verificar si el reloj biométrico exportó la misma marcación más de una vez; de ser así, corregir en el origen.",
            seg.trabajadorId, seg.fechaFilaTexto
          )
        );
      }
    }
    return incidencias;
  }

  return { detectarDuplicadosExactos };
});
