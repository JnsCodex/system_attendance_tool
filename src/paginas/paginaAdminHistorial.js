import { HistorialServicio } from "../servicios/historialLogsServicio.js";
import { esqueletoTabla } from "../componentes/cargaEsqueleto.js";
import { notificar } from "../componentes/notificaciones.js";
import { Iconos } from "../componentes/iconos.js";
import { exportarComoCsv } from "../utilidades/exportarCsv.js";

export async function paginaAdminHistorial(raiz) {
  raiz.innerHTML = `
    <div class="aparecer">
      <div class="mb-6 flex items-center justify-between">
        <div><h1 class="text-xl font-bold text-tinta-900">Historial</h1><p class="text-sm text-tinta-600">Acciones realizadas por las personas usuarias.</p></div>
        <button id="boton-exportar" class="boton-secundario">${Iconos.descargar} Exportar CSV</button>
      </div>
      <div class="panel mb-4 flex flex-wrap gap-3">
        <input id="filtro-usuario" class="campo-entrada max-w-[200px]" placeholder="Filtrar por usuario">
        <input id="filtro-desde" type="date" class="campo-entrada max-w-[180px]">
        <input id="filtro-hasta" type="date" class="campo-entrada max-w-[180px]">
        <button id="boton-filtrar" class="boton-secundario">Filtrar</button>
      </div>
      <div class="panel overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead><tr class="text-xs font-semibold uppercase text-tinta-400">
            <th class="pb-3">Fecha</th><th class="pb-3">Usuario</th><th class="pb-3">Módulo</th><th class="pb-3">Acción</th><th class="pb-3">Descripción</th>
          </tr></thead>
          <tbody id="cuerpo-tabla">${esqueletoTabla(6, 5)}</tbody>
        </table>
      </div>
    </div>`;

  let ultimosDatos = [];
  await cargar();

  raiz.querySelector("#boton-filtrar").addEventListener("click", cargar);
  raiz.querySelector("#boton-exportar").addEventListener("click", () => {
    exportarComoCsv("historial.csv", ultimosDatos, ["fecha", "hora", "usuario", "modulo", "accion", "descripcion"]);
  });

  async function cargar() {
    try {
      const filtros = {
        usuario: raiz.querySelector("#filtro-usuario").value.trim() || undefined,
        desde: raiz.querySelector("#filtro-desde").value || undefined,
        hasta: raiz.querySelector("#filtro-hasta").value || undefined,
      };
      ultimosDatos = await HistorialServicio.listar(filtros);
      raiz.querySelector("#cuerpo-tabla").innerHTML = ultimosDatos.length
        ? ultimosDatos.map((h) => `
            <tr class="fila-tabla">
              <td class="py-3">${h.fecha} ${h.hora}</td><td class="py-3">${h.usuario}</td>
              <td class="py-3">${h.modulo}</td><td class="py-3">${h.accion}</td>
              <td class="py-3 text-tinta-500">${h.descripcion || ""}</td>
            </tr>`).join("")
        : `<tr><td colspan="5" class="py-6 text-center text-tinta-400">Sin resultados para este filtro.</td></tr>`;
    } catch (error) { notificar(error.message, "error"); }
  }
}
