/**
 * ============================================================================
 * PARAMETROS.GS
 * ============================================================================
 * CRUD genérico de la hoja Parametros (clave-valor). La usan tres cosas
 * distintas del sistema, cada una con su propio prefijo de clave para no
 * mezclarse entre sí:
 *
 *   reglas:*          -> reglas laborales del cálculo de horas
 *   config:*          -> configuración general de la herramienta
 *   perfilColumnas:*  -> perfiles de mapeo de columnas de Excel guardados
 *   rol:*             -> permisos de cada rol (ver Roles.gs)
 *
 * El valor siempre se guarda como texto; si es una estructura (objeto/
 * arreglo), el frontend debe mandarlo como JSON.stringify y volver a
 * parsearlo al leerlo -- este archivo no le exige ninguna forma en
 * particular al valor.
 * ============================================================================
 */

const Parametros = {

  listar: function (prefijo) {
    const filas = leerFilasComoObjetos(NOMBRES_HOJAS.PARAMETROS);
    return filas
      .filter((p) => {
        if (prefijo) return String(p.Clave).indexOf(prefijo) === 0;
        return String(p.Clave).indexOf(PREFIJO_ROL) !== 0; // ocultar roles de la vista genérica
      })
      .map((p) => ({ clave: p.Clave, valor: p.Valor, descripcion: p.Descripcion, actualizadoPor: p.ActualizadoPor }));
  },

  guardar: function (clave, valor, descripcion, quienEjecuta) {
    if (!clave) throw new Error("La clave del parámetro es obligatoria.");
    const filas = leerFilasComoObjetos(NOMBRES_HOJAS.PARAMETROS);
    const existente = filas.find((p) => p.Clave === clave);

    if (existente) {
      actualizarFila(NOMBRES_HOJAS.PARAMETROS, existente._fila, {
        Valor: valor, FechaActualizacion: formatearFechaHoraActual().fecha, ActualizadoPor: quienEjecuta,
      });
    } else {
      agregarFila(NOMBRES_HOJAS.PARAMETROS, {
        Clave: clave, Valor: valor, Descripcion: descripcion || "",
        FechaActualizacion: formatearFechaHoraActual().fecha, ActualizadoPor: quienEjecuta,
      });
    }

    Historial.registrar(quienEjecuta, "Parametros", "Guardar parámetro", clave);
    return { guardado: true };
  },

  eliminar: function (clave, quienEjecuta) {
    const fila = leerFilasComoObjetos(NOMBRES_HOJAS.PARAMETROS).find((p) => p.Clave === clave);
    if (!fila) throw new Error("El parámetro no existe.");
    eliminarFila(NOMBRES_HOJAS.PARAMETROS, fila._fila);
    Historial.registrar(quienEjecuta, "Parametros", "Eliminar parámetro", clave);
    return { eliminado: true };
  },
};
