# Informe de Arquitectura — Reconstrucción del Proyecto

## 1. Resumen ejecutivo

Se reconstruyó la herramienta completa manteniendo el 100% de la lógica de
negocio ya validada (motor de cálculo de jornadas y horas), y se reemplazó
todo lo demás: arquitectura de carpetas (ahora en español puro), sistema de
diseño (Tailwind, sin plantillas genéricas), autenticación y RBAC reales
(Google Apps Script + hash con sal), y los módulos de administración
(Usuarios, Roles y Permisos, Parámetros, Configuración General, Historial,
Logs) pedidos en el documento de requisitos.

**Cobertura de pruebas automáticas: 38/38 en verde** (22 del motor de
cálculo, 13 del backend de Apps Script simulado, 3 de utilidades del
frontend). Ver sección 4.

## 2. Arquitectura general

Navegador (SPA con Vite + Tailwind, motor de cálculo 100% en el cliente)
se comunica por HTTPS (POST JSON) con la Web App de Apps Script
(Codigo.gs y demás archivos), que a su vez lee/escribe las 4 hojas de
Google Sheets.

**Decisión central:** el cálculo de horas (potencialmente cientos de miles
de filas) ocurre **enteramente en el navegador**, igual que en la versión
estática anterior. Apps Script + Google Sheets se usa **solo** para lo que
pide el documento: Usuarios, Parámetros, Historial y Logs -- nunca para los
datos de asistencia en sí. Esto es coherente con las restricciones del
propio documento (nada de Node.js backend, nada de bases de datos
tradicionales) y evita chocar con los límites reales de Apps Script
(ejecuciones de 6 minutos, sin concurrencia real, lecturas/escrituras
masivas lentas) que sí impedirían procesar un archivo grande del lado del
servidor.

## 3. Decisiones técnicas y su justificación

- **Motor de cálculo migrado sin reescribir.** Tiene 22 pruebas automáticas
  que ya atraparon 2 bugs reales de producción. Reescribirlo arriesgaría
  regresiones sin ningún beneficio -- el documento pide explícitamente
  mantener la lógica de negocio.
- **RBAC guardado en la hoja `Parametros`** (clave `rol:*`), sin agregar
  una hoja nueva. El documento es explícito: "únicamente existirán las
  siguientes hojas" (Usuarios, Parametros, Historial, Logs). `Parametros`
  ya es un almacén clave-valor genérico, así que los roles encajan ahí sin
  violar la restricción.
- **Sesiones en `CacheService`, no en una hoja.** Apps Script no tiene
  "memoria" entre peticiones. Usar una hoja "Sesiones" habría significado
  leer/escribir Sheets en cada clic; `CacheService` es la forma rápida y
  correcta de Apps Script para datos temporales.
- **Contraseña con hash + sal por usuario (SHA-256).** Nunca en texto
  plano, tal como exige el documento. La sal (columna `Sal`, no pedida
  explícitamente pero necesaria) evita ataques de tabla precalculada --
  una mejora de seguridad real frente a un hash simple sin sal.
- **Enrutador basado en hash (`#/ruta`).** El proyecto se despliega como
  archivos 100% estáticos (Vercel/GitHub Pages/Cloudflare Pages) sin
  configuración de servidor. Con hash-routing, recargar la página en
  cualquier "ruta" siempre funciona.
- **Iconos SVG escritos a mano** en vez de la librería `lucide`. Este
  entorno de desarrollo no tuvo conexión a internet para verificar la
  instalación real del paquete. Es un cambio de una sola línea revertir
  esto más adelante si se prefiere el set completo de Lucide.
- **El motor de cálculo mantiene su patrón UMD** (no se convirtió a
  `export` de ES modules). Las páginas lo importan como "efecto
  secundario" y lo usan vía `window.X`. Es menos idiomático que ESM puro,
  pero preserva el código exacto ya probado -- ver sección 6 para el plan
  de limpieza futura.

