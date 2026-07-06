/**
 * Notificaciones tipo "toast": aparecen, se leen, desaparecen solas.
 * Reemplaza a alert()/confirm() nativos del navegador, que se ven toscos.
 */
let contenedor = null;

function asegurarContenedor() {
  if (contenedor) return contenedor;
  contenedor = document.createElement("div");
  contenedor.className = "fixed bottom-5 right-5 z-50 flex flex-col gap-2";
  document.body.appendChild(contenedor);
  return contenedor;
}

const ESTILOS_POR_TIPO = {
  exito: "border-exito-600/20 bg-white text-tinta-900",
  error: "border-peligro-600/20 bg-white text-tinta-900",
  info: "border-tinta-200 bg-white text-tinta-900",
};

const PUNTO_POR_TIPO = { exito: "bg-exito-600", error: "bg-peligro-600", info: "bg-acento-600" };

export function notificar(mensaje, tipo = "info") {
  const cont = asegurarContenedor();
  const toast = document.createElement("div");
  toast.className = `aparecer flex items-center gap-3 rounded-lg border ${ESTILOS_POR_TIPO[tipo]} px-4 py-3 text-sm shadow-panel min-w-[260px] max-w-sm`;
  toast.innerHTML = `<span class="h-2 w-2 flex-shrink-0 rounded-full ${PUNTO_POR_TIPO[tipo]}"></span><span>${mensaje}</span>`;
  cont.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(4px)";
    toast.style.transition = "all 200ms ease";
    setTimeout(() => toast.remove(), 220);
  }, 3200);
}
