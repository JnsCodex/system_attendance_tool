/**
 * ============================================================================
 * UTILIDADES.GS
 * ============================================================================
 * Funciones genéricas de acceso a Google Sheets, usadas por todos los demás
 * servicios (Usuarios, Roles, Parametros, Historial, Logs). Es el ÚNICO
 * lugar del backend que sabe leer/escribir hojas directamente -- así, si el
 * día de mañana cambia la forma de guardar los datos, solo se toca aquí.
 *
 * CONFIGURACIÓN NECESARIA (una sola vez):
 * Este script NO está "atado" a una hoja de cálculo específica (es un
 * proyecto de Apps Script independiente), así que necesita saber el ID de
 * tu Google Sheet. Se guarda como Propiedad del Script:
 *   Apps Script → ⚙️ Configuración del proyecto → Propiedades del script
 *   → Agregar propiedad → clave: ID_HOJA_CALCULO, valor: (el ID de tu Sheet,
 *   es la parte de la URL entre /d/ y /edit)
 * ============================================================================
 */

const NOMBRES_HOJAS = {
  USUARIOS: "Usuarios",
  PARAMETROS: "Parametros",
  HISTORIAL: "Historial",
  LOGS: "Logs",
};

const ENCABEZADOS_POR_HOJA = {
  Usuarios: ["Usuario", "HashPassword", "Sal", "Nombre", "Correo", "Estado", "Rol", "FechaCreacion"],
  Parametros: ["Clave", "Valor", "Descripcion", "FechaActualizacion", "ActualizadoPor"],
  Historial: ["Usuario", "Fecha", "Hora", "Modulo", "Accion", "Descripcion"],
  Logs: ["Fecha", "Hora", "Usuario", "Error", "Archivo", "Descripcion", "StackTrace"],
};

function obtenerLibro() {
  const idHoja = PropertiesService.getScriptProperties().getProperty("ID_HOJA_CALCULO");
  if (!idHoja) {
    throw new Error(
      "Falta configurar la propiedad de script ID_HOJA_CALCULO con el ID de tu Google Sheet."
    );
  }
  return SpreadsheetApp.openById(idHoja);
}

/** Devuelve la hoja pedida, creándola con sus encabezados si todavía no existe. */
function obtenerHoja(nombreHoja) {
  const libro = obtenerLibro();
  let hoja = libro.getSheetByName(nombreHoja);
  if (!hoja) {
    hoja = libro.insertSheet(nombreHoja);
    hoja.appendRow(ENCABEZADOS_POR_HOJA[nombreHoja]);
    hoja.setFrozenRows(1);
  }
  return hoja;
}

/** Convierte todas las filas de una hoja en un arreglo de objetos, usando la
 * primera fila como nombres de propiedad. Mucho más fácil de trabajar que
 * arreglos posicionales, y no se rompe si se reordenan columnas. */
function leerFilasComoObjetos(nombreHoja) {
  const hoja = obtenerHoja(nombreHoja);
  const valores = hoja.getDataRange().getValues();
  if (valores.length <= 1) return [];

  const encabezados = valores[0];
  const filas = [];
  for (let i = 1; i < valores.length; i++) {
    const objeto = { _fila: i + 1 }; // fila real en la hoja (1-based), útil para editar/eliminar
    encabezados.forEach((encabezado, col) => { objeto[encabezado] = valores[i][col]; });
    filas.push(objeto);
  }
  return filas;
}

function agregarFila(nombreHoja, objeto) {
  const hoja = obtenerHoja(nombreHoja);
  const encabezados = ENCABEZADOS_POR_HOJA[nombreHoja];
  const fila = encabezados.map((campo) => (objeto[campo] !== undefined ? objeto[campo] : ""));
  hoja.appendRow(fila);
}

/** Actualiza una fila ya existente (identificada por el número de fila real
 * que devuelve leerFilasComoObjetos en `_fila`), solo en las columnas que
 * vienen en `cambios`. */
function actualizarFila(nombreHoja, numeroFila, cambios) {
  const hoja = obtenerHoja(nombreHoja);
  const encabezados = ENCABEZADOS_POR_HOJA[nombreHoja];
  encabezados.forEach((campo, i) => {
    if (cambios[campo] !== undefined) {
      hoja.getRange(numeroFila, i + 1).setValue(cambios[campo]);
    }
  });
}

function eliminarFila(nombreHoja, numeroFila) {
  obtenerHoja(nombreHoja).deleteRow(numeroFila);
}

function formatearFechaHoraActual() {
  const ahora = new Date();
  return {
    fecha: Utilities.formatDate(ahora, Session.getScriptTimeZone(), "yyyy-MM-dd"),
    hora: Utilities.formatDate(ahora, Session.getScriptTimeZone(), "HH:mm:ss"),
  };
}
