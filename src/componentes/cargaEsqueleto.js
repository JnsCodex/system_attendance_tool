/** Genera el HTML de un "esqueleto" de carga, para mostrar mientras llega
 * la respuesta del backend en vez de un espacio en blanco. */
export function esqueletoTabla(filas = 5, columnas = 4) {
  const fila = `<tr>${Array.from({ length: columnas }, () =>
    `<td class="py-3"><div class="h-3 w-full max-w-[140px] animate-pulse rounded bg-tinta-100"></div></td>`
  ).join("")}</tr>`;
  return `<tbody>${fila.repeat(filas)}</tbody>`;
}

export function esqueletoTarjetas(cantidad = 4) {
  return Array.from({ length: cantidad }, () => `
    <div class="panel">
      <div class="mb-3 h-3 w-24 animate-pulse rounded bg-tinta-100"></div>
      <div class="h-7 w-16 animate-pulse rounded bg-tinta-100"></div>
    </div>`).join("");
}
