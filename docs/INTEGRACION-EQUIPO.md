> Documento histórico. Las instrucciones vigentes están en [la guía de la v6.3](PANEL-V6.md). Se retiraron el registro privado y la consulta por código.

# Cari-Dad v4
Consulta [INCIDENCIAS.md](INCIDENCIAS.md) para la integración de reportes con mapa y las verificaciones de la v4. Las notas siguientes corresponden a la versión anterior y a su formulario básico.

# Integración del equipo Cari-Dad

La interfaz mantiene Angular y Spring Boot del ZIP recibido. No se sustituyó el módulo M2 por una maqueta: conserva sus componentes, API, catálogos, pruebas y límites de cobertura. Las pantallas nuevas se cargan por rutas independientes.

## Reparto de archivos

| Responsable | Archivos principales | Acuerdo de trabajo |
| --- | --- | --- |
| Diego: diseño general | `frontend-angular/src/caridad.css`, `src/app/app.html`, `src/app/features/home/` | Colores, tipografías, navegación, portada y adaptación a móviles. |
| Diego · administración | src/app/features/admin/ y Gestion*.java | Google, panel y permisos. |
| Prevención e información | `src/app/pages.ts`, `src/app/pages/`, `src/app/core/api.ts`, `backend-spring/src/main/java/pe/cibertec/prevencion/` | Conservar rutas y claves de mochila/plan; ampliar fuentes y cobertura sin eliminar etiquetas de datos de prueba. |
| Donaciones y contactos | `src/app/features/donations/`, `src/app/features/contacts/` | Añadir organizaciones solo con fuente, canal oficial y fecha de revisión. No procesar pagos en Cari-Dad. |
| Reportes e IA | src/app/features/reports/ y GestionApi.java | El envío y revisión manual están implementados. La clasificación automática queda pendiente. |
| Chatbot | `src/app/features/assistant/`, futuro paquete Java `assistant` | Sustituir opciones guiadas por el servicio aprobado. Mantener fuentes y derivación a contactos oficiales. |
| Noticias y fotografías | `src/app/content/editorial.ts`, `src/app/features/news/` | Editar contenido separado del diseño; distinguir acciones efectuadas, anuncios y archivo. |

Las rutas se coordinan en `src/app/app.routes.ts`. Cada módulo nuevo está en `features/<tema>/` y se carga con `loadComponent`; evita copiar otra cabecera o pie dentro de un módulo.

## Contratos propuestos

`src/app/core/integration-contracts.ts` contiene interfaces TypeScript para acordar los datos antes de conectar los módulos. Son propuestas, no endpoints activos.

| Módulo | Ruta sugerida | Estado |
| --- | --- | --- |
| M2 | `GET /api/v1/prevencion/...` | Ya existe; se conservan también sus alias `/api/...`. |
| Organizaciones | `GET /api/v1/organizations` | Pendiente. La selección actual es editorial. |
| Reportes | POST /api/v1/reports | Recibe title, region y detail con token CSRF. Requiere gestión configurada. |
| Chatbot | `POST /api/v1/assistant` | Pendiente. El orientador actual usa respuestas predefinidas. |
| Sesión | `/api/v1/session` | Pendiente de diseño con el equipo backend. |

El filtro HTTP original bloqueaba todos los métodos distintos de GET bajo `/api/*`. Se restringió a las rutas de prevención y sus alias para que no bloquee el futuro POST de otros módulos. Esto no habilita nuevos endpoints ni añade autenticación. Las futuras API deben incorporar sus propios controles y permisos.

## Administración privada

Consulta [la guía de gestión](ADMINISTRACION.md). La interfaz vive en features/admin, con admin.ts, panel.html y panel.css. Las publicaciones se muestran en shared/publications.ts. El servidor utiliza GestionSecurity, GestionApi y GestionStore.

## Evitar conflictos

