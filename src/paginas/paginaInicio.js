import { AutenticacionServicio } from "../servicios/autenticacionServicio.js";
import { esqueletoTarjetas } from "../componentes/cargaEsqueleto.js";

export async function paginaInicio(raiz) {
  const sesion = AutenticacionServicio.sesionActual();

  raiz.innerHTML = `
    <div class="aparecer">
      <h1 class="text-xl font-bold text-tinta-900">Hola, ${sesion?.nombre || sesion?.usuario}</h1>
      <p class="mb-6 text-sm text-tinta-600">Resumen general de la herramienta.</p>
      <div id="zona-tarjetas" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        ${esqueletoTarjetas(4)}
      </div>
    </div>`;

  raiz.querySelector("#zona-tarjetas").innerHTML = `
    ${tarjeta("Usuario activo", sesion?.usuario || "—", "sesión actual")}
    ${tarjeta("Nombre", sesion?.nombre || "—", "perfil autenticado")}
    ${tarjeta("Rol", sesion?.rol || "—", "permisos vigentes")}
    ${tarjeta("Estado del sistema", "Operativo", "módulos livianos activos")}
  `;
}

function tarjeta(titulo, valor, subtitulo) {
  return `
    <div class="panel">
      <p class="text-xs font-semibold uppercase tracking-wide text-tinta-500">${titulo}</p>
      <p class="mt-2 text-2xl font-bold text-tinta-900">${valor}</p>
      <p class="mt-1 text-xs text-tinta-400">${subtitulo}</p>
    </div>`;
}

