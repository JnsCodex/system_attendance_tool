/**
 * ============================================================================
 * CLASIFICADORHORAS.JS
 * ============================================================================
 * Traducción directa de core/clasificador_horas.py. Reparte las horas de una
 * jornada entre diurnas y nocturnas por solapamiento de intervalos (no
 * minuto a minuto), y calcula las horas extra según la jornada ordinaria.
 * ============================================================================
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports && typeof require === "function") {
    module.exports = fabrica();
  } else {
    raiz.ClasificadorHoras = fabrica();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function interseccionMinutos(inicioA, finA, inicioB, finB) {
    const inicio = Math.max(inicioA.getTime(), inicioB.getTime());
    const fin = Math.min(finA.getTime(), finB.getTime());
    return fin > inicio ? (fin - inicio) / 60000 : 0;
  }

  function combinar(fechaBase, minutosDesdeMedianoche) {
    // fechaBase: Date (cualquier hora, solo se usan año/mes/día)
    const dt = new Date(fechaBase.getFullYear(), fechaBase.getMonth(), fechaBase.getDate());
    dt.setMinutes(dt.getMinutes() + minutosDesdeMedianoche);
    return dt;
  }

  /** Devuelve { diurnasMin, nocturnasMin } para el intervalo [entradaDt, salidaDt). */
  function clasificarHoras(entradaDt, salidaDt, reglas) {
    if (salidaDt.getTime() <= entradaDt.getTime()) return { diurnasMin: 0, nocturnasMin: 0 };

    let diurnasMin = 0;
    let nocturnasMin = 0;

    let dia = new Date(entradaDt.getFullYear(), entradaDt.getMonth(), entradaDt.getDate() - 1);
    const diaFinal = new Date(salidaDt.getFullYear(), salidaDt.getMonth(), salidaDt.getDate());

    while (dia.getTime() <= diaFinal.getTime()) {
      const ventanaDiurnaInicio = combinar(dia, reglas.diurnoInicioMin);
      const ventanaDiurnaFin = combinar(dia, reglas.nocturnoInicioMin);
      diurnasMin += interseccionMinutos(entradaDt, salidaDt, ventanaDiurnaInicio, ventanaDiurnaFin);

      const ventanaNocturnaInicio = combinar(dia, reglas.nocturnoInicioMin);
      const diaSiguiente = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + 1);
      const ventanaNocturnaFin = combinar(diaSiguiente, reglas.nocturnoFinMin);
      nocturnasMin += interseccionMinutos(entradaDt, salidaDt, ventanaNocturnaInicio, ventanaNocturnaFin);

      dia = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + 1);
    }

    return { diurnasMin, nocturnasMin };
  }

  /** Reparto simple de horas extra: el exceso sobre la jornada ordinaria se
   * considera al 25% hasta el tramo configurado, y al 35% en adelante. */
  function calcularHorasExtra(horasTotalesMin, reglas) {
    const exceso = horasTotalesMin - reglas.jornadaOrdinariaMin;
    if (exceso <= 0) return { extra25Min: 0, extra35Min: 0 };

    const tramo25 = Math.min(exceso, reglas.inicioHorasExtrasMin);
    const tramo35 = exceso > reglas.inicioHorasExtrasMin ? exceso - tramo25 : 0;
    return { extra25Min: tramo25, extra35Min: tramo35 };
  }

  return { clasificarHoras, calcularHorasExtra };
});
