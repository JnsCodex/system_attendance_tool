import { AutenticacionServicio } from "../servicios/autenticacionServicio.js";
import { navegarA } from "../utilidades/enrutador.js";
import { notificar } from "../componentes/notificaciones.js";
import { Iconos } from "../componentes/iconos.js";

export async function paginaIniciarSesion(raiz) {
  if (await AutenticacionServicio.hayUsuarios().catch(() => true) === false) {
    navegarA("/configuracion-inicial");
    return;
  }

  raiz.innerHTML = `
    <div class="flex min-h-screen items-center justify-center bg-tinta-50">
      <div class="panel w-full max-w-sm aparecer">
        <div class="mb-6 flex items-center gap-2 text-tinta-900">
          <span class="text-acento-600">${Iconos.reloj}</span>
          <span class="text-base font-bold">Asistencia RR.HH.</span>
        </div>
        <form id="formulario" class="space-y-4">
          <div>
            <label class="etiqueta-campo">Usuario</label>
            <input id="usuario" type="text" class="campo-entrada" required autofocus>
          </div>
          <div>
            <label class="etiqueta-campo">Contraseña</label>
            <input id="password" type="password" class="campo-entrada" required>
          </div>
          <button type="submit" class="boton-primario w-full justify-center">Iniciar sesión</button>
        </form>
      </div>
    </div>`;

  raiz.querySelector("#formulario").addEventListener("submit", async (e) => {
    e.preventDefault();
    const usuario = raiz.querySelector("#usuario").value.trim();
    const password = raiz.querySelector("#password").value;
    try {
      await AutenticacionServicio.iniciarSesion(usuario, password);
      navegarA("/inicio");
    } catch (error) {
      notificar(error.message, "error");
    }
  });
}
