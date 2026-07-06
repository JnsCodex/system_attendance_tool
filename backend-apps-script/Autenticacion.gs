/**
 * ============================================================================
 * AUTENTICACION.GS
 * ============================================================================
 * Login, cierre de sesión, y creación de la primera cuenta administradora.
 *
 * SEGURIDAD DE LA CONTRASEÑA: nunca se guarda en texto plano. Se guarda un
 * hash SHA-256 de "contraseña + sal" (una cadena aleatoria distinta para
 * cada usuario, columna "Sal" en la hoja Usuarios). La sal evita que dos
 * personas con la misma contraseña tengan el mismo hash guardado, y hace
 * inútiles los ataques de "tabla arcoíris" precalculada.
 *
 * SESIONES: como cada llamada a Apps Script es independiente (no hay
 * "memoria" entre peticiones), la sesión se guarda en CacheService (una
 * caché temporal del lado de Google, no en la hoja) asociada a un token
 * aleatorio que el frontend guarda y reenvía en cada petición. Se eligió
 * CacheService en vez de una hoja "Sesiones" porque es mucho más rápido
 * (no hace falta leer/escribir Sheets en cada petición solo para validar
 * que la persona sigue logueada) y porque las sesiones son, por naturaleza,
 * temporales -- no necesitan quedar en un registro permanente.
 * ============================================================================
 */

const DURACION_SESION_SEGUNDOS = 6 * 60 * 60; // 6 horas (máximo permitido por CacheService)

const Autenticacion = {

  generarSal_: function () {
    return Utilities.getUuid();
  },

  calcularHash_: function (password, sal) {
    const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, password + sal);
    return bytes.map((b) => (b < 0 ? b + 256 : b).toString(16).padStart(2, "0")).join("");
  },

  iniciarSesion: function (usuario, password) {
    if (!usuario || !password) throw new Error("Usuario y contraseña son obligatorios.");

    const usuarios = leerFilasComoObjetos(NOMBRES_HOJAS.USUARIOS);
    const registro = usuarios.find((u) => u.Usuario === usuario);

    if (!registro) throw new Error("Usuario o contraseña incorrectos.");
    if (registro.Estado !== "Activo") throw new Error("Este usuario está desactivado. Contacta a un administrador.");

    const hashCalculado = this.calcularHash_(password, registro.Sal);
    if (hashCalculado !== registro.HashPassword) throw new Error("Usuario o contraseña incorrectos.");

    const token = Utilities.getUuid();
    const sesion = { token: token, usuario: registro.Usuario, nombre: registro.Nombre, rol: registro.Rol };
    CacheService.getScriptCache().put(token, JSON.stringify(sesion), DURACION_SESION_SEGUNDOS);

    Historial.registrar(registro.Usuario, "Autenticación", "Inicio de sesión", "");

    return sesion;
  },

  validarToken: function (token) {
    if (!token) return null;
    const datos = CacheService.getScriptCache().get(token);
    return datos ? JSON.parse(datos) : null;
  },

  cerrarSesion: function (token) {
    CacheService.getScriptCache().remove(token);
    return { cerrada: true };
  },

  crearPrimerAdministrador: function (usuario, password, nombre) {
    if (Usuarios.hayUsuariosCreados()) {
      throw new Error("Ya existe al menos un usuario. Esta acción solo está permitida en la configuración inicial.");
    }
    if (!usuario || !password || password.length < 8) {
      throw new Error("Usuario obligatorio y contraseña de al menos 8 caracteres.");
    }

    Roles.asegurarRolAdministradorPorDefecto_();

    const sal = this.generarSal_();
    const hash = this.calcularHash_(password, sal);
    agregarFila(NOMBRES_HOJAS.USUARIOS, {
      Usuario: usuario, HashPassword: hash, Sal: sal, Nombre: nombre || usuario,
      Correo: "", Estado: "Activo", Rol: "Administrador",
      FechaCreacion: formatearFechaHoraActual().fecha,
    });

    return this.iniciarSesion(usuario, password);
  },
};
