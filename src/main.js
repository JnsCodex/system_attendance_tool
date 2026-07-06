import "./recursos/estilos/entrada.css";
import { registrarRuta, iniciarEnrutador } from "./utilidades/enrutador.js";
import { montarCascaron } from "./componentes/cascaronApp.js";

import { paginaIniciarSesion } from "./paginas/paginaIniciarSesion.js";
import { paginaConfiguracionInicial } from "./paginas/paginaConfiguracionInicial.js";
import { paginaInicio } from "./paginas/paginaInicio.js";
import { paginaProcesoCalculoHoras } from "./paginas/paginaProcesoCalculoHoras.js";
import { paginaAdminUsuarios } from "./paginas/paginaAdminUsuarios.js";
import { paginaAdminRoles } from "./paginas/paginaAdminRoles.js";
import { paginaAdminParametros } from "./paginas/paginaAdminParametros.js";
import { paginaAdminConfiguracion } from "./paginas/paginaAdminConfiguracion.js";
import { paginaAdminHistorial } from "./paginas/paginaAdminHistorial.js";
import { paginaAdminLogs } from "./paginas/paginaAdminLogs.js";

const raiz = document.getElementById("app");

// Rutas públicas: pantalla completa, sin sidebar
registrarRuta("/iniciar-sesion", (contenedor) => paginaIniciarSesion(contenedor));
registrarRuta("/configuracion-inicial", (contenedor) => paginaConfiguracionInicial(contenedor));

// Rutas privadas: se montan dentro del cascarón (sidebar + contenido)
function conCascaron(render) {
  return async (contenedor) => {
    const zonaContenido = montarCascaron(contenedor);
    await render(zonaContenido);
  };
}

registrarRuta("/inicio", conCascaron(paginaInicio));
registrarRuta("/proceso-calculo-horas", conCascaron(paginaProcesoCalculoHoras), { recurso: "procesoCalculoHoras", accion: "ver" });
registrarRuta("/admin/usuarios", conCascaron(paginaAdminUsuarios), { recurso: "usuarios", accion: "ver" });
registrarRuta("/admin/roles", conCascaron(paginaAdminRoles), { recurso: "roles", accion: "ver" });
registrarRuta("/admin/parametros", conCascaron(paginaAdminParametros), { recurso: "parametros", accion: "ver" });
registrarRuta("/admin/configuracion", conCascaron(paginaAdminConfiguracion), { recurso: "configuracionGeneral", accion: "ver" });
registrarRuta("/admin/historial", conCascaron(paginaAdminHistorial), { recurso: "historial", accion: "ver" });
registrarRuta("/admin/logs", conCascaron(paginaAdminLogs), { recurso: "logs", accion: "ver" });

registrarRuta("/no-encontrado", (contenedor) => {
  contenedor.innerHTML = `<div class="flex min-h-screen items-center justify-center text-tinta-500">Página no encontrada.</div>`;
});

iniciarEnrutador(raiz);