1. Usar un repositorio compartido y una rama por módulo, por ejemplo `diseno/caridad`, `modulo/prevencion`, `modulo/reportes`.
2. Mantener el lockfile de Angular; instalar con `npm ci`. Acordar con el grupo cualquier cambio de dependencias.
3. Cada integrante edita su carpeta. Cambios en rutas, contratos, `app.html` o estilos generales se revisan juntos.
4. Antes de integrar: ejecutar `npm test` y `npm run build` dentro de `frontend-angular`, y `mvnw.cmd test` dentro de `backend-spring`.
5. Revisar en móvil y comprobar los cinco apartados de prevención después de cambios generales.

## Fuentes y fotografías

Las fotografías se cargan desde las entidades de origen, con pie y enlace de atribución; no se redistribuyen archivos fotográficos en el ZIP. Si un servidor externo falla, se muestra un mensaje con acceso a la publicación original. Requieren conexión y pueden cambiar.

La atribución no concede por sí misma una licencia de reproducción. Antes de publicar para terceros, confirmar los derechos o sustituirlas por fotografías propias/autorizadas. No se descargaron imágenes para eludir restricciones de los proveedores. No se atribuye a Cari-Dad ninguna acción de ayuda de terceros.

Las imágenes de Cáritas son archivo FEN 2017; la del MIMP corresponde a febrero de 2026; Save the Children y ACNUR conservan las fechas de sus notas recientes. Los datos no demuestran afectación en todos los departamentos. El filtro muestra explícitamente cuando no existen publicaciones para una selección.

## Qué se conservó de M2

- Preparación, avisos, mapas, mochila, salud y dengue; API de lectura, catálogos y pruebas.
- Claves `m2.mochila.v1`, `m2.plan.v1` y `m2.zone`. El tema visual usa una clave independiente `caridad.theme`.
- El service worker permanece limitado a `/prevencion/`; no almacena módulos administrativos ni futuros POST.
- Cobertura territorial INEI 2022 y piloto de Trujillo, planos históricos y dengue sintético identificados.
- Backend PostgreSQL opcional y modo snapshot sin base. El modo snapshot no prueba sincronización viva ni migraciones PostgreSQL.

La documentación original del ZIP se conserva en `docs/README-M2-ORIGINAL.md`. Sus rutas relativas y capturas describen el paquete original; la guía principal para esta integración es el README de la raíz.

## Aporte de donaciones y emergencias · 12 de diciembre de 2026

Se integraron los componentes de la rama feature-modulo-donaciones en features/donations y features/contacts. Los iconos viven en shared/ui.ts. shared/qr.ts genera las tarjetas y contiene las utilidades de geolocalización y audio. Las antiguas rutas /prevencion/donaciones y /prevencion/emergencias llevan a /donaciones y /contactos.

- Para cambiar organizaciones y puntos piloto, revisa donations.ts. Las tarjetas QR enlazan al portal de cada entidad. La calculadora usa precios ficticios. Los otros portales pueden tener programas generales o de voluntariado.
- El comparador local solo usa el celular que figura en la [campaña de Cáritas](https://www.caritas.org.pe/fenomeno-el-nino/). Antes de publicar, comprueba de nuevo el número, la vigencia y el acopio. Se excluyeron cuentas y números sin respaldo. No hay verificación bancaria.
- Para el directorio local revisa contacts.ts. Confirma cada sede, teléfono, horario y coordenadas antes de habilitar llamadas locales. Los puntos de Trujillo son de prueba. Las distancias se calculan en línea recta. Consulta [PNP](https://www.gob.pe/institucion/pnp/contacto-y-numeros-de-emergencias) y [SAMU](https://www.gob.pe/1013-solicitar-atencion-medica-en-caso-de-emergencia-samu).
- Los datos de la tarjeta SOS quedan en memoria en la pantalla y en el archivo que descargues. Usa datos ficticios. La imagen y el QR pueden revelar datos personales, médicos y coordenadas. GPS, audio y dictado dependen del navegador. Los mapas usan Google Maps y compartir la ubicación abre WhatsApp. No hay despacho de ayuda.
- En la v3 el panel reemplaza el boceto anterior, que se conserva como referencia histórica.

