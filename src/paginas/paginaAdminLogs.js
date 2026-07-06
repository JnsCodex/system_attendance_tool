import { LogsServicio } from "../servicios/historialLogsServicio.js";
import { esqueletoTabla } from "../componentes/cargaEsqueleto.js";
import { notificar } from "../componentes/notificaciones.js";
import { Iconos } from "../componentes/iconos.js";
import { exportarComoCsv } from "../utilidades/exportarCsv.js";

export async function paginaAdminLogs(raiz) {
  raiz.innerHTML = `
    <div class="aparecer">
      <div class="mb-6 flex items-center justify-between">
        <div><h1 class="text-xl font-bold text-tinta-900">Logs</h1><p class="text-sm text-tinta-600">Errores tecnicos registrados por el backend.</p></div>
        <button id="boton-exportar" class="boton-secundario">${Iconos.descargar} Exportar CSV</button>
      </div>
      <div class="panel overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead><tr class="text-xs font-semibold uppercase text-tinta-400">
            <th class="pb-3">Fecha</th><th class="pb-3">Usuario</th><th class="pb-3">Error</th><th class="pb-3">Descripcion</th>
          </tr></thead>
          <tbody id="cuerpo-tabla">${esqueletoTabla(4, 4)}</tbody>
        </table>
      </div>
    </div>`;

  let ultimosDatos = [];
  try {
    ultimosDatos = await LogsServicio.listar({});
    raiz.querySelector("#cuerpo-tabla").innerHTML = ultimosDatos.length
      ? ultimosDatos.map((l) => `
          <tr class="fila-tabla">
            <td class="py-3">${l.fecha} ${l.hora}</td><td class="py-3">${l.usuario}</td>
            <td class="py-3"><span class="insignia insignia-peligro">${l.error}</span></td>
            <td class="py-3 text-tinta-500">${l.descripcion}</td>
          </tr>`).join("")
      : `<tr><td colspan="4" class="py-6 text-center text-tinta-400">Sin errores registrados.</td></tr>`;
  } catch (error) { notificar(error.message, "error"); }

  raiz.querySelector("#boton-exportar").addEventListener("click", () => {
    exportarComoCsv("logs.csv", ultimosDatos, ["fecha", "hora", "usuario", "error", "archivo", "descripcion"]);
  });
}
