/**
 * ============================================================================
 * ENRUTADOR.JS
 * ============================================================================
 * Router mínimo basado en el hash de la URL (#/pagina). Se eligió hash-
 * routing en vez de History API a propósito: el proyecto se despliega como
 * archivos estáticos puros (Vercel/GitHub Pages/Cloudflare Pages) sin
 * ninguna configuración de servidor para redirigir rutas -- con hash-
 * routing, recargar la página en cualquier "ruta" siempre funciona, porque
 * para el servidor real solo existe un único index.html.
 * ============================================================================
 */
import { AutenticacionServicio } from "../servicios/autenticacionServicio.js";
import { llamarApi } from "../servicios/clienteApi.js";

const rutas = new Map(); // "/pagina" -> { render, requierePermiso }
let permisosDelUsuario = null;

export function registrarRuta(ruta, render, requierePermiso) {
  rutas.set(ruta, { render, requierePermiso });
}

export async function permisosActuales() {
  if (permisosDelUsuario) return permisosDelUsuario;
  permisosDelUsuario = await llamarApi("misPermisos", {});
  return permisosDelUsuario;
}

export function limpiarPermisosCacheados() {
  permisosDelUsuario = null;
}

export function puedeAcceder(permisos, recurso, accion) {
  const sesion = AutenticacionServicio.sesionActual();
  if (sesion && sesion.rol === "Administrador") return true;
  return !!(permisos[recurso] || []).includes(accion);
}

async function renderizarRutaActual(contenedor) {
  const hash = window.location.hash.replace(/^#/, "") || "/inicio";
  const RUTAS_PUBLICAS = ["/iniciar-sesion", "/configuracion-inicial"];

  const sesion = AutenticacionServicio.sesionActual();
  if (!RUTAS_PUBLICAS.includes(hash) && !sesion) {
    window.location.hash = "#/iniciar-sesion";
    return;
  }

  const definicion = rutas.get(hash) || rutas.get("/no-encontrado");
  if (!definicion) return;

  if (definicion.requierePermiso && sesion) {
    const permisos = await permisosActuales();
    if (!puedeAcceder(permisos, definicion.requierePermiso.recurso, definicion.requierePermiso.accion)) {
      contenedor.innerHTML = `<div class="panel aparecer"><p class="text-tinta-600">No tienes permiso para ver esta sección.</p></div>`;
      return;
    }
  }

  contenedor.innerHTML = "";
  await definicion.render(contenedor);
}

export function iniciarEnrutador(contenedor) {
  window.addEventListener("hashchange", () => renderizarRutaActual(contenedor));
  renderizarRutaActual(contenedor);
}

export function navegarA(ruta) {
  window.location.hash = "#" + ruta;
}
