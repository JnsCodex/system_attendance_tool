/**
 * Sidebar colapsable. Recuerda su estado (expandida/colapsada) en
 * localStorage -- es preferencia de interfaz, no un dato de negocio, por
 * eso sí es apropiado guardarla en el navegador aunque el resto de datos
 * viva en Google Sheets.
 */
import { CLAVE_SIDEBAR_COLAPSADO } from "../configuracion/entorno.js";
import { Iconos } from "./iconos.js";
import { navegarA, permisosActuales, puedeAcceder } from "../utilidades/enrutador.js";
import { AutenticacionServicio } from "../servicios/autenticacionServicio.js";

const ITEMS_NAV = [
  { ruta: "/inicio", etiqueta: "Inicio", icono: "inicio" },
  { ruta: "/proceso-calculo-horas", etiqueta: "Cálculo de Horas", icono: "reloj" },
  { separador: "Administración" },
  { ruta: "/admin/usuarios", etiqueta: "Usuarios", icono: "usuarios", recurso: "usuarios" },
  { ruta: "/admin/roles", etiqueta: "Roles y Permisos", icono: "escudo", recurso: "roles" },
  { ruta: "/admin/parametros", etiqueta: "Parámetros", icono: "reglas", recurso: "parametros" },
  { ruta: "/admin/configuracion", etiqueta: "Configuración General", icono: "ajustes", recurso: "configuracionGeneral" },
  { ruta: "/admin/historial", etiqueta: "Historial", icono: "historial", recurso: "historial" },
  { ruta: "/admin/logs", etiqueta: "Logs", icono: "alerta", recurso: "logs" },
];

export async function renderizarBarraLateral(contenedor) {
  const colapsada = localStorage.getItem(CLAVE_SIDEBAR_COLAPSADO) === "1";
  const sesion = AutenticacionServicio.sesionActual();
  const permisos = sesion ? await permisosActuales() : {};
  const rutaActual = window.location.hash.replace(/^#/, "") || "/inicio";

  const itemsVisibles = ITEMS_NAV.filter((item) => {
    if (item.separador) return true;
    if (!item.recurso) return true;
    return puedeAcceder(permisos, item.recurso, "ver");
  });

  const enlacesHtml = itemsVisibles.map((item) => {
    if (item.separador) {
      return `<div class="nav-separador mt-4 mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-tinta-400 ${colapsada ? "hidden" : ""}">${item.separador}</div>`;
    }
    const activa = rutaActual === item.ruta;
    return `
      <a href="#${item.ruta}" title="${item.etiqueta}"
         class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transicion-suave
                ${activa ? "bg-acento-600 text-white" : "text-tinta-200 hover:bg-tinta-800"}">
        <span class="flex-shrink-0">${Iconos[item.icono]}</span>
        <span class="${colapsada ? "hidden" : "truncate"}">${item.etiqueta}</span>
      </a>`;
  }).join("");

  contenedor.innerHTML = `
    <aside class="flex h-screen flex-col bg-tinta-900 transicion-suave ${colapsada ? "w-[72px]" : "w-64"}">
      <div class="flex items-center gap-2 px-4 py-5 text-white">
        <span class="flex-shrink-0">${Iconos.reloj}</span>
        <span class="${colapsada ? "hidden" : "text-sm font-bold tracking-tight"}">Asistencia RR.HH.</span>
      </div>

      <nav class="flex-1 space-y-1 overflow-y-auto px-2">${enlacesHtml}</nav>

      <div class="border-t border-tinta-800 p-2">
        <button id="boton-cerrar-sesion" class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-tinta-200 hover:bg-tinta-800 transicion-suave">
          <span class="flex-shrink-0">${Iconos.salir}</span>
          <span class="${colapsada ? "hidden" : ""}">Cerrar sesión</span>
        </button>
        <button id="boton-colapsar" class="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-tinta-400 hover:bg-tinta-800 transicion-suave">
          <span class="flex-shrink-0">${colapsada ? Iconos.flechaDerecha : Iconos.flechaIzquierda}</span>
          <span class="${colapsada ? "hidden" : ""}">Colapsar</span>
        </button>
      </div>
    </aside>`;

  contenedor.querySelector("#boton-colapsar").addEventListener("click", () => {
    localStorage.setItem(CLAVE_SIDEBAR_COLAPSADO, colapsada ? "0" : "1");
    renderizarBarraLateral(contenedor);
  });

  contenedor.querySelector("#boton-cerrar-sesion").addEventListener("click", async () => {
    await AutenticacionServicio.cerrarSesion();
    navegarA("/iniciar-sesion");
  });
}
