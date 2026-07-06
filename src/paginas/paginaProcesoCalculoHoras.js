/**
 * Reutiliza el motor de cálculo ya migrado en src/recursos/scripts/ (mismo
 * código validado con 22 pruebas automáticas). Esos archivos siguen su
 * patrón UMD original (adjuntan sus funciones a `window` cuando no detectan
 * `module.exports`) para no arriesgar el código ya probado con una
 * reescritura a ES modules -- ver documentacion/INFORME_ARQUITECTURA.md,
 * sección "Decisiones y pendientes", para la justificación.
 */
import "../recursos/scripts/nucleo/modelos.js";
import "../recursos/scripts/nucleo/constructorJornadas.js";
import "../recursos/scripts/nucleo/clasificadorHoras.js";
import "../recursos/scripts/validaciones/validadorDatos.js";
import "../recursos/scripts/excel/importador.js";
import "../recursos/scripts/excel/exportador.js";
import "../recursos/scripts/servicios/procesador.js";

import { ParametrosServicio } from "../servicios/parametrosServicio.js";
import { HistorialServicio } from "../servicios/historialLogsServicio.js";
import { AutenticacionServicio } from "../servicios/autenticacionServicio.js";
import { notificar } from "../componentes/notificaciones.js";

const CAMPOS_A_MAPEAR = [
  ["codigo", "Código"], ["ficha", "Ficha"], ["rut", "RUT / DNI"], ["nombre", "Nombre"],
  ["departamento", "Departamento"], ["fecha", "Fecha"], ["entrada", "Hora Entrada"], ["salida", "Hora Salida"],
];
const CIRCUNFERENCIA = 2 * Math.PI * 50;
let excelJsCache = null;

async function obtenerExcelJS() {
  if (excelJsCache) return excelJsCache;
  const modulo = await import("exceljs");
  excelJsCache = modulo.default || modulo;
  return excelJsCache;
}

