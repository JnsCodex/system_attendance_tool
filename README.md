# Asistencia RR.HH. — v2 (Vite + Tailwind + Google Apps Script)

Reconstrucción completa del proyecto. Ver `documentacion/INFORME_ARQUITECTURA.md`
para las decisiones técnicas y justificaciones.

## Primeros pasos

### 1. Backend (una sola vez)

Sigue `backend-apps-script/CONFIGURACION.md` paso a paso: crear la hoja de
Google Sheets, pegar los archivos `.gs`, publicar como Web App, y copiar la
URL resultante.

### 2. Frontend

```
npm install
```

Pega la URL del backend en `src/configuracion/entorno.js` (`URL_API_BACKEND`).

```
npm run dev       # servidor de desarrollo
npm run build     # genera dist/ para publicar
npm run pruebas   # corre las 38 pruebas automáticas
```

### 3. Desplegar

`dist/` (generado por `npm run build`) son archivos estáticos puros:
subirlos a Vercel, GitHub Pages o Cloudflare Pages tal cual, sin
configuración especial de servidor.

## Estructura

Ver el árbol de carpetas comentado en `documentacion/INFORME_ARQUITECTURA.md`.
En resumen: `src/recursos/scripts/` es el motor de cálculo (probado con 22
tests), `src/servicios/` habla con el backend de Apps Script, `src/paginas/`
son las pantallas, `src/componentes/` son piezas de interfaz reutilizables,
y `backend-apps-script/` es todo el código que va dentro de Google Apps
Script.

## Pruebas

```
node --test "pruebas/**/*.test.js"
```

38 pruebas: motor de cálculo, backend de Apps Script (simulado), y
utilidades del frontend. Ver `documentacion/INFORME_ARQUITECTURA.md`
sección 5 para lo que NO se pudo probar en este entorno de desarrollo
(integración real con Google, build real de Vite) y qué hacer al respecto.
