/**
 * Modal genérico: recibe el HTML interior y un callback que se ejecuta ya
 * montado en el DOM (para enganchar listeners). Se usa en los formularios
 * de crear/editar usuario, rol, parámetro, etc.
 */
export function abrirModal(tituloHtml, contenidoHtml) {
  const fondo = document.createElement("div");
  fondo.className = "fixed inset-0 z-40 flex items-center justify-center bg-tinta-900/40 aparecer";
  fondo.innerHTML = `
    <div class="panel w-full max-w-lg">
      <div class="mb-4 flex items-center justify-between">
        <h3 class="text-sm font-bold text-tinta-900">${tituloHtml}</h3>
        <button data-cerrar-modal class="text-tinta-400 hover:text-tinta-700">✕</button>
      </div>
      <div>${contenidoHtml}</div>
    </div>`;

  fondo.addEventListener("click", (e) => {
    if (e.target === fondo || e.target.hasAttribute("data-cerrar-modal")) fondo.remove();
  });
  document.body.appendChild(fondo);
  return fondo;
}