## 4. Qué se probó, y cómo

```
node --test "pruebas/**/*.test.js"
```

- `pruebas/motor/` (22 pruebas): el motor de cálculo -- cruce de medianoche,
  jornadas diurnas/nocturnas, horas extra, incidencias, detección de fila
  de encabezado y columnas duplicadas (los 2 bugs reales encontrados antes).
- `pruebas/backend/` (13 pruebas): todo el backend de Apps Script,
  simulando `SpreadsheetApp`, `CacheService`, `PropertiesService` y
  `Utilities` en Node (sin necesitar una cuenta de Google). Cubre login,
  RBAC (un rol sin permiso no puede ejecutar la acción), activar/desactivar
  usuarios, restablecer contraseña, que `listarUsuarios` nunca exponga el
  hash ni la sal, CRUD de parámetros, y que los errores queden en Logs.
- `pruebas/frontend/` (3 pruebas): la utilidad de exportación a CSV
  (escapado de comas, comillas y saltos de línea).

## 5. Lo que NO se pudo probar en este entorno (y qué hacer)

Este entorno de desarrollo no tiene conexión a internet ni acceso a una
cuenta de Google, así que quedaron sin ejecutar realmente:

1. **La integración real con Google Sheets/Apps Script.** La lógica está
   probada a fondo simulando sus APIs (sección 4), pero el despliegue real
   solo se valida siguiendo `backend-apps-script/CONFIGURACION.md` y
   probando en tu propia cuenta.
2. **`npm install` y `npm run build` con Vite/Tailwind reales.** Los
   archivos de configuración están escritos siguiendo la documentación
   oficial de ambas herramientas, pero no se ejecutó un build real.
   Recomendación: al recibir el proyecto, correr `npm install && npm run
   dev` de inmediato y avisar si algo no compila -- dado que la lógica ya
   está probada, cualquier ajuste necesario sería de configuración de
   build, no de lógica de negocio.
3. **ExcelJS en el navegador real** (lectura/escritura del .xlsx). Misma
   situación que en la versión anterior del proyecto.

## 6. Código muerto / evitado

- No se llevó nada de las versiones anteriores basadas en `localStorage` o
  SQLite (perfiles, reglas, historial) -- todo eso ahora vive en Google
  Sheets, tal como pide este documento.
- No se agregaron dependencias no usadas. `chart.js` quedó listada en
  `package.json` porque el documento la sugiere para gráficos, pero el
  dashboard actual todavía no la usa (ver recomendaciones).

## 7. Recomendaciones para mantenimiento futuro

1. **Convertir el motor de cálculo de UMD a `export` de ES modules.**
   Cambio mecánico y de bajo riesgo (ya tiene 22 pruebas que lo cubren);
   se pospuso para no tocar código ya validado en la misma entrega que
   reconstruye todo lo demás.
2. **Agregar un gráfico al dashboard de Inicio** (con `chart.js`, ya
   incluida) -- por ejemplo, jornadas procesadas por día. Se dejó fuera de
   esta entrega para priorizar que el núcleo (auth, RBAC, CRUD) estuviera
   sólido y probado antes que el pulido visual.
3. **Paginación en Historial y Logs** si la cantidad de filas crece mucho
   (hoy traen hasta 500 registros por consulta, suficiente para el uso
   inicial).
4. **Reemplazar los iconos SVG a mano por la librería `lucide`** si se
   quiere el set completo de íconos (cambio aislado a
   `src/componentes/iconos.js`).
5. **Formulario dedicado para reglas laborales** en vez de la tabla
   genérica de Parámetros, si RR.HH. termina editando esas reglas seguido
   (hoy funciona, pero una tabla clave-valor genérica es menos cómoda que
   un formulario con etiquetas específicas como el de la versión anterior).
6. **Revisar cuotas de Apps Script** si la cantidad de usuarios/consultas
   diarias crece mucho (ver enlace en `CONFIGURACION.md`).
