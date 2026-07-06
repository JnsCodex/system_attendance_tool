/**
 * ============================================================================
 * HISTORIAL.GS
 * ============================================================================
 * Deja constancia de acciones realizadas por las personas usuarias. A
 * diferencia de Logs.gs (errores del sistema), esto es un registro de
 * auditoría de "quién hizo qué" con fines de trazabilidad, no de
 * depuración técnica.
 * ============================================================================
 */

const Historial = {

  registrar: function (usuario, modulo, accion, descripcion) {
    const { fecha, hora } = formatearFechaHoraActual();
    agregarFila(NOMBRES_HOJAS.HISTORIAL, {
      Usuario: usuario, Fecha: fecha, Hora: hora,
      Modulo: modulo, Accion: accion, Descripcion: descripcion || "",
    });
    return { registrado: true };
  },

  listar: function (filtros) {
    filtros = filtros || {};
    let filas = leerFilasComoObjetos(NOMBRES_HOJAS.HISTORIAL);

    if (filtros.usuario) filas = filas.filter((f) => f.Usuario === filtros.usuario);
    if (filtros.modulo) filas = filas.filter((f) => f.Modulo === filtros.modulo);
    if (filtros.desde) filas = filas.filter((f) => f.Fecha >= filtros.desde);
    if (filtros.hasta) filas = filas.filter((f) => f.Fecha <= filtros.hasta);

    return filas
      .sort((a, b) => (a._fila < b._fila ? 1 : -1)) // más reciente primero
      .slice(0, filtros.limite || 500)
      .map((f) => ({ usuario: f.Usuario, fecha: f.Fecha, hora: f.Hora, modulo: f.Modulo, accion: f.Accion, descripcion: f.Descripcion }));
  },
};