export async function paginaProcesoCalculoHoras(raiz) {
  const estado = {
    worksheet: null, nombreArchivo: null, filaEncabezado: 1,
    mapeoActual: {}, reglas: null,
  };

  raiz.innerHTML = `
    <div class="aparecer max-w-4xl space-y-6">
      <div>
        <h1 class="text-xl font-bold text-tinta-900">Cálculo de Horas</h1>
        <p class="text-sm text-tinta-600">El archivo se procesa en tu navegador; nunca se sube a ningún servidor.</p>
      </div>

      <div class="panel">
        <h2 class="mb-3 text-sm font-bold text-tinta-900">1. Archivo y columnas</h2>
        <input type="file" id="entrada-archivo" accept=".xlsx,.xlsm" class="campo-entrada max-w-sm">
        <div id="zona-mapeo" class="mt-4 hidden">
          <div class="mb-3 flex items-end gap-3">
            <div class="w-40"><label class="etiqueta-campo">Fila de encabezado</label><input id="campo-fila" type="number" min="1" class="campo-entrada"></div>
            <button id="boton-releer" class="boton-secundario">Volver a leer</button>
          </div>
          <div class="tabla-datos-envoltura overflow-x-auto rounded-lg border border-tinta-100">
            <table class="w-full text-left text-xs"><tbody id="tabla-vista-previa"></tbody></table>
          </div>
          <div id="rejilla-mapeo" class="mt-4 grid grid-cols-2 gap-4"></div>
          <div class="mt-4 flex items-end justify-between gap-3">
            <div class="flex items-end gap-2">
              <div><label class="etiqueta-campo">Guardar como perfil</label><input id="campo-nombre-perfil" class="campo-entrada" placeholder="ej. reloj_marca_x"></div>
              <button id="boton-guardar-perfil" class="boton-secundario">Guardar</button>
            </div>
            <div class="flex items-end gap-2">
              <div><label class="etiqueta-campo">Cargar perfil</label><select id="select-perfiles" class="campo-entrada"></select></div>
              <button id="boton-cargar-perfil" class="boton-secundario">Cargar</button>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <h2 class="mb-3 text-sm font-bold text-tinta-900">2. Procesar</h2>
        <button id="boton-procesar" class="boton-primario" disabled>Procesar archivo</button>

        <div id="zona-progreso" class="mt-5 hidden items-center gap-5">
          <svg width="90" height="90" viewBox="0 0 120 120" class="-rotate-90">
            <circle cx="60" cy="60" r="50" fill="none" stroke="#EDEFF3" stroke-width="10"/>
            <circle id="anillo" cx="60" cy="60" r="50" fill="none" stroke="#5B5FEF" stroke-width="10"
                    stroke-linecap="round" stroke-dasharray="314.16" stroke-dashoffset="314.16"
                    class="transition-all duration-300"/>
          </svg>
          <div><p id="texto-porcentaje" class="text-xl font-bold text-tinta-900">0%</p><p id="texto-mensaje" class="text-xs text-tinta-500"></p></div>
        </div>

        <div id="zona-resultado" class="mt-5 hidden"></div>
      </div>
    </div>`;

  estado.reglas = await ParametrosServicio.obtenerReglasLaborales(window.Modelos.reglasPorDefecto);
  await cargarSelectPerfiles();

  raiz.querySelector("#entrada-archivo").addEventListener("change", manejarSeleccionArchivo);
  raiz.querySelector("#boton-releer").addEventListener("click", () => {
    const fila = parseInt(raiz.querySelector("#campo-fila").value, 10) || 1;
    cargarVistaPrevia(fila);
  });
  raiz.querySelector("#boton-guardar-perfil").addEventListener("click", guardarPerfil);
  raiz.querySelector("#boton-cargar-perfil").addEventListener("click", cargarPerfilSeleccionado);
  raiz.querySelector("#boton-procesar").addEventListener("click", procesar);

  async function manejarSeleccionArchivo(evento) {
    const archivo = evento.target.files[0];
    if (!archivo) return;
    try {
      const ExcelJS = await obtenerExcelJS();
      const buffer = await archivo.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);
      estado.worksheet = workbook.worksheets[0];
      estado.nombreArchivo = archivo.name;

      const filaDetectada = window.Importador.detectarFilaEncabezado(estado.worksheet);
      cargarVistaPrevia(filaDetectada);
    } catch (error) {
      notificar("No se pudo abrir el archivo Excel. Verifica el formato e inténtalo de nuevo.", "error");
    }
  }

  function cargarVistaPrevia(filaEncabezado) {
    estado.filaEncabezado = filaEncabezado;
    raiz.querySelector("#campo-fila").value = filaEncabezado;
    const { encabezados, datos } = window.Importador.leerVistaPrevia(estado.worksheet, filaEncabezado, 8);

    raiz.querySelector("#tabla-vista-previa").innerHTML =
      `<tr class="border-b border-tinta-100 font-semibold">${encabezados.map((e) => `<th class="p-2">${escapar(e || "(vacío)")}</th>`).join("")}</tr>` +
      datos.map((f) => `<tr class="border-b border-tinta-50">${f.map((v) => `<td class="p-2">${escapar(formatearCelda(v))}</td>`).join("")}</tr>`).join("");

    raiz.querySelector("#rejilla-mapeo").innerHTML = CAMPOS_A_MAPEAR.map(([clave, etiqueta]) => `
      <div>
        <label class="etiqueta-campo">${etiqueta}</label>
        <select id="mapeo-${clave}" class="campo-entrada">
          <option value="">(no usar)</option>
          ${encabezados.filter(Boolean).map((e) => `<option value="${escapar(e)}">${escapar(e)}</option>`).join("")}
        </select>
      </div>`).join("");

    raiz.querySelector("#zona-mapeo").classList.remove("hidden");
    raiz.querySelector("#boton-procesar").disabled = false;
  }

  async function cargarSelectPerfiles() {
    const perfiles = await ParametrosServicio.listarPerfilesColumnas();
    raiz.querySelector("#select-perfiles").innerHTML = perfiles.map((p) => `<option value="${escapar(p.nombre)}">${escapar(p.nombre)}</option>`).join("");
    estado.perfilesCache = perfiles;
  }

  function leerMapeo() {
    const mapeo = {};
    CAMPOS_A_MAPEAR.forEach(([clave]) => { mapeo[clave] = raiz.querySelector(`#mapeo-${clave}`)?.value || ""; });
    return mapeo;
  }

  async function guardarPerfil() {
    const nombre = raiz.querySelector("#campo-nombre-perfil").value.trim();
    if (!nombre) return notificar("Escribe un nombre para el perfil.", "error");
    try {
      await ParametrosServicio.guardarPerfilColumnas(nombre, leerMapeo());
      await cargarSelectPerfiles();
      notificar(`Perfil "${nombre}" guardado.`, "exito");
    } catch (error) { notificar(error.message, "error"); }
  }

  function cargarPerfilSeleccionado() {
    const nombre = raiz.querySelector("#select-perfiles").value;
    const perfil = (estado.perfilesCache || []).find((p) => p.nombre === nombre);
    if (!perfil) return;
    Object.entries(perfil.mapeo).forEach(([clave, valor]) => {
      const select = raiz.querySelector(`#mapeo-${clave}`);
      if (select && [...select.options].some((o) => o.value === valor)) select.value = valor;
    });
  }

  async function procesar() {
    const mapeo = leerMapeo();
    if (!mapeo.fecha || !mapeo.entrada || !mapeo.salida) {
      return notificar("Debes indicar, como mínimo, Fecha, Entrada y Salida.", "error");
    }

    const boton = raiz.querySelector("#boton-procesar");
    boton.disabled = true;
    raiz.querySelector("#zona-progreso").classList.remove("hidden");
    raiz.querySelector("#zona-progreso").classList.add("flex");
    raiz.querySelector("#zona-resultado").classList.add("hidden");

    try {
      const resultado = await window.Procesador.procesarHoja(
        estado.worksheet, mapeo, estado.reglas, estado.filaEncabezado,
        (porcentaje, mensaje) => {
          raiz.querySelector("#anillo").style.strokeDashoffset = CIRCUNFERENCIA * (1 - porcentaje / 100);
          raiz.querySelector("#texto-porcentaje").textContent = porcentaje + "%";
          raiz.querySelector("#texto-mensaje").textContent = mensaje;
        }
      );

      mostrarResultado(resultado);
      await HistorialServicio.registrar("Cálculo de Horas", "Procesar archivo",
        `${estado.nombreArchivo}: ${resultado.jornadas.length} jornadas, ${resultado.incidencias.length} incidencias`);
    } catch (error) {
      notificar("Error al procesar: " + error.message, "error");
    } finally {
      boton.disabled = false;
    }
  }

  function mostrarResultado(resultado) {
    const zona = raiz.querySelector("#zona-resultado");
    zona.classList.remove("hidden");
    zona.innerHTML = `
      <p class="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span class="insignia insignia-exito">${resultado.jornadas.length} jornadas</span>
        <span class="insignia ${resultado.incidencias.length ? "insignia-alerta" : "insignia-exito"}">${resultado.incidencias.length} incidencias</span>
        <span class="text-tinta-500">${resultado.infoTrabajadores.size} trabajadores · ${resultado.tiempoEjecucionSegundos.toFixed(2)}s</span>
      </p>
      <button id="boton-descargar" class="boton-primario">Descargar resultado (.xlsx)</button>`;

    zona.querySelector("#boton-descargar").addEventListener("click", async () => {
      const sesion = AutenticacionServicio.sesionActual();
      try {
        const ExcelJS = await obtenerExcelJS();
        await window.Exportador.descargarExcelResultado(
          ExcelJS, resultado, sesion?.usuario, new Date().toISOString(), estado.nombreArchivo, "asistencia_procesada.xlsx"
        );
      } catch (error) {
        notificar("No se pudo generar el archivo de salida. Inténtalo nuevamente.", "error");
      }
    });
  }
}

function formatearCelda(valor) {
  if (valor === null || valor === undefined) return "";
  if (valor instanceof Date) return valor.toISOString().slice(0, 19).replace("T", " ");
  return String(valor);
}
function escapar(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}
