/**
 * ============================================================================
 * LOGS.GS
 * ============================================================================
 * Registro de errores técnicos del backend. Codigo.gs llama a
 * `Logs.registrarError(...)` automáticamente cada vez que una acción lanza
 * una excepción -- nadie más necesita llamar esto a mano.
 * ============================================================================
 */

const Logs = {

  registrarError: function (usuario, accionQueFallo, error) {
    const { fecha, hora } = formatearFechaHoraActual();
    agregarFila(NOMBRES_HOJAS.LOGS, {
      Fecha: fecha, Hora: hora, Usuario: usuario || "anonimo",
      Error: error && error.message ? error.message : String(error),
      Archivo: "Codigo.gs", Descripcion: "Acción: " + accionQueFallo,
      StackTrace: error && error.stack ? error.stack : "",
    });
  },

  listar: function (filtros) {
    filtros = filtros || {};
    let filas = leerFilasComoObjetos(NOMBRES_HOJAS.LOGS);

    if (filtros.usuario) filas = filas.filter((f) => f.Usuario === filtros.usuario);
    if (filtros.desde) filas = filas.filter((f) => f.Fecha >= filtros.desde);
    if (filtros.hasta) filas = filas.filter((f) => f.Fecha <= filtros.hasta);

    return filas
      .sort((a, b) => (a._fila < b._fila ? 1 : -1))
      .slice(0, filtros.limite || 500)
      .map((f) => ({ fecha: f.Fecha, hora: f.Hora, usuario: f.Usuario, error: f.Error, archivo: f.Archivo, descripcion: f.Descripcion, stackTrace: f.StackTrace }));
  },
};
