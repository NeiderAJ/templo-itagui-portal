# Portal del Templo de Itagüí — primera versión móvil

Portal PWA con interfaz accesible en español. Proyecto independiente de QuIzA y de Google Sheets.

## Arquitectura

- **Frontend**: TypeScript compilado a JavaScript estándar, HTML/CSS sin dependencias de interfaz, compatible con GitHub Pages.
- **Backend**: Supabase Edge Function `templo-auth`.
- **Datos**: PostgreSQL en proyecto `Templo-Itagui` (RLS habilitado; las tablas no se exponen directamente).
- **Autenticación**: nombre + PIN personal de 4 dígitos; las credenciales aún deben asignarse mediante un procedimiento administrativo protegido.

La URL del backend en `src/app.ts` es pública, **no es una clave secreta**. Nunca subir claves `service_role`, contraseñas de base de datos ni PIN en texto plano al repositorio.

## Estado de implementación

- [x] Inicio de sesión visual, selección de nombres, validación de sesión y cierre de sesión.
- [x] Calendario de actividades.
- [x] Anuncios (si existen anuncios publicados).
- [x] Registro y corrección individual de asistencias.
- [x] PWA y diseño adaptable a celulares.
- [ ] Asignación segura de PIN inicial y primer cambio obligatorio.
- [ ] Alta del administrador del Comité y panel administrativo.
- [ ] Prueba extremo a extremo con PIN real.
- [ ] Configuración de GitHub Pages y piloto con miembros reales.

**No publicar el enlace para el grupo antes de completar los puntos pendientes.**

## Desarrollo local

Requiere Node 20+ y TypeScript 5.8.3 (versión fijada):

```bash
npm install
npm run check
npm run build
python3 -m http.server 8000
```

Abrir `http://localhost:8000/` (el navegador solo enviará solicitudes a Supabase si se añade `http://localhost:8000` en orígenes CORS permitidos). Para simular la interfaz sin acceso al backend, puede usarse la vista de demostración.

## Publicación cuando el repositorio exista

1. Crear repositorio público `templo-itagui-portal` en GitHub, sin README automático; el código no contiene datos privados.
2. Subir **el contenido** de esta carpeta (no el ZIP como archivo). Con Git:

   ```bash
   git init
   git add .
   git commit -m "Primera versión del portal móvil"
   git branch -M main
   git remote add origin https://github.com/NeiderAJ/templo-itagui-portal.git
   git push -u origin main
   ```

3. Ir a Settings → Pages → Build and deployment → Deploy from a branch → `main` → `/ (root)` → Save.
4. El sitio estará en `https://neideraj.github.io/templo-itagui-portal/`, cuando Pages confirme la publicación. No considerar la URL activa antes de comprobarla.
5. Probar en ventana de incógnito y en celular. Aun publicado, el registro no funcionará hasta asignar PIN.

## Seguridad y privacidad

La lista de nombres está disponible para quienes abran el formulario de ingreso. El token de sesión se guarda en el almacenamiento local del navegador; protege el dispositivo con bloqueo de pantalla. El servicio de backend controla la pertenencia de cada asistencia al integrante autenticado. Los datos de actividad no se muestran sin iniciar sesión. Los miembros no tienen acceso directo a las tablas de PostgreSQL.

La sección administrativa será independiente, con acceso reforzado y roles verificados en servidor. No habrá PIN inicial universal ni asignación desde el navegador sin autorización.

La versión actual del backend aún no dispone de un procedimiento seguro de alta o cambio de PIN. El portal es un prototipo funcional de interfaz y conexión, **no** un despliegue listo para miembros.

## Diciembre 2026

La base contiene 35 integrantes y 21 entradas del cronograma; 16 actividades contabilizables y ninguna asistencia importada de octubre o noviembre. Se debe verificar el cronograma final antes del lanzamiento, y el Comité confirmará cuáles actividades sí se realizaron.