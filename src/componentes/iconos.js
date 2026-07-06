/**
 * Iconos SVG en línea, estilo "trazo" (como Lucide). Se optó por incrustar
 * un set pequeño a mano, en vez de depender de la librería `lucide` vía
 * npm, porque este entorno de desarrollo no tenía conexión a internet para
 * verificar la instalación real del paquete. Si más adelante quieres el set
 * completo de Lucide, `npm install lucide` y reemplazar estas funciones por
 * `lucide.createIcons()` es un cambio aislado a este único archivo.
 */
const trazo = (contenido) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5">${contenido}</svg>`;

export const Iconos = {
  inicio: trazo('<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v9h14v-9"/>'),
  reloj: trazo('<circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/>'),
  usuarios: trazo('<circle cx="9" cy="8" r="3.2"/><path d="M2.5 19c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5"/><path d="M16 8.2c1.4.3 2.5 1.4 2.5 2.8 0 1.3-.9 2.4-2.1 2.7"/><path d="M15 13.7c2.6.4 4.5 2.2 4.5 4.3"/>'),
  escudo: trazo('<path d="M12 3.5 5 6v5.5c0 4.5 3 7.3 7 9 4-1.7 7-4.5 7-9V6z"/>'),
  ajustes: trazo('<circle cx="12" cy="12" r="3"/><path d="M19.4 13.5a7.9 7.9 0 0 0 0-3l1.9-1.4-2-3.4-2.2.7a7.7 7.7 0 0 0-2.6-1.5L14 2h-4l-.5 2.4a7.7 7.7 0 0 0-2.6 1.5l-2.2-.7-2 3.4L4.6 10a7.9 7.9 0 0 0 0 3l-1.9 1.5 2 3.4 2.2-.7c.8.7 1.7 1.2 2.6 1.5L10 22h4l.5-2.4c1-.3 1.9-.8 2.6-1.5l2.2.7 2-3.4z"/>'),
  reglas: trazo('<path d="M4 5h16"/><path d="M4 12h10"/><path d="M4 19h16"/><circle cx="17" cy="12" r="2"/>'),
  historial: trazo('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v4h4"/><path d="M12 8v4.5l3 2"/>'),
  alerta: trazo('<path d="M12 3 2 20h20z"/><path d="M12 10v4"/><path d="M12 17h.01"/>'),
  flechaIzquierda: trazo('<path d="M15 5 8 12l7 7"/>'),
  flechaDerecha: trazo('<path d="M9 5l7 7-7 7"/>'),
  salir: trazo('<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4"/><path d="M15 16l4-4-4-4"/><path d="M19 12H9"/>'),
  subir: trazo('<path d="M12 16V4"/><path d="M6 10l6-6 6 6"/><path d="M4 20h16"/>'),
  descargar: trazo('<path d="M12 4v12"/><path d="M6 12l6 6 6-6"/><path d="M4 20h16"/>'),
  masCirculo: trazo('<circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8 12h8"/>'),
  editar: trazo('<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z"/>'),
  papelera: trazo('<path d="M4 7h16"/><path d="M6 7v13a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7"/><path d="M9 7V4h6v3"/>'),
};
