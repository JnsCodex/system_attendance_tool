/**
 * Diálogo de confirmación modal. Devuelve una Promise<boolean> -- se usa
 * con `await`, igual que confirm() nativo, pero con una interfaz que se
 * siente parte de la herramienta.
 *
 *   const confirmado = await confirmar("¿Eliminar este usuario?", { peligro: true });
 *   if (!confirmado) return;
 */
export function confirmar(mensaje, opciones = {}) {
  return new Promise((resolve) => {
    const fondo = document.createElement("div");
    fondo.className = "fixed inset-0 z-50 flex items-center justify-center bg-tinta-900/40 aparecer";

    const claseBoton = opciones.peligro ? "boton-peligro" : "boton-primario";
    fondo.innerHTML = `
      <div class="panel w-full max-w-sm">
        <p class="mb-5 text-sm text-tinta-800">${mensaje}</p>
        <div class="flex justify-end gap-2">
          <button data-accion="cancelar" class="boton-secundario">Cancelar</button>
          <button data-accion="confirmar" class="${claseBoton}">${opciones.textoConfirmar || "Confirmar"}</button>
        </div>
      </div>`;

    fondo.addEventListener("click", (e) => {
      if (e.target === fondo || e.target.dataset.accion === "cancelar") {
        fondo.remove();
        resolve(false);
      } else if (e.target.dataset.accion === "confirmar") {
        fondo.remove();
        resolve(true);
      }
    });

    document.body.appendChild(fondo);
  });
}
