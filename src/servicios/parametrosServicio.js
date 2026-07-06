import { llamarApi } from "./clienteApi.js";

export const PREFIJOS = {
  REGLAS: "reglas:",
  CONFIG: "config:",
  PERFIL_COLUMNAS: "perfilColumnas:",
};

export const ParametrosServicio = {
  listar: (prefijo) => llamarApi("listarParametros", { prefijo }),
  guardar: (clave, valor, descripcion) => llamarApi("guardarParametro", { clave, valor, descripcion }),
  eliminar: (clave) => llamarApi("eliminarParametro", { clave }),

  /** Trae todas las reglas laborales ya como objeto (no como filas sueltas). */
  async obtenerReglasLaborales(reglasPorDefectoFn) {
    const filas = await this.listar(PREFIJOS.REGLAS);
    if (filas.length === 0) return reglasPorDefectoFn();
    const reglas = reglasPorDefectoFn();
    filas.forEach((f) => {
      const campo = f.clave.slice(PREFIJOS.REGLAS.length);
      reglas[campo] = Number(f.valor);
    });
    return reglas;
  },

  async guardarReglasLaborales(reglas) {
    const entradas = Object.entries(reglas);
    for (const [campo, valor] of entradas) {
      await this.guardar(PREFIJOS.REGLAS + campo, String(valor), "Regla laboral");
    }
  },

  async listarPerfilesColumnas() {
    const filas = await this.listar(PREFIJOS.PERFIL_COLUMNAS);
    return filas.map((f) => ({ nombre: f.clave.slice(PREFIJOS.PERFIL_COLUMNAS.length), mapeo: JSON.parse(f.valor) }));
  },

  guardarPerfilColumnas(nombre, mapeo) {
    return this.guardar(PREFIJOS.PERFIL_COLUMNAS + nombre, JSON.stringify(mapeo), "Perfil de mapeo de columnas");
  },
};
