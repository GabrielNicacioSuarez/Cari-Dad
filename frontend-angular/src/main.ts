import "@angular/common/locales/global/es-PE";
import { LOCALE_ID } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from "@angular/router";
import { provideHttpClient, withFetch } from "@angular/common/http";
import { App } from "./app/app";
import { routes } from "./app/app.routes";
bootstrapApplication(App, {
  providers: [
    { provide: LOCALE_ID, useValue: "es-PE" },
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({
        scrollPositionRestoration: "enabled",
        anchorScrolling: "enabled",
      }),
    ),
    provideHttpClient(withFetch()),
  ],
}).catch(console.error);
