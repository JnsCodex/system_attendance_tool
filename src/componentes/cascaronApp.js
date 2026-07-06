import { renderizarBarraLateral } from "./barraLateral.js";

let contenedorSidebarActual = null;
let listenerSidebarRegistrado = false;

async function actualizarSidebarActual() {
  if (!contenedorSidebarActual) return;
  await renderizarBarraLateral(contenedorSidebarActual);
}

export function montarCascaron(raiz) {
  raiz.innerHTML = `
    <div class="flex">
      <div id="zona-sidebar"></div>
      <main id="zona-contenido" class="min-h-screen flex-1 overflow-y-auto bg-tinta-50 p-8"></main>
    </div>`;

  contenedorSidebarActual = raiz.querySelector("#zona-sidebar");
  actualizarSidebarActual();

  if (!listenerSidebarRegistrado) {
    window.addEventListener("hashchange", actualizarSidebarActual);
    listenerSidebarRegistrado = true;
  }

  return raiz.querySelector("#zona-contenido");
}
