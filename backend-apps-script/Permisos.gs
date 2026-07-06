/**
 * ============================================================================
 * PERMISOS.GS
 * ============================================================================
 * Un único punto de verificación de permisos. Codigo.gs llama a
 * `Permisos.exigir(sesion, recurso, accion)` antes de ejecutar cualquier
 * operación protegida; si el rol de la sesión no tiene ese permiso, lanza un
 * error y la operación nunca llega a ejecutarse.
 * ============================================================================
 */

const Permisos = {
  exigir: function (sesion, recurso, accion) {
    if (sesion.rol === "Administrador") return; // el rol Administrador siempre puede todo

    const permisos = Roles.obtenerPermisos(sesion.rol);
    const permisosDelRecurso = permisos[recurso] || [];
    if (permisosDelRecurso.indexOf(accion) === -1) {
      throw new Error(`No tienes permiso para "${accion}" en "${recurso}".`);
    }
  },
};
