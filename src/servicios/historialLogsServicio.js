import { llamarApi } from "./clienteApi.js";

export const HistorialServicio = {
  listar: (filtros) => llamarApi("listarHistorial", { filtros }),
  registrar: (modulo, accion, descripcion) => llamarApi("registrarHistorial", { modulo, accion, descripcion }),
};

export const LogsServicio = {
  listar: (filtros) => llamarApi("listarLogs", { filtros }),
};
