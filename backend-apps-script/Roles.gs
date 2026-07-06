/**
 * ============================================================================
 * ROLES.GS
 * ============================================================================
 * Implementa RBAC (Role-Based Access Control) SIN agregar una hoja nueva:
 * el documento de requisitos es explícito en que solo deben existir 4 hojas
 * (Usuarios, Parametros, Historial, Logs), y Parametros ya está pensada como
 * almacén clave-valor genérico -- así que cada rol se guarda ahí como una
 * fila más, con clave "rol:NombreDelRol" y el valor en formato JSON:
 *
 *   Clave: rol:Administrador
 *   Valor: {"usuarios":["ver","crear","editar","eliminar"],"roles":["ver","configurar"], ...}
 *
 * Esto respeta la restricción de hojas y, de regalo, hace que los roles
 * aparezcan automáticamente en la pantalla de "Parámetros" si alguna vez se
 * necesita revisarlos ahí también.
 * ============================================================================
 */

const PREFIJO_ROL = "rol:";

const RECURSOS_DEL_SISTEMA = [
  "usuarios", "roles", "parametros", "configuracionGeneral",
  "historial", "logs", "procesoCalculoHoras",
];

const Roles = {

  listar: function () {
    return leerFilasComoObjetos(NOMBRES_HOJAS.PARAMETROS)
      .filter((p) => String(p.Clave).indexOf(PREFIJO_ROL) === 0)
      .map((p) => ({ nombre: String(p.Clave).slice(PREFIJO_ROL.length), permisos: JSON.parse(p.Valor || "{}") }));
  },

  existe: function (nombreRol) {
    return leerFilasComoObjetos(NOMBRES_HOJAS.PARAMETROS)
      .some((p) => p.Clave === PREFIJO_ROL + nombreRol);
  },

  obtenerPermisos: function (nombreRol) {
    const fila = leerFilasComoObjetos(NOMBRES_HOJAS.PARAMETROS)
      .find((p) => p.Clave === PREFIJO_ROL + nombreRol);
    return fila ? JSON.parse(fila.Valor || "{}") : {};
  },

  guardar: function (datos, quienEjecuta) {
    if (!datos.nombreRol) throw new Error("El nombre del rol es obligatorio.");
    const clave = PREFIJO_ROL + datos.nombreRol;
    const valorJson = JSON.stringify(datos.permisos || {});
    const filas = leerFilasComoObjetos(NOMBRES_HOJAS.PARAMETROS);
    const existente = filas.find((p) => p.Clave === clave);

    if (existente) {
      actualizarFila(NOMBRES_HOJAS.PARAMETROS, existente._fila, {
        Valor: valorJson, FechaActualizacion: formatearFechaHoraActual().fecha, ActualizadoPor: quienEjecuta,
      });
    } else {
      agregarFila(NOMBRES_HOJAS.PARAMETROS, {
        Clave: clave, Valor: valorJson, Descripcion: "Permisos del rol " + datos.nombreRol,
        FechaActualizacion: formatearFechaHoraActual().fecha, ActualizadoPor: quienEjecuta,
      });
    }

    Historial.registrar(quienEjecuta, "Roles", "Guardar rol", datos.nombreRol);
    return { guardado: true };
  },

  eliminar: function (nombreRol, quienEjecuta) {
    if (nombreRol === "Administrador") throw new Error("El rol Administrador no se puede eliminar.");

    const enUso = leerFilasComoObjetos(NOMBRES_HOJAS.USUARIOS).some((u) => u.Rol === nombreRol);
    if (enUso) throw new Error("No se puede eliminar: hay usuarios con este rol asignado.");

    const fila = leerFilasComoObjetos(NOMBRES_HOJAS.PARAMETROS).find((p) => p.Clave === PREFIJO_ROL + nombreRol);
    if (!fila) throw new Error("El rol no existe.");

    eliminarFila(NOMBRES_HOJAS.PARAMETROS, fila._fila);
    Historial.registrar(quienEjecuta, "Roles", "Eliminar rol", nombreRol);
    return { eliminado: true };
  },

  /** Crea el rol Administrador con todos los permisos si todavía no existe
   * (se llama automáticamente al crear la primera cuenta). */
  asegurarRolAdministradorPorDefecto_: function () {
    if (this.existe("Administrador")) return;
    const permisosCompletos = {};
    RECURSOS_DEL_SISTEMA.forEach((recurso) => {
      permisosCompletos[recurso] = ["ver", "crear", "editar", "eliminar", "exportar", "importar", "configurar"];
    });
    this.guardar({ nombreRol: "Administrador", permisos: permisosCompletos }, "sistema");
  },
};
