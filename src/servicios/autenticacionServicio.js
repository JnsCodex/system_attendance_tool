import { llamarApi, guardarSesion, limpiarSesion, obtenerSesionActual } from "./clienteApi.js";

export const AutenticacionServicio = {
  async hayUsuarios() {
    const r = await llamarApi("hayUsuarios", {});
    return r.hay;
  },

  async crearPrimerAdministrador(usuario, password, nombre) {
    const sesion = await llamarApi("crearPrimerAdministrador", { usuario, password, nombre });
    guardarSesion(sesion);
    return sesion;
  },

  async iniciarSesion(usuario, password) {
    const sesion = await llamarApi("login", { usuario, password });
    guardarSesion(sesion);
    return sesion;
  },

  async cerrarSesion() {
    try { await llamarApi("cerrarSesion", {}); } catch (e) { /* no bloquear el cierre local por un error de red */ }
    limpiarSesion();
  },

  sesionActual() {
    return obtenerSesionActual();
  },
};
