import { inject } from "@angular/core";
import { Router } from "@angular/router";
async function adminOnly() {
  const router = inject(Router);
  try {
    const s = await (await fetch("/api/sesion", { cache: "no-store" })).json();
    if (s.admin) return true;
  } catch {}
  return router.parseUrl("/admin");
}
import { resolveConnection } from "./incidencias/core/connection";
import { Routes } from "@angular/router";
// Entradas independientes para que cada integrante conserve su módulo.
export const routes: Routes = [
  {
    path: "prevencion/donaciones",
    redirectTo: "donaciones",
    pathMatch: "full",
  },
  {
    path: "prevencion/emergencias",
    redirectTo: "contactos",
    pathMatch: "full",
  },
  {
    path: "",
    pathMatch: "full",
    loadComponent: () => import("./features/home/home").then((m) => m.Home),
    title: "Cari-Dad · Ayuda y prevención en Perú",
  },
  {
    path: "prevencion",
    redirectTo: "prevencion/preparacion",
    pathMatch: "full",
  },
  {
    path: "prevencion/preparacion",
    loadComponent: () => import("./pages").then((m) => m.Preparation),
    title: "Preparación familiar · Cari-Dad",
  },
  {
    path: "prevencion/avisos",
    loadComponent: () => import("./pages").then((m) => m.Alerts),
    title: "Avisos oficiales · Cari-Dad",
  },
  {
    path: "prevencion/mapas",
    loadComponent: () => import("./pages").then((m) => m.Maps),
    title: "Mapas y planos · Cari-Dad",
  },
  {
    path: "prevencion/mochila",
    loadComponent: () => import("./pages").then((m) => m.Backpack),
    title: "Mochila de emergencia · Cari-Dad",
  },
  {
    path: "prevencion/salud",
    loadComponent: () => import("./pages").then((m) => m.Health),
    title: "Salud y dengue · Cari-Dad",
  },
  {
    path: "donaciones",
    loadComponent: () =>
      import("./features/donations/donations").then((m) => m.Donations),
    title: "Cómo ayudar · Cari-Dad",
  },
  {
    path: "contactos",
    loadComponent: () =>
      import("./features/contacts/contacts").then((m) => m.Contacts),
    title: "Contactos · Cari-Dad",
  },
  {
    path: "comunidad",
    loadComponent: () =>
      import("./features/community/community").then((m) => m.Community),
    title: "Comunidad · Cari-Dad",
  },
  {
    path: "prevencion/evacuacion",
    loadComponent: () =>
      import("./features/evacuation/evacuation").then((m) => m.Evacuation),
    title: "Evacuación y puntos de ayuda · Cari-Dad",
  },
  {
    path: "clima",
    loadComponent: () =>
      import("./features/weather/weather").then((m) => m.Weather),
    title: "Clima y sensación térmica · Cari-Dad",
  },
  {
    path: "actualidad",
    loadComponent: () => import("./features/news/news").then((m) => m.News),
    title: "Ayuda en regiones · Cari-Dad",
  },
  {
    path: "reportes/basico",
    loadComponent: () =>
      import("./features/reports/reports").then((m) => m.Reports),
    title: "Reportes · Cari-Dad",
  },
  {
    path: "asistente",
    loadComponent: () =>
      import("./features/assistant/assistant").then((m) => m.Assistant),
    title: "Solare · Asistente ciudadano · Cari-Dad",
  },
  {
    path: "transparencia",
    loadComponent: () =>
      import("./features/transparency/transparency").then(
        (m) => m.Transparency,
      ),
    title: "Fuentes y transparencia · Cari-Dad",
  },
  {
    path: "alertas",
    loadComponent: () =>
      import("./pages/personal-alerts").then((m) => m.PersonalAlerts),
    title: "Alertas para tu zona · Cari-Dad",
  },
  {
    path: "gestion/alertas-emergencia",
    canActivate: [adminOnly],
    loadComponent: () =>
      import("./features/admin/emergency-alerts-admin").then(
        (m) => m.EmergencyAlertsAdmin,
      ),
    title: "Emergencias · Cari-Dad",
  },
  {
    path: "gestion/prevencion",
    canActivate: [adminOnly],
    loadComponent: () =>
      import("./features/admin/prevention-admin").then(
        (m) => m.PreventionAdmin,
      ),
    title: "Editar Prevención · Cari-Dad",
  },
  {
    path: "gestion",
    redirectTo: "admin",
    pathMatch: "full",
  },
  {
    path: "admin/comunidad",
    canActivate: [adminOnly],
    loadComponent: () =>
      import("./features/community/community").then((m) => m.Community),
    title: "Moderación · Cari-Dad",
  },
  {
    path: "admin",
    loadComponent: () => import("./features/admin/admin").then((m) => m.Admin),
    title: "Acceso del equipo · Cari-Dad",
  },
  {
    path: "reportes",
    redirectTo: "comunidad",
    pathMatch: "full",
  },
  {
    path: "incidencia",
    title: "Reportar incidencia · Cari-Dad",
    canActivate: [() => resolveConnection(false)],
    loadComponent: () =>
      import("./incidencias/features/citizen-report/report-page").then(
        (m) => m.ReportPage,
      ),
  },
  {
    path: "seguimiento",
    title: "Seguir reporte · Cari-Dad",
    canActivate: [() => resolveConnection(false)],
    loadComponent: () =>
      import("./incidencias/features/tracking/tracking-page").then(
        (m) => m.TrackingPage,
      ),
  },
  {
    path: "seguimiento/:code",
    title: "Seguir reporte · Cari-Dad",
    canActivate: [() => resolveConnection(false)],
    loadComponent: () =>
      import("./incidencias/features/tracking/tracking-page").then(
        (m) => m.TrackingPage,
      ),
  },
  {
    path: "gestion/incidencias",
    title: "Revisar incidencias · Cari-Dad",
    canActivate: [adminOnly, () => resolveConnection(true)],
    loadComponent: () =>
      import("./incidencias/features/admin/admin-page").then(
        (m) => m.AdminPage,
      ),
  },
  { path: "panel", redirectTo: "gestion/incidencias", pathMatch: "full" },
  { path: "**", redirectTo: "" },
];
