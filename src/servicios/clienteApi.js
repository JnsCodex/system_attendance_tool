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

  let respuesta;
  try {
    respuesta = await fetch(URL_API_BACKEND, {
      method: "POST",
      // "text/plain" evita que el navegador dispare una petición CORS
      // "preflight" (OPTIONS), que Apps Script Web Apps no maneja bien.
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ accion, datos, token: obtenerToken() }),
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

  return cuerpo.datos;
}
