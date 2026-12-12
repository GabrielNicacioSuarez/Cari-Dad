# Integración con el módulo de prevención

Meteoro IA (reportes) y el módulo de prevención de Thifany (`prevencion-peru-angular-spring`) son aplicaciones separadas que se enlazan entre sí.

| Desde | Hacia | Cómo se configura |
|---|---|---|
| Meteoro IA (menú, pie y pantalla de reporte enviado) | Avisos, mochila y mapas de prevención | `<meta name="prevention-url">` en `frontend-angular/src/index.html` (por defecto `http://localhost:3000/prevencion`) |
| Prevención (botón «Reportar incidencia») | Meteoro IA | Variable `M4_URL` del backend de prevención, por ejemplo `http://localhost:4200` |

Al desplegar, cambia ambas direcciones por las públicas. Las dos aplicaciones corren en puertos distintos (4200/8080 y 3000), así que no se pisan.

**Pendiente de verificar antes de publicar:** la pestaña de Donaciones de la rama `feature/modulo-donaciones` trae números de cuenta y de Yape escritos a mano. No se enlaza desde Meteoro IA hasta confirmar cada número con la fuente oficial de la institución.
