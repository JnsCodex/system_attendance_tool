/**
 * ============================================================================
 * CONSTRUCTORJORNADAS.JS
 * ============================================================================
 * Traducción directa de core/constructor_jornadas.py. Reconstruye jornadas
 * laborales completas a partir de segmentos (marcaciones) sueltos, incluso
 * cuando cruzan la medianoche o están repartidos en varias filas del Excel.
 *
 * Las fechas "solo fecha" (fechaFila, fechaTrabajada) se manejan como texto
 * "YYYY-MM-DD" para evitar los problemas de zona horaria de `Date` en
 * JavaScript. Los instantes completos (entradaDt, salidaDt) sí son objetos
 * `Date`, construidos siempre con componentes locales (año, mes, día, hora,
 * minuto, segundo) -- nunca se interpretan como UTC.
 * ============================================================================
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports && typeof require === "function") {
    module.exports = fabrica(require("./modelos.js"));
  } else {
    raiz.ConstructorJornadas = fabrica(raiz.Modelos);
  }
})(typeof self !== "undefined" ? self : this, function (Modelos) {
  "use strict";

  const { TipoIncidencia, crearIncidencia } = Modelos;

  /** "YYYY-MM-DD" -> Date a medianoche en hora LOCAL (no UTC). */
  function fechaDesdeTexto(fechaTexto) {
    const [y, m, d] = fechaTexto.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  /** Date (fecha) -> "YYYY-MM-DD", componentes LOCALES. */
  function fechaATexto(fecha) {
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, "0");
    const d = String(fecha.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function combinarFechaHora(fechaTexto, hora) {
    // hora: { horas, minutos, segundos }
    const [y, m, d] = fechaTexto.split("-").map(Number);
    return new Date(y, m - 1, d, hora.horas, hora.minutos, hora.segundos || 0);
  }

  function sumarDias(fecha, dias) {
    const copia = new Date(fecha);
    copia.setDate(copia.getDate() + dias);
    return copia;
  }

  function minutosEntre(dtA, dtB) {
    return (dtB.getTime() - dtA.getTime()) / 60000;
  }

  /**
   * Convierte una fila cruda (fecha + hora entrada + hora salida) en un
   * Segmento con instantes resueltos. Si la salida es menor o igual a la
   * entrada, se asume que la salida ocurrió al día siguiente (cruce de
   * medianoche dentro de la misma fila).
   */
  function resolverSegmento(trabajadorId, fechaFilaTexto, entradaHora, salidaHora, filaOrigen) {
    if (!entradaHora || !salidaHora) {
      return {
        trabajadorId,
        fechaFilaTexto,
        entradaDt: entradaHora ? combinarFechaHora(fechaFilaTexto, entradaHora) : null,
        salidaDt: salidaHora ? combinarFechaHora(fechaFilaTexto, salidaHora) : null,
        filaOrigen,
      };
    }

    let entradaDt = combinarFechaHora(fechaFilaTexto, entradaHora);
    let salidaDt = combinarFechaHora(fechaFilaTexto, salidaHora);
    if (salidaDt.getTime() <= entradaDt.getTime()) {
      salidaDt = new Date(salidaDt.getTime() + 24 * 60 * 60000);
    }
    return { trabajadorId, fechaFilaTexto, entradaDt, salidaDt, filaOrigen };
  }

  function minutosDelDia(dt) {
    return dt.getHours() * 60 + dt.getMinutes() + dt.getSeconds() / 60;
  }

  function fechaTrabajadaDe(entradaDt, reglas) {
    if (minutosDelDia(entradaDt) < reglas.horaCorteMin) {
      return fechaATexto(sumarDias(entradaDt, -1));
    }
    return fechaATexto(entradaDt);
  }

  /**
   * Agrupa segmentos por trabajador, los ordena cronológicamente y fusiona
   * los que pertenecen a la misma jornada según el umbral
   * `tiempoMaximoEntreMarcacionesMin`. Devuelve { jornadas, incidenciasGlobales }.
   */
  function construirJornadas(segmentos, reglas) {
    const incidenciasGlobales = [];
    const porTrabajador = new Map();

    for (const seg of segmentos) {
      if (!seg.trabajadorId) {
        incidenciasGlobales.push(
          crearIncidencia(
            TipoIncidencia.TRABAJADOR_SIN_IDENTIFICACION,
            `Fila ${seg.filaOrigen}: registro sin identificador de trabajador.`,
            "Verificar el archivo de origen; la fila fue excluida del cálculo.",
            "",
            seg.fechaFilaTexto
          )
        );
        continue;
      }
      if (!porTrabajador.has(seg.trabajadorId)) porTrabajador.set(seg.trabajadorId, []);
      porTrabajador.get(seg.trabajadorId).push(seg);
    }

    const jornadas = [];

    for (const [trabajadorId, segs] of porTrabajador.entries()) {
      const segsValidos = [];
      for (const seg of segs) {
        if (seg.entradaDt && !seg.salidaDt) {
          incidenciasGlobales.push(
            crearIncidencia(
              TipoIncidencia.ENTRADA_SIN_SALIDA,
              `Trabajador ${trabajadorId}, fila ${seg.filaOrigen} (${seg.fechaFilaTexto}): marcación de entrada sin salida registrada.`,
              "Revisar el reloj biométrico o completar manualmente.",
              trabajadorId, seg.fechaFilaTexto
            )
          );
          continue;
        }
        if (!seg.entradaDt && seg.salidaDt) {
          incidenciasGlobales.push(
            crearIncidencia(
              TipoIncidencia.SALIDA_SIN_ENTRADA,
              `Trabajador ${trabajadorId}, fila ${seg.filaOrigen} (${seg.fechaFilaTexto}): marcación de salida sin entrada registrada.`,
              "Revisar el reloj biométrico o completar manualmente.",
              trabajadorId, seg.fechaFilaTexto
            )
          );
          continue;
        }
        if (!seg.entradaDt && !seg.salidaDt) {
          incidenciasGlobales.push(
            crearIncidencia(
              TipoIncidencia.DATOS_INCOMPLETOS,
              `Trabajador ${trabajadorId}, fila ${seg.filaOrigen} (${seg.fechaFilaTexto}): fila sin entrada ni salida.`,
              "Registro excluido del cálculo.",
              trabajadorId, seg.fechaFilaTexto
            )
          );
          continue;
        }
        segsValidos.push(seg);
      }

      segsValidos.sort((a, b) => a.entradaDt.getTime() - b.entradaDt.getTime());

      let jornadaActual = null;

      for (const seg of segsValidos) {
        if (!jornadaActual) {
          jornadaActual = {
            trabajadorId,
            fechaTrabajada: fechaTrabajadaDe(seg.entradaDt, reglas),
            entradaDt: seg.entradaDt,
            salidaDt: seg.salidaDt,
            tiempoRefrigerioMin: 0,
            segmentos: [seg],
            incidencias: [],
          };
          continue;
        }

        const gap = minutosEntre(jornadaActual.salidaDt, seg.entradaDt);

        if (gap < 0) {
          jornadaActual.incidencias.push(
            crearIncidencia(
              TipoIncidencia.MARCACION_DUPLICADA,
              `Segmento en fila ${seg.filaOrigen} se solapa con la jornada en curso.`,
              "Verificar duplicidad de marcaciones en el reloj biométrico.",
              trabajadorId, jornadaActual.fechaTrabajada
            )
          );
          if (seg.salidaDt.getTime() > jornadaActual.salidaDt.getTime()) {
            jornadaActual.salidaDt = seg.salidaDt;
          }
          jornadaActual.segmentos.push(seg);
          continue;
        }

        if (gap <= reglas.tiempoMaximoEntreMarcacionesMin) {
          // Fusionar (jornada partida / cruce de medianoche). El hueco se
          // registra como refrigerio informativo, NO se descuenta de las
          // horas totales por defecto (igual que en la versión Python: el
          // propio ejemplo de cruce de medianoche del enunciado exige que
          // el hueco cuente como parte del tiempo trabajado).
          jornadaActual.tiempoRefrigerioMin += gap;
          jornadaActual.salidaDt = seg.salidaDt;
          jornadaActual.segmentos.push(seg);
        } else {
          jornadas.push(jornadaActual);
          jornadaActual = {
            trabajadorId,
            fechaTrabajada: fechaTrabajadaDe(seg.entradaDt, reglas),
            entradaDt: seg.entradaDt,
            salidaDt: seg.salidaDt,
            tiempoRefrigerioMin: 0,
            segmentos: [seg],
            incidencias: [],
          };
        }
      }

      if (jornadaActual) jornadas.push(jornadaActual);
    }

    for (const j of jornadas) {
      j.horasTotalesMin = minutosEntre(j.entradaDt, j.salidaDt);
      if (j.horasTotalesMin > reglas.jornadaMaximaRazonableMin) {
        j.incidencias.push(
          crearIncidencia(
            TipoIncidencia.JORNADA_DEMASIADO_LARGA,
            `Jornada de ${(j.horasTotalesMin / 60).toFixed(2)}h excede el máximo razonable (${(reglas.jornadaMaximaRazonableMin / 60).toFixed(2)}h).`,
            "Verificar si falta una marcación de salida intermedia.",
            j.trabajadorId, j.fechaTrabajada
          )
        );
      } else if (j.horasTotalesMin < reglas.jornadaMinimaRazonableMin) {
        j.incidencias.push(
          crearIncidencia(
            TipoIncidencia.JORNADA_DEMASIADO_CORTA,
            `Jornada de ${j.horasTotalesMin.toFixed(1)}min es menor al mínimo razonable (${reglas.jornadaMinimaRazonableMin}min).`,
            "Verificar si la marcación es un error de reloj.",
            j.trabajadorId, j.fechaTrabajada
          )
        );
      }
    }

    jornadas.sort((a, b) => {
      if (a.trabajadorId !== b.trabajadorId) return a.trabajadorId < b.trabajadorId ? -1 : 1;
      return a.entradaDt.getTime() - b.entradaDt.getTime();
    });

    return { jornadas, incidenciasGlobales };
  }

  return {
    resolverSegmento, construirJornadas,
    fechaDesdeTexto, fechaATexto, combinarFechaHora, sumarDias, minutosEntre, minutosDelDia,
  };
});
