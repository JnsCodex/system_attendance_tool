import { llamarApi } from "./clienteApi.js";

export const UsuariosServicio = {
  listar: () => llamarApi("listarUsuarios", {}),
  crear: (datos) => llamarApi("crearUsuario", datos),
  editar: (datos) => llamarApi("editarUsuario", datos),
  cambiarEstado: (usuario, activo) => llamarApi("cambiarEstadoUsuario", { usuario, activo }),
  restablecerPassword: (usuario, passwordNueva) => llamarApi("restablecerPassword", { usuario, passwordNueva }),
};
