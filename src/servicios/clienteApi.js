/**
 * ============================================================================
 * CLIENTE-API.JS
 * ============================================================================
 * Único punto de comunicación con el backend (Apps Script). Ningún otro
 * archivo del frontend debe usar `fetch` directamente contra el backend --
 * así, si el día de mañana cambia el formato de las peticiones o el manejo
 * de sesión, solo se toca este archivo.
 * ============================================================================
 */
import { URL_API_BACKEND, CLAVE_TOKEN_SESION, CLAVE_SESION_DATOS } from "../configuracion/entorno.js";

const CACHE_TTL_MS = 15_000;
const cacheApi = new Map();

const ACCIONES_CACHEABLES = new Set([
  "hayUsuarios",
  "misPermisos",
  "listarUsuarios",
  "listarRoles",
  "listarParametros",
  "listarHistorial",
  "listarLogs",
]);

const ACCIONES_MUTANTES = new Set([
  "crearPrimerAdministrador",
  "cerrarSesion",
  "crearUsuario",
  "editarUsuario",
  "cambiarEstadoUsuario",
  "restablecerPassword",
  "guardarRol",
  "eliminarRol",
  "guardarParametro",
  "eliminarParametro",
  "registrarHistorial",
]);

function claveCache(accion, datos, token) {
  return `${accion}|${token || ""}|${JSON.stringify(datos || {})}`;
}

function leerCache(accion, datos, token) {
  if (!ACCIONES_CACHEABLES.has(accion)) return null;
  const clave = claveCache(accion, datos, token);
  const entrada = cacheApi.get(clave);
  if (!entrada) return null;
  if (Date.now() - entrada.ts > CACHE_TTL_MS) {
    cacheApi.delete(clave);
    return null;
  }
  return entrada.valor;
}

function guardarCache(accion, datos, token, valor) {
  if (!ACCIONES_CACHEABLES.has(accion)) return;
  const clave = claveCache(accion, datos, token);
  cacheApi.set(clave, { ts: Date.now(), valor });
}

function invalidarCacheSiCorresponde(accion) {
  if (!ACCIONES_MUTANTES.has(accion)) return;
  cacheApi.clear();
}

function obtenerToken() {
  return sessionStorage.getItem(CLAVE_TOKEN_SESION);
}

export function guardarSesion(sesion) {
  sessionStorage.setItem(CLAVE_TOKEN_SESION, sesion.token);
  sessionStorage.setItem(CLAVE_SESION_DATOS, JSON.stringify(sesion));
}

export function obtenerSesionActual() {
  const datos = sessionStorage.getItem(CLAVE_SESION_DATOS);
  return datos ? JSON.parse(datos) : null;
}

export function limpiarSesion() {
  sessionStorage.removeItem(CLAVE_TOKEN_SESION);
  sessionStorage.removeItem(CLAVE_SESION_DATOS);
  cacheApi.clear();
}

/**
 * Llama a una acción del backend. Lanza un Error con mensaje legible si el
 * backend responde ok:false o si falla la red -- así cada pantalla solo
 * necesita un try/catch, sin repetir lógica de parseo de respuesta.
 */
export async function llamarApi(accion, datos) {
  if (!URL_API_BACKEND || URL_API_BACKEND.indexOf("PEGA_AQUI") === 0) {
    throw new Error(
      "Todavía no configuraste la URL del backend. Edita src/configuracion/entorno.js"
    );
  }

  const token = obtenerToken();
  const cacheado = leerCache(accion, datos, token);
  if (cacheado !== null) return cacheado;

  let respuesta;
  try {
    respuesta = await fetch(URL_API_BACKEND, {
      method: "POST",
      // "text/plain" evita que el navegador dispare una petición CORS
      // "preflight" (OPTIONS), que Apps Script Web Apps no maneja bien.
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ accion, datos, token }),
    });
  } catch (errorDeRed) {
    throw new Error("No se pudo conectar con el servidor. Revisa tu conexión a internet.");
  }

  let cuerpo;
  try {
    cuerpo = await respuesta.json();
  } catch (e) {
    throw new Error("El servidor devolvió una respuesta inesperada.");
  }

  if (!cuerpo.ok) {
    if (cuerpo.error && cuerpo.error.indexOf("Sesión inválida") === 0) {
      limpiarSesion();
      window.location.hash = "#/iniciar-sesion";
    }
    throw new Error(cuerpo.error || "Error desconocido.");
  }

  guardarCache(accion, datos, token, cuerpo.datos);
  invalidarCacheSiCorresponde(accion);

  return cuerpo.datos;
}
