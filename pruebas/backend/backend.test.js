const test = require("node:test");
const assert = require("node:assert/strict");
const { crearEntornoFalso, invocarDoPost } = require("./entorno-falso-apps-script.js");

test("crear el primer administrador y luego iniciar sesión", () => {
  const { contexto } = crearEntornoFalso();

  const creado = invocarDoPost(contexto, {
    accion: "crearPrimerAdministrador",
    datos: { usuario: "admin", password: "clave_segura_123", nombre: "Administrador Principal" },
  });
  assert.equal(creado.ok, true);
  assert.equal(creado.datos.rol, "Administrador");
  assert.ok(creado.datos.token);

  const login = invocarDoPost(contexto, { accion: "login", datos: { usuario: "admin", password: "clave_segura_123" } });
  assert.equal(login.ok, true);
  assert.equal(login.datos.usuario, "admin");
});

test("no se puede crear un segundo 'primer administrador'", () => {
  const { contexto } = crearEntornoFalso();
  invocarDoPost(contexto, { accion: "crearPrimerAdministrador", datos: { usuario: "admin", password: "clave_segura_123" } });

  const segundo = invocarDoPost(contexto, {
    accion: "crearPrimerAdministrador",
    datos: { usuario: "otro", password: "clave_segura_123" },
  });
  assert.equal(segundo.ok, false);
  assert.match(segundo.error, /Ya existe al menos un usuario/);
});

test("login con contraseña incorrecta falla y no revela si el usuario existe", () => {
  const { contexto } = crearEntornoFalso();
  invocarDoPost(contexto, { accion: "crearPrimerAdministrador", datos: { usuario: "admin", password: "clave_correcta_123" } });

  const intento = invocarDoPost(contexto, { accion: "login", datos: { usuario: "admin", password: "clave_incorrecta" } });
  assert.equal(intento.ok, false);
  assert.equal(intento.error, "Usuario o contraseña incorrectos.");
});

test("un token inválido es rechazado en rutas protegidas", () => {
  const { contexto } = crearEntornoFalso();
  const respuesta = invocarDoPost(contexto, { accion: "listarUsuarios", token: "token-inventado" });
  assert.equal(respuesta.ok, false);
  assert.match(respuesta.error, /Sesión inválida/);
});

test("RBAC: un rol sin permiso 'crear' en usuarios no puede crear usuarios", () => {
  const { contexto } = crearEntornoFalso();
  const admin = invocarDoPost(contexto, { accion: "crearPrimerAdministrador", datos: { usuario: "admin", password: "clave_segura_123" } });
  const tokenAdmin = admin.datos.token;

  // Crear un rol "Consulta" que solo puede VER usuarios, no crear
  invocarDoPost(contexto, {
    accion: "guardarRol", token: tokenAdmin,
    datos: { nombreRol: "Consulta", permisos: { usuarios: ["ver"] } },
  });
  invocarDoPost(contexto, {
    accion: "crearUsuario", token: tokenAdmin,
    datos: { usuario: "consultor1", password: "clave_segura_123", rol: "Consulta" },
  });

  const loginConsultor = invocarDoPost(contexto, { accion: "login", datos: { usuario: "consultor1", password: "clave_segura_123" } });
  const tokenConsultor = loginConsultor.datos.token;

  const puedeVer = invocarDoPost(contexto, { accion: "listarUsuarios", token: tokenConsultor });
  assert.equal(puedeVer.ok, true);

  const noPuedeCrear = invocarDoPost(contexto, {
    accion: "crearUsuario", token: tokenConsultor,
    datos: { usuario: "otro", password: "clave_segura_123", rol: "Consulta" },
  });
  assert.equal(noPuedeCrear.ok, false);
  assert.match(noPuedeCrear.error, /No tienes permiso/);
});

test("no se puede eliminar el rol Administrador ni un rol en uso", () => {
  const { contexto } = crearEntornoFalso();
  const admin = invocarDoPost(contexto, { accion: "crearPrimerAdministrador", datos: { usuario: "admin", password: "clave_segura_123" } });
  const token = admin.datos.token;

  const intento1 = invocarDoPost(contexto, { accion: "eliminarRol", token, datos: { nombreRol: "Administrador" } });
  assert.equal(intento1.ok, false);

  invocarDoPost(contexto, { accion: "guardarRol", token, datos: { nombreRol: "Supervisor", permisos: {} } });
  invocarDoPost(contexto, {
    accion: "crearUsuario", token,
    datos: { usuario: "sup1", password: "clave_segura_123", rol: "Supervisor" },
  });

  const intento2 = invocarDoPost(contexto, { accion: "eliminarRol", token, datos: { nombreRol: "Supervisor" } });
  assert.equal(intento2.ok, false);
  assert.match(intento2.error, /usuarios con este rol/);
});

test("desactivar un usuario le impide iniciar sesión", () => {
  const { contexto } = crearEntornoFalso();
  const admin = invocarDoPost(contexto, { accion: "crearPrimerAdministrador", datos: { usuario: "admin", password: "clave_segura_123" } });
  const token = admin.datos.token;

  invocarDoPost(contexto, { accion: "guardarRol", token, datos: { nombreRol: "Operador", permisos: {} } });
  invocarDoPost(contexto, {
    accion: "crearUsuario", token,
    datos: { usuario: "op1", password: "clave_segura_123", rol: "Operador" },
  });
  invocarDoPost(contexto, { accion: "cambiarEstadoUsuario", token, datos: { usuario: "op1", activo: false } });

  const intentoLogin = invocarDoPost(contexto, { accion: "login", datos: { usuario: "op1", password: "clave_segura_123" } });
  assert.equal(intentoLogin.ok, false);
  assert.match(intentoLogin.error, /desactivado/);
});

