/** Exporta un arreglo de objetos a un archivo .csv descargable. */
export function generarContenidoCsv(filas, columnas) {
  const escapar = (valor) => {
    const texto = String(valor === undefined || valor === null ? "" : valor);
    return /[",\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };
  const encabezado = columnas.join(",");
  const cuerpo = filas.map((fila) => columnas.map((c) => escapar(fila[c])).join(",")).join("\n");
  return encabezado + "\n" + cuerpo;
}

export function exportarComoCsv(nombreArchivo, filas, columnas) {
  const contenido = generarContenidoCsv(filas, columnas);
  const blob = new Blob(["\uFEFF" + contenido], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}
