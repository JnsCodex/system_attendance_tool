/**
 * ============================================================================
 * EXPORTADOR.JS
 * ============================================================================
 * Traducción de excel/exportador.py. Genera el Excel final con las 4 hojas
 * (Asistencia, Incidencias, Resumen, Auditoría) enteramente en el navegador,
 * usando ExcelJS, y dispara la descarga -- el archivo nunca pasa por ningún
 * servidor.
 * ============================================================================
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports && typeof require === "function") {
    module.exports = fabrica();
  } else {
    raiz.Exportador = fabrica();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const COLOR_ENCABEZADO = "FF1F4E78";

  function formatearMinutos(totalMinutos) {
    const signo = totalMinutos < 0 ? "-" : "";
    const minutosAbs = Math.round(Math.abs(totalMinutos));
    const horas = Math.floor(minutosAbs / 60);
    const minutos = minutosAbs % 60;
    return `${signo}${String(horas).padStart(2, "0")}:${String(minutos).padStart(2, "0")}`;
  }

  function estilizarEncabezado(worksheet, columnas) {
    const fila = worksheet.getRow(1);
    columnas.forEach((titulo, i) => {
      const celda = fila.getCell(i + 1);
      celda.value = titulo;
      celda.font = { color: { argb: "FFFFFFFF" }, bold: true };
      celda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_ENCABEZADO } };
      celda.alignment = { horizontal: "center", vertical: "middle" };
    });
    worksheet.views = [{ state: "frozen", ySplit: 1 }];
  }

  function hojaAsistencia(workbook, jornadas, infoTrabajadores) {
    const ws = workbook.addWorksheet("ASISTENCIA PROCESADA");
    const columnas = [
      "Código", "Ficha", "DNI", "Nombre", "Departamento",
      "Fecha Trabajada", "Hora Ingreso", "Hora Salida",
      "Horas Totales", "Horas Diurnas", "Horas Nocturnas",
      "Horas Extras 25%", "Horas Extras 35%", "Tiempo Refrigerio",
      "Observaciones",
    ];
    estilizarEncabezado(ws, columnas);

    jornadas.forEach((j) => {
      const info = infoTrabajadores.get(j.trabajadorId) || {};
      const observaciones = j.incidencias.map((i) => i.descripcion).join("; ") || "Sin observaciones";
      ws.addRow([
        info.codigo || "", info.ficha || "", info.rut || "", info.nombre || "", info.departamento || "",
        formatearFechaDDMMYYYY(j.fechaTrabajada),
        formatearHoraHHMM(j.entradaDt),
        formatearHoraHHMM(j.salidaDt),
        formatearMinutos(j.horasTotalesMin),
        formatearMinutos(j.horasDiurnasMin),
        formatearMinutos(j.horasNocturnasMin),
        formatearMinutos(j.horasExtra25Min),
        formatearMinutos(j.horasExtra35Min),
        formatearMinutos(j.tiempoRefrigerioMin),
        observaciones,
      ]);
    });

    ws.columns.forEach((col, i) => {
      col.width = [12, 10, 14, 28, 20, 16, 12, 12, 12, 12, 14, 15, 15, 16, 40][i] || 14;
    });
  }

  function hojaIncidencias(workbook, incidencias, infoTrabajadores) {
    const ws = workbook.addWorksheet("INCIDENCIAS");
    const columnas = ["Trabajador", "Nombre", "Fecha", "Tipo de Incidencia", "Descripción", "Recomendación"];
    estilizarEncabezado(ws, columnas);

    incidencias.forEach((inc) => {
      const info = infoTrabajadores.get(inc.trabajadorId);
      ws.addRow([
        inc.trabajadorId, info ? info.nombre : "", inc.fecha ? formatearFechaDDMMYYYY(inc.fecha) : "",
        inc.tipo, inc.descripcion, inc.recomendacion,
      ]);
    });

    ws.columns.forEach((col, i) => { col.width = [14, 28, 14, 28, 55, 45][i] || 20; });
  }

  function hojaResumen(workbook, resultado) {
    const ws = workbook.addWorksheet("RESUMEN GENERAL");
    const suma = (campo) => resultado.jornadas.reduce((acc, j) => acc + (j[campo] || 0), 0);

    ws.getCell("A1").value = "Indicador";
    ws.getCell("B1").value = "Valor";
    [ws.getCell("A1"), ws.getCell("B1")].forEach((c) => {
      c.font = { color: { argb: "FFFFFFFF" }, bold: true };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_ENCABEZADO } };
    });

    const filas = [
      ["Total de trabajadores", resultado.infoTrabajadores.size],
      ["Jornadas procesadas", resultado.jornadas.length],
      ["Total horas diurnas", formatearMinutos(suma("horasDiurnasMin"))],
      ["Total horas nocturnas", formatearMinutos(suma("horasNocturnasMin"))],
      ["Total horas extras 25%", formatearMinutos(suma("horasExtra25Min"))],
      ["Total horas extras 35%", formatearMinutos(suma("horasExtra35Min"))],
      ["Total de incidencias detectadas", resultado.incidencias.length],
      ["Filas leídas del archivo original", resultado.totalFilasLeidas],
      ["Tiempo de procesamiento (segundos)", resultado.tiempoEjecucionSegundos.toFixed(2)],
    ];
    filas.forEach(([etiqueta, valor], i) => {
      const fila = ws.getRow(i + 2);
      fila.getCell(1).value = etiqueta;
      fila.getCell(1).font = { bold: true };
      fila.getCell(2).value = valor;
    });
    ws.columns = [{ width: 38 }, { width: 20 }];
  }

  function hojaAuditoria(workbook, resultado, usuario, fechaHoraIso, nombreArchivoOrigen) {
    const ws = workbook.addWorksheet("AUDITORÍA");
    ws.getCell("A1").value = "Campo";
    ws.getCell("B1").value = "Valor";
    [ws.getCell("A1"), ws.getCell("B1")].forEach((c) => {
      c.font = { color: { argb: "FFFFFFFF" }, bold: true };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_ENCABEZADO } };
    });

    const filas = [
      ["Usuario", usuario],
      ["Fecha y hora de ejecución", fechaHoraIso],
      ["Archivo procesado", nombreArchivoOrigen],
      ["Total de registros leídos", resultado.totalFilasLeidas],
      ["Registros válidos (jornadas construidas)", resultado.jornadas.length],
      ["Registros con incidencia", resultado.incidencias.length],
      ["Tiempo de ejecución (segundos)", resultado.tiempoEjecucionSegundos.toFixed(2)],
      ["Versión del sistema", "1.0.0-web"],
    ];
    filas.forEach(([etiqueta, valor], i) => {
      const fila = ws.getRow(i + 2);
      fila.getCell(1).value = etiqueta;
      fila.getCell(1).font = { bold: true };
      fila.getCell(2).value = valor;
    });
    ws.columns = [{ width: 38 }, { width: 40 }];
  }

  function formatearFechaDDMMYYYY(fechaTexto) {
    const [y, m, d] = fechaTexto.split("-");
    return `${d}/${m}/${y}`;
  }

  function formatearHoraHHMM(dt) {
    return `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
  }

  /** Genera el workbook completo. `ExcelJS` se recibe como parámetro (en vez
   * de usarse como global directamente) para que este módulo sea fácil de
   * probar más adelante si se agrega ExcelJS a las pruebas de Node. */
  async function generarWorkbook(ExcelJS, resultado, usuario, fechaHoraIso, nombreArchivoOrigen) {
    const workbook = new ExcelJS.Workbook();
    hojaAsistencia(workbook, resultado.jornadas, resultado.infoTrabajadores);
    hojaIncidencias(workbook, resultado.incidencias, resultado.infoTrabajadores);
    hojaResumen(workbook, resultado);
    hojaAuditoria(workbook, resultado, usuario, fechaHoraIso, nombreArchivoOrigen);
    return workbook;
  }

  /** Genera el archivo y dispara la descarga en el navegador. */
  async function descargarExcelResultado(ExcelJS, resultado, usuario, fechaHoraIso, nombreArchivoOrigen, nombreArchivoSalida) {
    const workbook = await generarWorkbook(ExcelJS, resultado, usuario, fechaHoraIso, nombreArchivoOrigen);
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombreArchivoSalida || "asistencia_procesada.xlsx";
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
  }

  return { generarWorkbook, descargarExcelResultado, formatearMinutos };
});
