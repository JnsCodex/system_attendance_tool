/**
 * ============================================================================
 * USUARIOS.GS
 * ============================================================================
 * CRUD de usuarios. Regla de oro de este archivo: `listar()` NUNCA debe
 * devolver las columnas HashPassword ni Sal al frontend -- ni siquiera para
 * el administrador. No hace falta mostrarlas para nada, y exponerlas sería
 * un riesgo de seguridad innecesario.
 * ============================================================================
 */

const Usuarios = {

  hayUsuariosCreados: function () {
    return leerFilasComoObjetos(NOMBRES_HOJAS.USUARIOS).length > 0;
  },

  listar: function () {
    return leerFilasComoObjetos(NOMBRES_HOJAS.USUARIOS).map((u) => ({
      usuario: u.Usuario, nombre: u.Nombre, correo: u.Correo,
      estado: u.Estado, rol: u.Rol, fechaCreacion: u.FechaCreacion,
    }));
  },

  crear: function (datos, quienEjecuta) {
    if (!datos.usuario || !datos.password || !datos.rol) {
      throw new Error("Usuario, contraseña y rol son obligatorios.");
    }
    if (datos.password.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");

    const existentes = leerFilasComoObjetos(NOMBRES_HOJAS.USUARIOS);
    if (existentes.some((u) => u.Usuario === datos.usuario)) {
      throw new Error("Ya existe un usuario con ese nombre.");
    }
    if (!Roles.existe(datos.rol)) throw new Error("El rol indicado no existe.");

    const sal = Autenticacion.generarSal_();
    const hash = Autenticacion.calcularHash_(datos.password, sal);

    agregarFila(NOMBRES_HOJAS.USUARIOS, {
      Usuario: datos.usuario, HashPassword: hash, Sal: sal,
      Nombre: datos.nombre || datos.usuario, Correo: datos.correo || "",
      Estado: "Activo", Rol: datos.rol, FechaCreacion: formatearFechaHoraActual().fecha,
    });

    Historial.registrar(quienEjecuta, "Usuarios", "Crear usuario", `Usuario creado: ${datos.usuario}`);
    return { creado: true };
  },

  editar: function (datos, quienEjecuta) {
    const fila = this.buscarFila_(datos.usuario);
    const cambios = {};
    if (datos.nombre !== undefined) cambios.Nombre = datos.nombre;
    if (datos.correo !== undefined) cambios.Correo = datos.correo;
    if (datos.rol !== undefined) {
      if (!Roles.existe(datos.rol)) throw new Error("El rol indicado no existe.");
      cambios.Rol = datos.rol;
    }
    actualizarFila(NOMBRES_HOJAS.USUARIOS, fila._fila, cambios);
    Historial.registrar(quienEjecuta, "Usuarios", "Editar usuario", `Usuario editado: ${datos.usuario}`);
    return { editado: true };
  },

  cambiarEstado: function (usuario, activo, quienEjecuta) {
    const fila = this.buscarFila_(usuario);
    actualizarFila(NOMBRES_HOJAS.USUARIOS, fila._fila, { Estado: activo ? "Activo" : "Inactivo" });
    Historial.registrar(quienEjecuta, "Usuarios", activo ? "Activar usuario" : "Desactivar usuario", usuario);
    return { actualizado: true };
  },

  restablecerPassword: function (usuario, passwordNueva, quienEjecuta) {
    if (!passwordNueva || passwordNueva.length < 8) {
      throw new Error("La nueva contraseña debe tener al menos 8 caracteres.");
    }
    const fila = this.buscarFila_(usuario);
    const sal = Autenticacion.generarSal_();
    const hash = Autenticacion.calcularHash_(passwordNueva, sal);
    actualizarFila(NOMBRES_HOJAS.USUARIOS, fila._fila, { HashPassword: hash, Sal: sal });
    Historial.registrar(quienEjecuta, "Usuarios", "Restablecer contraseña", usuario);
    return { restablecida: true };
  },

  buscarFila_: function (usuario) {
    const fila = leerFilasComoObjetos(NOMBRES_HOJAS.USUARIOS).find((u) => u.Usuario === usuario);
    if (!fila) throw new Error("Usuario no encontrado.");
    return fila;
  },
};
