/**
 * ============================================================================
 * CODIGO.GS — Punto de entrada de la API Web App
 * ============================================================================
 * Todas las peticiones del frontend llegan aquí. Este archivo NO contiene
 * lógica de negocio: solo recibe la petición, verifica la sesión (salvo en
 * login), y la reenvía al servicio correspondiente (Usuarios.gs, Roles.gs,
 * Parametros.gs, Historial.gs, Logs.gs).
 *
 * Formato de petición esperado (POST, cuerpo JSON):
 *   { "accion": "login", "datos": { "usuario": "...", "password": "..." } }
 *   { "accion": "listarUsuarios", "token": "..." }
 *   { "accion": "guardarParametro", "token": "...", "datos": { "clave": "...", "valor": "..." } }
 *
 * Respuesta siempre en JSON:
 *   { "ok": true, "datos": ... }
 *   { "ok": false, "error": "mensaje legible" }
 *
 * Por qué todo pasa por una sola función doPost (y no varias URLs): Apps
 * Script Web Apps solo exponen una URL por despliegue. Enrutar "a mano" por
 * el campo "accion" es la forma estándar de simular varios endpoints con
 * una sola Web App.
 * ============================================================================
 */

function doPost(peticion) {
  let cuerpo;
  try {
    cuerpo = JSON.parse(peticion.postData.contents);
  } catch (e) {
    return respuestaError("Cuerpo de la petición inválido (debe ser JSON).");
  }

  const accion = cuerpo.accion;
  const datos = cuerpo.datos || {};
  const token = cuerpo.token || "";

  // Acciones que NO requieren sesión iniciada
  const ACCIONES_PUBLICAS = ["login", "hayUsuarios", "crearPrimerAdministrador"];

  let sesion = null;
  if (ACCIONES_PUBLICAS.indexOf(accion) === -1) {
    sesion = Autenticacion.validarToken(token);
    if (!sesion) {
      return respuestaError("Sesión inválida o expirada. Vuelve a iniciar sesión.", 401);
    }
  }

  try {
    const resultado = enrutarAccion(accion, datos, sesion);
    return respuestaOk(resultado);
  } catch (error) {
    Logs.registrarError(sesion ? sesion.usuario : "anonimo", accion, error);
    return respuestaError(error.message || "Error interno del servidor.");
  }
}

function doGet(peticion) {
  // Se usa solo para verificar que la Web App está desplegada y accesible
  // (útil al configurar la URL en el frontend por primera vez).
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, mensaje: "API de Asistencia RR.HH. activa." }))
    .setMimeType(ContentService.MimeType.JSON);
}

function enrutarAccion(accion, datos, sesion) {
  switch (accion) {
    // ---- Autenticación ----
    case "login":
      return Autenticacion.iniciarSesion(datos.usuario, datos.password);
    case "hayUsuarios":
      return { hay: Usuarios.hayUsuariosCreados() };
    case "crearPrimerAdministrador":
      return Autenticacion.crearPrimerAdministrador(datos.usuario, datos.password, datos.nombre);
    case "cerrarSesion":
      return Autenticacion.cerrarSesion(sesion.token);
    case "misPermisos":
      return Roles.obtenerPermisos(sesion.rol);

    // ---- Usuarios (requiere permiso "configurar", ver Permisos.gs) ----
    case "listarUsuarios":
      Permisos.exigir(sesion, "usuarios", "ver");
      return Usuarios.listar();
    case "crearUsuario":
      Permisos.exigir(sesion, "usuarios", "crear");
      return Usuarios.crear(datos, sesion.usuario);
    case "editarUsuario":
      Permisos.exigir(sesion, "usuarios", "editar");
      return Usuarios.editar(datos, sesion.usuario);
    case "cambiarEstadoUsuario":
      Permisos.exigir(sesion, "usuarios", "editar");
      return Usuarios.cambiarEstado(datos.usuario, datos.activo, sesion.usuario);
    case "restablecerPassword":
      Permisos.exigir(sesion, "usuarios", "editar");
      return Usuarios.restablecerPassword(datos.usuario, datos.passwordNueva, sesion.usuario);

    // ---- Roles y permisos ----
    case "listarRoles":
      Permisos.exigir(sesion, "roles", "ver");
      return Roles.listar();
    case "guardarRol":
      Permisos.exigir(sesion, "roles", "configurar");
      return Roles.guardar(datos, sesion.usuario);
    case "eliminarRol":
      Permisos.exigir(sesion, "roles", "eliminar");
      return Roles.eliminar(datos.nombreRol, sesion.usuario);

    // ---- Parámetros (reglas laborales, config general, perfiles de columnas) ----
    case "listarParametros":
      Permisos.exigir(sesion, "parametros", "ver");
      return Parametros.listar(datos.prefijo);
    case "guardarParametro":
      Permisos.exigir(sesion, "parametros", "configurar");
      return Parametros.guardar(datos.clave, datos.valor, datos.descripcion, sesion.usuario);
    case "eliminarParametro":
      Permisos.exigir(sesion, "parametros", "eliminar");
      return Parametros.eliminar(datos.clave, sesion.usuario);

    // ---- Historial ----
    case "listarHistorial":
      Permisos.exigir(sesion, "historial", "ver");
      return Historial.listar(datos.filtros || {});
    case "registrarHistorial":
      // Cualquier usuario autenticado puede dejar constancia de sus propias
      // acciones (ej. "procesó un archivo de asistencia").
      return Historial.registrar(sesion.usuario, datos.modulo, datos.accion, datos.descripcion);

    // ---- Logs ----
    case "listarLogs":
      Permisos.exigir(sesion, "logs", "ver");
      return Logs.listar(datos.filtros || {});

    default:
      throw new Error("Acción no reconocida: " + accion);
  }
}

// ---------------------------------------------------------------------------
// Helpers de respuesta
// ---------------------------------------------------------------------------

function respuestaOk(datos) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, datos: datos }))
    .setMimeType(ContentService.MimeType.JSON);
}

function respuestaError(mensaje) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: false, error: mensaje }))
    .setMimeType(ContentService.MimeType.JSON);
}
