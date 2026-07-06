import { renderizarBarraLateral } from "./barraLateral.js";

export function montarCascaron(raiz) {
  raiz.innerHTML = `
    <div class="flex">
      <div id="zona-sidebar"></div>
      <main id="zona-contenido" class="min-h-screen flex-1 overflow-y-auto bg-tinta-50 p-8"></main>
    </div>`;

  const zonaSidebar = raiz.querySelector("#zona-sidebar");
  const actualizarSidebar = () => renderizarBarraLateral(zonaSidebar);
  actualizarSidebar();
  window.addEventListener("hashchange", actualizarSidebar);

  return raiz.querySelector("#zona-contenido");
}
