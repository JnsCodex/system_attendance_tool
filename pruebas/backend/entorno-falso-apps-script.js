/**
 * Simula lo mínimo necesario de SpreadsheetApp, PropertiesService,
 * CacheService, Utilities, Session y ContentService para poder cargar y
 * probar los archivos .gs reales (son JavaScript válido) dentro de Node,
 * sin necesidad de una cuenta de Google ni conexión a internet.
 *
 * IMPORTANTE: esto prueba la LÓGICA del backend (RBAC, hashing, CRUD,
 * validaciones). No prueba la integración real con Google Sheets/Apps
 * Script -- eso solo se puede verificar desplegándolo de verdad.
 */
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

function crearHojaFalsa(nombre, encabezados) {
  return {
    nombre,
    encabezados,
    filas: [], // cada fila es un arreglo posicional, igual que en Sheets real
    appendRow(fila) { this.filas.push(fila.slice()); },
    getDataRange() {
      const self = this;
      return {
        getValues() { return [self.encabezados.slice(), ...self.filas.map((f) => f.slice())]; },
      };
    },
    getRange(numeroFila, numeroColumna) {
      const self = this;
      return {
        setValue(valor) { self.filas[numeroFila - 2][numeroColumna - 1] = valor; }, // -2: fila 1 es encabezado
      };
    },
    deleteRow(numeroFila) { this.filas.splice(numeroFila - 2, 1); },
    setFrozenRows() {},
  };
}

function crearEntornoFalso() {
  const hojas = {};
  const propiedades = { ID_HOJA_CALCULO: "hoja-de-prueba" };
  const cache = new Map();

  const libroFalso = {
    getSheetByName(nombre) { return hojas[nombre] || null; },
    insertSheet(nombre) {
      throw new Error(`insertSheet("${nombre}") no debería llamarse: las hojas deben preexistir en la prueba`);
    },
  };

  const contexto = {
    console,
    SpreadsheetApp: { openById: () => libroFalso },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (clave) => propiedades[clave],
        setProperty: (clave, valor) => { propiedades[clave] = valor; },
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (clave) => cache.get(clave) || null,
        put: (clave, valor) => cache.set(clave, valor),
        remove: (clave) => cache.delete(clave),
      }),
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: "SHA_256" },
      getUuid: () => crypto.randomUUID(),
      computeDigest: (algoritmo, texto) => {
        const buffer = crypto.createHash("sha256").update(texto).digest();
        return Array.from(buffer).map((b) => (b > 127 ? b - 256 : b));
      },
      formatDate: (fecha, zona, patron) => {
        const pad = (n) => String(n).padStart(2, "0");
        if (patron === "yyyy-MM-dd") {
          return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}`;
        }
        return `${pad(fecha.getHours())}:${pad(fecha.getMinutes())}:${pad(fecha.getSeconds())}`;
      },
    },
    Session: { getScriptTimeZone: () => "America/Lima" },
    ContentService: {
      MimeType: { JSON: "JSON" },
      createTextOutput: (texto) => ({
        _texto: texto,
        setMimeType() { return this; },
      }),
    },
  };

  vm.createContext(contexto);

  const archivos = ["Utilidades.gs", "Autenticacion.gs", "Usuarios.gs", "Roles.gs", "Permisos.gs", "Parametros.gs", "Historial.gs", "Logs.gs", "Codigo.gs"];
  const carpeta = path.join(__dirname, "..", "..", "backend-apps-script");
  for (const archivo of archivos) {
    const codigo = fs.readFileSync(path.join(carpeta, archivo), "utf-8");
    vm.runInContext(codigo, contexto, { filename: archivo });
  }

  // Precrear las hojas vacías (normalmente el usuario las crea a mano en Sheets)
  hojas.Usuarios = crearHojaFalsa("Usuarios", ["Usuario", "HashPassword", "Sal", "Nombre", "Correo", "Estado", "Rol", "FechaCreacion"]);
  hojas.Parametros = crearHojaFalsa("Parametros", ["Clave", "Valor", "Descripcion", "FechaActualizacion", "ActualizadoPor"]);
  hojas.Historial = crearHojaFalsa("Historial", ["Usuario", "Fecha", "Hora", "Modulo", "Accion", "Descripcion"]);
  hojas.Logs = crearHojaFalsa("Logs", ["Fecha", "Hora", "Usuario", "Error", "Archivo", "Descripcion", "StackTrace"]);

  return { contexto, hojas, cache };
}

function invocarDoPost(contexto, cuerpo) {
  const respuesta = contexto.doPost({ postData: { contents: JSON.stringify(cuerpo) } });
  return JSON.parse(respuesta._texto);
}

module.exports = { crearEntornoFalso, invocarDoPost };
