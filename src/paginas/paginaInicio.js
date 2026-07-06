import { HistorialServicio } from "../servicios/historialLogsServicio.js";
import { AutenticacionServicio } from "../servicios/autenticacionServicio.js";
import { esqueletoTarjetas } from "../componentes/cargaEsqueleto.js";
import { notificar } from "../componentes/notificaciones.js";

export async function paginaInicio(raiz) {
  const sesion = AutenticacionServicio.sesionActual();

  raiz.innerHTML = `
    <div class="aparecer">
      <h1 class="text-xl font-bold text-tinta-900">Hola, ${sesion?.nombre || sesion?.usuario}</h1>
      <p class="mb-6 text-sm text-tinta-600">Resumen general de la herramienta.</p>
      <div id="zona-tarjetas" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        ${esqueletoTarjetas(4)}
      </div>

      <div class="panel mt-6">
        <h2 class="mb-4 text-sm font-bold text-tinta-900">Actividad reciente</h2>
        <div id="zona-actividad" class="text-sm text-tinta-500">Cargando...</div>
      </div>
    </div>`;

  try {
    const historial = await HistorialServicio.listar({ limite: 8 });
    const procesosCalculo = historial.filter((h) => h.modulo === "Cálculo de Horas");

    raiz.querySelector("#zona-tarjetas").innerHTML = `
      ${tarjeta("Últimos procesos ejecutados", procesosCalculo.length, "en el historial reciente")}
      ${tarjeta("Acciones registradas hoy", historial.filter((h) => h.fecha === hoyISO()).length, "en toda la herramienta")}
      ${tarjeta("Última actualización", historial[0] ? `${historial[0].fecha} ${historial[0].hora}` : "—", historial[0]?.accion || "")}
      ${tarjeta("Estado del sistema", "Operativo", "Conectado al backend")}
    `;

    raiz.querySelector("#zona-actividad").innerHTML = historial.length
      ? `<table class="w-full text-left text-sm">
          <thead><tr class="text-xs font-semibold uppercase text-tinta-400">
            <th class="pb-2">Fecha</th><th class="pb-2">Usuario</th><th class="pb-2">Módulo</th><th class="pb-2">Acción</th>
          </tr></thead>
          <tbody>${historial.map((h) => `
            <tr class="fila-tabla">
              <td class="py-2">${h.fecha} ${h.hora}</td>
              <td class="py-2">${h.usuario}</td>
              <td class="py-2">${h.modulo}</td>
              <td class="py-2">${h.accion}</td>
            </tr>`).join("")}</tbody>
        </table>`
      : `<p class="text-tinta-500">Todavía no hay actividad registrada.</p>`;
  } catch (error) {
    notificar(error.message, "error");
  }
}

function tarjeta(titulo, valor, subtitulo) {
  return `
    <div class="panel">
      <p class="text-xs font-semibold uppercase tracking-wide text-tinta-500">${titulo}</p>
      <p class="mt-2 text-2xl font-bold text-tinta-900">${valor}</p>
      <p class="mt-1 text-xs text-tinta-400">${subtitulo}</p>
    </div>`;
}

function hoyISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
