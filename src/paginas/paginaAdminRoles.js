import { RolesServicio, RECURSOS_DEL_SISTEMA, ACCIONES_DISPONIBLES } from "../servicios/rolesServicio.js";
import { abrirModal } from "../componentes/modal.js";
import { confirmar } from "../componentes/confirmacion.js";
import { notificar } from "../componentes/notificaciones.js";
import { esqueletoTabla } from "../componentes/cargaEsqueleto.js";
import { Iconos } from "../componentes/iconos.js";

export async function paginaAdminRoles(raiz) {
  raiz.innerHTML = `
    <div class="aparecer">
      <div class="mb-6 flex items-center justify-between">
        <div><h1 class="text-xl font-bold text-tinta-900">Roles y Permisos</h1>
          <p class="text-sm text-tinta-600">Cada usuario pertenece a un único rol; el rol define qué puede hacer.</p></div>
        <button id="boton-nuevo" class="boton-primario">${Iconos.masCirculo} Nuevo rol</button>
      </div>
      <div class="panel overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead><tr class="text-xs font-semibold uppercase text-tinta-400">
            <th class="pb-3">Rol</th><th class="pb-3">Módulos con acceso</th><th class="pb-3 text-right">Acciones</th>
          </tr></thead>
          <tbody id="cuerpo-tabla">${esqueletoTabla(3, 3)}</tbody>
        </table>
      </div>
    </div>`;

  await recargar();
  raiz.querySelector("#boton-nuevo").addEventListener("click", () => abrirFormulario(null));

  async function recargar() {
    const roles = await RolesServicio.listar();
    raiz.querySelector("#cuerpo-tabla").innerHTML = roles.map((r) => `
      <tr class="fila-tabla">
        <td class="py-3 font-medium">${r.nombre}</td>
        <td class="py-3 text-tinta-500">${Object.keys(r.permisos).length} módulo(s)</td>
        <td class="py-3 text-right space-x-3">
          <button data-editar="${r.nombre}" class="text-acento-600 hover:underline">Editar</button>
          ${r.nombre !== "Administrador" ? `<button data-eliminar="${r.nombre}" class="text-peligro-600 hover:underline">Eliminar</button>` : ""}
        </td>
      </tr>`).join("");

    raiz.querySelectorAll("[data-editar]").forEach((b) => b.addEventListener("click", () => abrirFormulario(roles.find((r) => r.nombre === b.dataset.editar))));
    raiz.querySelectorAll("[data-eliminar]").forEach((b) => b.addEventListener("click", () => eliminar(b.dataset.eliminar)));
  }

  function abrirFormulario(rolExistente) {
    const permisosActuales = rolExistente?.permisos || {};
    const filasHtml = RECURSOS_DEL_SISTEMA.map((recurso) => `
      <tr class="border-b border-tinta-50">
        <td class="py-2 pr-3 font-medium">${recurso.etiqueta}</td>
        ${ACCIONES_DISPONIBLES.map((accion) => `
          <td class="py-2 text-center">
            <input type="checkbox" data-recurso="${recurso.clave}" data-accion="${accion}"
                   ${(permisosActuales[recurso.clave] || []).includes(accion) ? "checked" : ""}>
          </td>`).join("")}
      </tr>`).join("");

    const modal = abrirModal(rolExistente ? "Editar rol" : "Nuevo rol", `
      <form id="form-rol" class="space-y-3">
        <div><label class="etiqueta-campo">Nombre del rol</label>
          <input name="nombreRol" class="campo-entrada" value="${rolExistente?.nombre || ""}" ${rolExistente ? "readonly" : "required"}></div>
        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead><tr class="text-tinta-400"><th class="text-left">Módulo</th>${ACCIONES_DISPONIBLES.map((a) => `<th class="capitalize">${a}</th>`).join("")}</tr></thead>
            <tbody>${filasHtml}</tbody>
          </table>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-cerrar-modal class="boton-secundario">Cancelar</button>
          <button type="submit" class="boton-primario">Guardar</button>
        </div>
      </form>`);

    modal.querySelector("#form-rol").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nombreRol = modal.querySelector("[name=nombreRol]").value.trim();
      const permisos = {};
      modal.querySelectorAll("input[type=checkbox]:checked").forEach((c) => {
        (permisos[c.dataset.recurso] ||= []).push(c.dataset.accion);
      });
      try {
        await RolesServicio.guardar(nombreRol, permisos);
        modal.remove();
        notificar("Rol guardado.", "exito");
        recargar();
      } catch (error) { notificar(error.message, "error"); }
    });
  }

  async function eliminar(nombreRol) {
    const confirmado = await confirmar(`¿Eliminar el rol "${nombreRol}"?`, { peligro: true, textoConfirmar: "Eliminar" });
    if (!confirmado) return;
    try {
      await RolesServicio.eliminar(nombreRol);
      notificar("Rol eliminado.", "exito");
      recargar();
    } catch (error) { notificar(error.message, "error"); }
  }
}
