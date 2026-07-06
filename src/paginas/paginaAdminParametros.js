import { ParametrosServicio } from "../servicios/parametrosServicio.js";
import { abrirModal } from "../componentes/modal.js";
import { confirmar } from "../componentes/confirmacion.js";
import { notificar } from "../componentes/notificaciones.js";
import { esqueletoTabla } from "../componentes/cargaEsqueleto.js";
import { Iconos } from "../componentes/iconos.js";

export async function paginaAdminParametros(raiz) {
  raiz.innerHTML = `
    <div class="aparecer">
      <div class="mb-6 flex items-center justify-between">
        <div><h1 class="text-xl font-bold text-tinta-900">Parámetros</h1>
          <p class="text-sm text-tinta-600">Reglas de negocio, clave-valor. Los cambios se guardan directo en Google Sheets.</p></div>
        <button id="boton-nuevo" class="boton-primario">${Iconos.masCirculo} Nuevo parámetro</button>
      </div>
      <div class="panel overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead><tr class="text-xs font-semibold uppercase text-tinta-400">
            <th class="pb-3">Clave</th><th class="pb-3">Valor</th><th class="pb-3">Descripción</th><th class="pb-3 text-right">Acciones</th>
          </tr></thead>
          <tbody id="cuerpo-tabla">${esqueletoTabla(5, 4)}</tbody>
        </table>
      </div>
    </div>`;

  await recargar();
  raiz.querySelector("#boton-nuevo").addEventListener("click", () => abrirFormulario(null));

  async function recargar() {
    const parametros = await ParametrosServicio.listar();
    raiz.querySelector("#cuerpo-tabla").innerHTML = parametros.map((p) => `
      <tr class="fila-tabla">
        <td class="py-3 font-mono text-xs">${p.clave}</td>
        <td class="py-3 font-mono text-xs">${p.valor}</td>
        <td class="py-3 text-tinta-500">${p.descripcion || ""}</td>
        <td class="py-3 text-right space-x-3">
          <button data-editar="${p.clave}" class="text-acento-600 hover:underline">Editar</button>
          <button data-eliminar="${p.clave}" class="text-peligro-600 hover:underline">Eliminar</button>
        </td>
      </tr>`).join("");

    raiz.querySelectorAll("[data-editar]").forEach((b) => b.addEventListener("click", () => abrirFormulario(parametros.find((p) => p.clave === b.dataset.editar))));
    raiz.querySelectorAll("[data-eliminar]").forEach((b) => b.addEventListener("click", () => eliminar(b.dataset.eliminar)));
  }

  function abrirFormulario(existente) {
    const modal = abrirModal(existente ? "Editar parámetro" : "Nuevo parámetro", `
      <form id="form-parametro" class="space-y-3">
        <div><label class="etiqueta-campo">Clave</label><input name="clave" class="campo-entrada" value="${existente?.clave || ""}" ${existente ? "readonly" : "required"}></div>
        <div><label class="etiqueta-campo">Valor</label><input name="valor" class="campo-entrada" value="${existente?.valor || ""}" required></div>
        <div><label class="etiqueta-campo">Descripción</label><input name="descripcion" class="campo-entrada" value="${existente?.descripcion || ""}"></div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-cerrar-modal class="boton-secundario">Cancelar</button>
          <button type="submit" class="boton-primario">Guardar</button>
        </div>
      </form>`);

    modal.querySelector("#form-parametro").addEventListener("submit", async (e) => {
      e.preventDefault();
      const { clave, valor, descripcion } = Object.fromEntries(new FormData(e.target));
      try {
        await ParametrosServicio.guardar(clave, valor, descripcion);
        modal.remove();
        notificar("Parámetro guardado.", "exito");
        recargar();
      } catch (error) { notificar(error.message, "error"); }
    });
  }

  async function eliminar(clave) {
    const confirmado = await confirmar(`¿Eliminar el parámetro "${clave}"?`, { peligro: true, textoConfirmar: "Eliminar" });
    if (!confirmado) return;
    try {
      await ParametrosServicio.eliminar(clave);
      notificar("Parámetro eliminado.", "exito");
      recargar();
    } catch (error) { notificar(error.message, "error"); }
  }
}