test("restablecer contraseña permite iniciar sesión con la nueva y no con la vieja", () => {
  const { contexto } = crearEntornoFalso();
  const admin = invocarDoPost(contexto, { accion: "crearPrimerAdministrador", datos: { usuario: "admin", password: "clave_segura_123" } });
  const token = admin.datos.token;

  invocarDoPost(contexto, { accion: "guardarRol", token, datos: { nombreRol: "Operador", permisos: {} } });
  invocarDoPost(contexto, { accion: "crearUsuario", token, datos: { usuario: "op1", password: "clave_vieja_123", rol: "Operador" } });
  invocarDoPost(contexto, { accion: "restablecerPassword", token, datos: { usuario: "op1", passwordNueva: "clave_nueva_456" } });

  const conVieja = invocarDoPost(contexto, { accion: "login", datos: { usuario: "op1", password: "clave_vieja_123" } });
  assert.equal(conVieja.ok, false);

  const conNueva = invocarDoPost(contexto, { accion: "login", datos: { usuario: "op1", password: "clave_nueva_456" } });
  assert.equal(conNueva.ok, true);
});

test("listarUsuarios nunca expone HashPassword ni Sal", () => {
  const { contexto } = crearEntornoFalso();
  const admin = invocarDoPost(contexto, { accion: "crearPrimerAdministrador", datos: { usuario: "admin", password: "clave_segura_123" } });
  const lista = invocarDoPost(contexto, { accion: "listarUsuarios", token: admin.datos.token });

  assert.equal(lista.ok, true);
  lista.datos.forEach((u) => {
    assert.equal(u.HashPassword, undefined);
    assert.equal(u.Sal, undefined);
  });
});

test("parámetros: guardar, listar y eliminar reglas laborales", () => {
  const { contexto } = crearEntornoFalso();
  const admin = invocarDoPost(contexto, { accion: "crearPrimerAdministrador", datos: { usuario: "admin", password: "clave_segura_123" } });
  const token = admin.datos.token;

  invocarDoPost(contexto, {
    accion: "guardarParametro", token,
    datos: { clave: "reglas:jornadaOrdinariaMin", valor: "480", descripcion: "Jornada ordinaria en minutos" },
  });

  const lista = invocarDoPost(contexto, { accion: "listarParametros", token, datos: { prefijo: "reglas:" } });
  assert.equal(lista.ok, true);
  assert.equal(lista.datos.length, 1);
  assert.equal(lista.datos[0].valor, "480");

  // Los roles (prefijo rol:) no deben aparecer en el listado genérico sin prefijo
  const listaGeneral = invocarDoPost(contexto, { accion: "listarParametros", token, datos: {} });
  assert.ok(!listaGeneral.datos.some((p) => p.clave.indexOf("rol:") === 0));

  const eliminado = invocarDoPost(contexto, { accion: "eliminarParametro", token, datos: { clave: "reglas:jornadaOrdinariaMin" } });
  assert.equal(eliminado.ok, true);
});

test("historial registra acciones automáticamente y permite filtrar", () => {
  const { contexto } = crearEntornoFalso();
  const admin = invocarDoPost(contexto, { accion: "crearPrimerAdministrador", datos: { usuario: "admin", password: "clave_segura_123" } });
  const token = admin.datos.token;

  invocarDoPost(contexto, { accion: "guardarParametro", token, datos: { clave: "config:nombreHerramienta", valor: "Asistencia" } });

  const historial = invocarDoPost(contexto, { accion: "listarHistorial", token, datos: {} });
  assert.equal(historial.ok, true);
  assert.ok(historial.datos.some((h) => h.accion === "Guardar parámetro"));
  assert.ok(historial.datos.some((h) => h.accion === "Inicio de sesión"));
});

test("una acción con error queda registrada en Logs", () => {
  const { contexto } = crearEntornoFalso();
  const admin = invocarDoPost(contexto, { accion: "crearPrimerAdministrador", datos: { usuario: "admin", password: "clave_segura_123" } });
  const token = admin.datos.token;

  const fallo = invocarDoPost(contexto, { accion: "editarUsuario", token, datos: { usuario: "no_existe" } });
  assert.equal(fallo.ok, false);

  const logs = invocarDoPost(contexto, { accion: "listarLogs", token, datos: {} });
  assert.equal(logs.ok, true);
  assert.ok(logs.datos.some((l) => l.error === "Usuario no encontrado."));
});

test("cerrar sesión invalida el token de inmediato", () => {
  const { contexto } = crearEntornoFalso();
  const admin = invocarDoPost(contexto, { accion: "crearPrimerAdministrador", datos: { usuario: "admin", password: "clave_segura_123" } });
  const token = admin.datos.token;

  const cierre = invocarDoPost(contexto, { accion: "cerrarSesion", token, datos: {} });
  assert.equal(cierre.ok, true);

  const intentoTrasCierre = invocarDoPost(contexto, { accion: "listarUsuarios", token });
  assert.equal(intentoTrasCierre.ok, false);
});
