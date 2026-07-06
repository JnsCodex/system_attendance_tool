import { ParametrosServicio, PREFIJOS } from "../servicios/parametrosServicio.js";
import { notificar } from "../componentes/notificaciones.js";
import { NOMBRE_HERRAMIENTA_POR_DEFECTO } from "../configuracion/entorno.js";

const CAMPOS_CONFIG = [
  ["nombreHerramienta", "Nombre de la herramienta", NOMBRE_HERRAMIENTA_POR_DEFECTO],
  ["formatoFecha", "Formato de fecha", "DD/MM/YYYY"],
  ["formatoHora", "Formato de hora", "HH:mm"],
  ["formatoNumerico", "Formato numérico", "1,234.56"],
];

export async function paginaAdminConfiguracion(raiz) {
  raiz.innerHTML = `
    <div class="aparecer max-w-xl">
      <h1 class="text-xl font-bold text-tinta-900">Configuración General</h1>
      <p class="mb-6 text-sm text-tinta-600">Se guarda en Google Sheets; no está codificada en el programa.</p>
      <form id="form-config" class="panel space-y-4">
        ${CAMPOS_CONFIG.map(([clave, etiqueta]) => `
          <div><label class="etiqueta-campo">${etiqueta}</label>
            <input name="${clave}" id="campo-${clave}" class="campo-entrada"></div>`).join("")}
        <button type="submit" class="boton-primario">Guardar configuración</button>
      </form>
    </div>`;

  const actuales = await ParametrosServicio.listar(PREFIJOS.CONFIG);
  CAMPOS_CONFIG.forEach(([clave, , porDefecto]) => {
    const existente = actuales.find((p) => p.clave === PREFIJOS.CONFIG + clave);
    raiz.querySelector(`#campo-${clave}`).value = existente ? existente.valor : porDefecto;
  });

  raiz.querySelector("#form-config").addEventListener("submit", async (e) => {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(e.target));
    try {
      for (const [clave, valor] of Object.entries(datos)) {
        await ParametrosServicio.guardar(PREFIJOS.CONFIG + clave, valor, "Configuración general");
      }
      notificar("Configuración guardada.", "exito");
    } catch (error) { notificar(error.message, "error"); }
  });
}
