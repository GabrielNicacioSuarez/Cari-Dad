# Cari-Dad 6.1 · Navegación y contraste

La barra pública se mantiene visible al desplazarse, se compacta y muestra un indicador deslizante al pasar el cursor o recorrer las opciones con el teclado. En pantallas pequeñas abre un menú en dos columnas. Escape o un toque fuera del menú lo cierran. Se respetan las preferencias de movimiento y transparencia reducidos.

Se conservan los tonos y la tipografía de la v6. Se corrigió el contraste de la guía de donaciones en Inicio y de los accesos del resumen privado.

## Integración en GitHub

Antes de copiar archivos, descarga los cambios recientes del equipo y crea una rama desde la versión actual. Si el repositorio ya contiene Cari-Dad v6, los cambios funcionales de esta revisión se limitan a estos archivos.

- frontend-angular/angular.json
- frontend-angular/src/app/app.html
- frontend-angular/src/app/app.ts
- frontend-angular/src/app/shared/glass-nav.ts
- frontend-angular/src/navegacion.css

También se actualizaron README.md y docs/PANEL-V6.md junto a esta guía. Si tus compañeros modificaron alguno de esos archivos, combina las diferencias en VS Code y conserva sus aportes. Si el repositorio todavía es anterior a v6, compara el proyecto completo, incluidos el servidor y la base de datos.

Revisa el resultado con git status y git diff. Sube el código editable en su estructura original. Excluye el ZIP de demostración, archivos de datos locales, credenciales, carpetas de dependencias y compilaciones.

## Administración

La dirección privada es /admin. Las acciones del resumen llevan a moderación, incidencias y portada. El menú organiza los nueve módulos y el historial. La guía PANEL-V6.md describe qué cambia cada módulo. Esta entrega conserva el modelo de acceso de v6. Las ediciones realizadas desde la demo quedan en la base local de esa copia y no viajan con GitHub.
