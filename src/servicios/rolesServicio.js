import { llamarApi } from "./clienteApi.js";

export const RECURSOS_DEL_SISTEMA = [
  { clave: "usuarios", etiqueta: "Usuarios" },
  { clave: "roles", etiqueta: "Roles y Permisos" },
  { clave: "parametros", etiqueta: "Parámetros" },
  { clave: "configuracionGeneral", etiqueta: "Configuración General" },
  { clave: "historial", etiqueta: "Historial" },
  { clave: "logs", etiqueta: "Logs" },
  { clave: "procesoCalculoHoras", etiqueta: "Cálculo de Horas" },
];

export const ACCIONES_DISPONIBLES = ["ver", "crear", "editar", "eliminar", "exportar", "importar", "configurar"];

export const RolesServicio = {
  listar: () => llamarApi("listarRoles", {}),
  guardar: (nombreRol, permisos) => llamarApi("guardarRol", { nombreRol, permisos }),
  eliminar: (nombreRol) => llamarApi("eliminarRol", { nombreRol }),
};
