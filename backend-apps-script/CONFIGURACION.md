# Cómo crear el backend (Google Sheets + Apps Script)

## Paso 1: Crear la hoja de cálculo

1. Ve a https://sheets.google.com → **Hoja de cálculo en blanco**.
2. Nómbrala, por ejemplo, "BD Asistencia RR.HH.".
3. Crea 4 pestañas (hojas) con **estos nombres exactos** (mayúsculas/minúsculas importan):
   `Usuarios`, `Parametros`, `Historial`, `Logs`.
4. En la primera fila de cada una, escribe estos encabezados exactos (una columna por celda):

   **Usuarios**: `Usuario` `HashPassword` `Sal` `Nombre` `Correo` `Estado` `Rol` `FechaCreacion`

   **Parametros**: `Clave` `Valor` `Descripcion` `FechaActualizacion` `ActualizadoPor`

   **Historial**: `Usuario` `Fecha` `Hora` `Modulo` `Accion` `Descripcion`

   **Logs**: `Fecha` `Hora` `Usuario` `Error` `Archivo` `Descripcion` `StackTrace`

5. Copia el **ID de la hoja** de la URL: `https://docs.google.com/spreadsheets/d/`**`ESTE_ES_EL_ID`**`/edit`.

## Paso 2: Crear el proyecto de Apps Script

1. En la misma hoja: **Extensiones → Apps Script**. Se abre un editor nuevo.
2. Borra el contenido del archivo `Codigo.gs` que trae por defecto.
3. Por cada archivo dentro de la carpeta `backend-apps-script/` de este proyecto
   (`Codigo.gs`, `Utilidades.gs`, `Autenticacion.gs`, `Usuarios.gs`, `Roles.gs`,
   `Permisos.gs`, `Parametros.gs`, `Historial.gs`, `Logs.gs`):
   - Crea un archivo con ese mismo nombre en el editor de Apps Script
     (ícono "+" → Script).
   - Copia y pega el contenido correspondiente.
4. **Configurar el ID de la hoja**: ⚙️ **Configuración del proyecto** (ícono de
   engranaje, panel izquierdo) → **Propiedades del script** → **Agregar
   propiedad de script**:
   - Propiedad: `ID_HOJA_CALCULO`
   - Valor: el ID que copiaste en el Paso 1.

## Paso 3: Publicar como Web App

1. Arriba a la derecha: **Implementar → Nueva implementación**.
2. Tipo: **Aplicación web**.
3. Configuración:
   - **Ejecutar como**: Yo (tu cuenta) — así el script accede a la hoja con tus
     permisos, sin pedirle permisos a cada persona que use la app.
   - **Quién tiene acceso**: **Cualquier usuario** (necesario para que el
     frontend, que corre en el navegador de otra persona, pueda llamarlo).
4. **Implementar**. Google te va a pedir autorizar permisos la primera vez
   (es tu propio script pidiendo acceso a tu propia hoja — es seguro
   aceptar).
5. Copia la **URL de la aplicación web** que te entrega (termina en `/exec`).

## Paso 4: Conectar el frontend

Pega esa URL en `src/configuracion/entorno.js` (`URL_API_BACKEND`) antes de
compilar el proyecto — ver `documentacion/INFORME_ARQUITECTURA.md`.

## Paso 5: Crear el primer usuario

Abre la app ya desplegada: como todavía no hay ningún usuario en la hoja
`Usuarios`, te va a mostrar la pantalla de configuración inicial para crear
la primera cuenta (queda con el rol "Administrador" automáticamente, con
todos los permisos).

---

### Nota sobre límites de Apps Script a tener en cuenta

- Cada ejecución del backend tiene un límite de 6 minutos (cuenta gratuita
  de Google) — de sobra para login/CRUD, pero por diseño el cálculo pesado
  de horas **nunca pasa por aquí**: ocurre en el navegador (ver
  `INFORME_ARQUITECTURA.md`).
- Cuentas gratuitas de Google tienen cuotas diarias de ejecuciones de Apps
  Script (normalmente generosas para uso interno de una empresa, pero
  revisa https://developers.google.com/apps-script/guides/services/quotas
  si el equipo crece mucho).
