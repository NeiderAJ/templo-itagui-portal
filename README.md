# Portal del Templo de Itagüí

Portal web móvil para el registro de asistencias, calendario y anuncios de la comunidad.

## Estado (3 de diciembre de 2026)

- Código frontend inicial publicado en este repositorio (rama `main`).
- Interfaz móvil, calendario, anuncios, registro y corrección de asistencias: desarrollados.
- Supabase: proyecto independiente `Templo-Itagui` con 35 integrantes, 21 actividades de diciembre y ninguna asistencia histórica importada.
- Backend: Edge Function `templo-auth` desplegada; aún sin pruebas de autenticación extremo a extremo.
- **Pendiente:** aprovisionamiento seguro de PIN, primer cambio de PIN, panel de administración, pruebas integradas y habilitación de GitHub Pages.
- **No compartir con integrantes como sistema en producción.** La aplicación todavía no puede utilizarse para ingresar con PIN.

## Estructura

- `index.html`, `styles.css`, `app.js`: frontend compilado y ejecutable en hosting estático.
- `src/app.ts`: código fuente TypeScript.
- `manifest.webmanifest`, `sw.js`, `icons/icon.svg`: recursos PWA.
- `package.json`, `tsconfig.json`, `scripts/copy-build.mjs`: herramientas de compilación.

## Desarrollo

Requiere Node.js 20+.

```bash
npm install
npm run check
npm run build
python3 -m http.server 8000
```

Abrir `http://localhost:8000`. El servicio backend debe admitir el origen local correspondiente. La aplicación incluye una demostración visual que no guarda datos reales.

## Seguridad

La URL pública del servicio Supabase que aparece en el frontend **no es una credencial**. No guardar claves de servicio, contraseñas, PIN reales ni tokens de usuarios en el repositorio.

Las tablas de PostgreSQL tienen RLS activado y el acceso directo desde clientes anónimos/autenticados está restringido. Las operaciones del portal deben pasar por los controles del servidor. La interfaz actual guarda el token de sesión localmente: se requiere revisar este diseño y realizar pruebas antes del uso real.

## Despliegue

La publicación mediante GitHub Pages queda pendiente hasta completar autenticación, seguridad y pruebas con usuarios piloto.

El Google Sheets anterior sigue funcionando de manera independiente y no se ha modificado.
