import { AutenticacionServicio } from "../servicios/autenticacionServicio.js";
import { navegarA } from "../utilidades/enrutador.js";
import { notificar } from "../componentes/notificaciones.js";
import { Iconos } from "../componentes/iconos.js";

export async function paginaConfiguracionInicial(raiz) {
  raiz.innerHTML = `
    <div class="flex min-h-screen items-center justify-center bg-tinta-50">
      <div class="panel w-full max-w-md aparecer">
        <div class="mb-3 flex items-center gap-2 text-tinta-900">
          <span class="text-acento-600">${Iconos.reloj}</span>
          <span class="text-base font-bold">Configuración inicial</span>
        </div>
        <p class="mb-5 text-sm text-tinta-600">
          Todavía no existe ningún usuario en la hoja de cálculo. Crea la
          primera cuenta: quedará con el rol Administrador y todos los
          permisos.
        </p>
        <form id="formulario" class="space-y-4">
          <div>
            <label class="etiqueta-campo">Nombre completo</label>
            <input id="nombre" type="text" class="campo-entrada" required autofocus>
          </div>
          <div>
            <label class="etiqueta-campo">Usuario</label>
            <input id="usuario" type="text" class="campo-entrada" required>
          </div>
          <div>
            <label class="etiqueta-campo">Contraseña (mínimo 8 caracteres)</label>
            <input id="password" type="password" class="campo-entrada" required minlength="8">
          </div>
          <button type="submit" class="boton-primario w-full justify-center">Crear cuenta y entrar</button>
        </form>
      </div>
    </div>`;

  raiz.querySelector("#formulario").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nombre = raiz.querySelector("#nombre").value.trim();
    const usuario = raiz.querySelector("#usuario").value.trim();
    const password = raiz.querySelector("#password").value;
    try {
      await AutenticacionServicio.crearPrimerAdministrador(usuario, password, nombre);
      navegarA("/inicio");
    } catch (error) {
      notificar(error.message, "error");
    }
  });
}
