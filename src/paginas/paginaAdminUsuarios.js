import { UsuariosServicio } from "../servicios/usuariosServicio.js";
import { RolesServicio } from "../servicios/rolesServicio.js";
import { abrirModal } from "../componentes/modal.js";
import { confirmar } from "../componentes/confirmacion.js";
import { notificar } from "../componentes/notificaciones.js";
import { esqueletoTabla } from "../componentes/cargaEsqueleto.js";
import { Iconos } from "../componentes/iconos.js";

export async function paginaAdminUsuarios(raiz) {
  raiz.innerHTML = `
    <div class="aparecer">
      <div class="mb-6 flex items-center justify-between">
        <div>
          <h1 class="text-xl font-bold text-tinta-900">Usuarios</h1>
          <p class="text-sm text-tinta-600">Crear, editar y administrar el acceso a la herramienta.</p>
        </div>
        <button id="boton-nuevo" class="boton-primario">${Iconos.masCirculo} Nuevo usuario</button>
      </div>
      <div class="panel overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead><tr class="text-xs font-semibold uppercase text-tinta-400">
            <th class="pb-3">Usuario</th><th class="pb-3">Nombre</th><th class="pb-3">Rol</th>
            <th class="pb-3">Estado</th><th class="pb-3 text-right">Acciones</th>
          </tr></thead>
          <tbody id="cuerpo-tabla">${esqueletoTabla(4, 5)}</tbody>
        </table>
      </div>
    </div>`;

  const roles = await RolesServicio.listar().catch(() => []);
  await recargarTabla();

  raiz.querySelector("#boton-nuevo").addEventListener("click", () => abrirFormulario(null));

  async function recargarTabla() {
    try {
      const usuarios = await UsuariosServicio.listar();
      raiz.querySelector("#cuerpo-tabla").innerHTML = usuarios.map((u) => `
        <tr class="fila-tabla">
          <td class="py-3 font-medium">${u.usuario}</td>
          <td class="py-3">${u.nombre}</td>
          <td class="py-3">${u.rol}</td>
          <td class="py-3"><span class="insignia ${u.estado === "Activo" ? "insignia-exito" : "insignia-peligro"}">${u.estado}</span></td>
          <td class="py-3 text-right space-x-3">
            <button data-editar="${u.usuario}" class="text-acento-600 hover:underline">Editar</button>
            <button data-restablecer="${u.usuario}" class="text-tinta-500 hover:underline">Restablecer clave</button>
            <button data-estado="${u.usuario}" data-activo="${u.estado === "Activo"}" class="text-peligro-600 hover:underline">
              ${u.estado === "Activo" ? "Desactivar" : "Activar"}
            </button>
          </td>
        </tr>`).join("");

      raiz.querySelectorAll("[data-editar]").forEach((b) => b.addEventListener("click", () => abrirFormulario(usuarios.find((u) => u.usuario === b.dataset.editar))));
      raiz.querySelectorAll("[data-restablecer]").forEach((b) => b.addEventListener("click", () => restablecerClave(b.dataset.restablecer)));
      raiz.querySelectorAll("[data-estado]").forEach((b) => b.addEventListener("click", () => cambiarEstado(b.dataset.estado, b.dataset.activo === "true")));
    } catch (error) {
      notificar(error.message, "error");
    }
  }

  function abrirFormulario(usuarioExistente) {
    const opcionesRol = roles.map((r) => `<option value="${r.nombre}" ${usuarioExistente?.rol === r.nombre ? "selected" : ""}>${r.nombre}</option>`).join("");
    const modal = abrirModal(usuarioExistente ? "Editar usuario" : "Nuevo usuario", `
      <form id="form-usuario" class="space-y-3">
        <div><label class="etiqueta-campo">Usuario</label>
          <input name="usuario" class="campo-entrada" value="${usuarioExistente?.usuario || ""}" ${usuarioExistente ? "readonly" : "required"}></div>
        <div><label class="etiqueta-campo">Nombre</label><input name="nombre" class="campo-entrada" value="${usuarioExistente?.nombre || ""}" required></div>
        <div><label class="etiqueta-campo">Correo</label><input name="correo" type="email" class="campo-entrada" value="${usuarioExistente?.correo || ""}"></div>
        <div><label class="etiqueta-campo">Rol</label><select name="rol" class="campo-entrada" required>${opcionesRol}</select></div>
        ${!usuarioExistente ? `<div><label class="etiqueta-campo">Contraseña</label><input name="password" type="password" class="campo-entrada" minlength="8" required></div>` : ""}
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-cerrar-modal class="boton-secundario">Cancelar</button>
          <button type="submit" class="boton-primario">Guardar</button>
        </div>
      </form>`);

    modal.querySelector("#form-usuario").addEventListener("submit", async (e) => {
      e.preventDefault();
      const datos = Object.fromEntries(new FormData(e.target));
      try {
        if (usuarioExistente) await UsuariosServicio.editar(datos);
        else await UsuariosServicio.crear(datos);
        modal.remove();
        notificar("Usuario guardado correctamente.", "exito");
        recargarTabla();
      } catch (error) { notificar(error.message, "error"); }
    });
  }

  async function restablecerClave(usuario) {
    const modal = abrirModal("Restablecer contraseña", `
      <form id="form-clave" class="space-y-3">
        <p class="text-sm text-tinta-600">Nueva contraseña para <strong>${usuario}</strong>:</p>
        <input name="passwordNueva" type="password" class="campo-entrada" minlength="8" required>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-cerrar-modal class="boton-secundario">Cancelar</button>
          <button type="submit" class="boton-primario">Restablecer</button>
        </div>
      </form>`);
    modal.querySelector("#form-clave").addEventListener("submit", async (e) => {
      e.preventDefault();
      const { passwordNueva } = Object.fromEntries(new FormData(e.target));
      try {
        await UsuariosServicio.restablecerPassword(usuario, passwordNueva);
        modal.remove();
        notificar("Contraseña restablecida.", "exito");
      } catch (error) { notificar(error.message, "error"); }
    });
  }

  async function cambiarEstado(usuario, activoActual) {
    const confirmado = await confirmar(`¿${activoActual ? "Desactivar" : "Activar"} a "${usuario}"?`, { peligro: activoActual });
    if (!confirmado) return;
    try {
      await UsuariosServicio.cambiarEstado(usuario, !activoActual);
      notificar("Estado actualizado.", "exito");
      recargarTabla();
    } catch (error) { notificar(error.message, "error"); }
  }
}
