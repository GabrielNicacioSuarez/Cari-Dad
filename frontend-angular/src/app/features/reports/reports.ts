import { Component, signal } from "@angular/core";
import { FormsModule, NgForm } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { departments } from "../../content/editorial";
@Component({
  imports: [FormsModule, RouterLink],
  templateUrl: "./reports.html",
})
export class Reports {
  token = signal("");
  sending = signal(false);
  result = signal("");
  sent = signal(false);
  constructor() {
    fetch("/api/sesion", { cache: "no-store" })
      .then((r) => r.json())
      .then((s) => {
        if (s.enabled) this.token.set(s.token);
      })
      .catch(() => {});
  }
  async submit() {
    if (
      !this.token() ||
      !this.preview() ||
      !this.acknowledged ||
      this.sending() ||
      this.sent()
    )
      return;
    this.sending.set(true);
    try {
      const r = await fetch("/api/v1/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": this.token(),
        },
        body: JSON.stringify({
          title: this.kind,
          region: this.region,
          detail: this.district.trim() + " · " + this.description.trim(),
        }),
      });
      if (!r.ok) throw Error();
      const response = await r.json();
      this.sent.set(true);
      this.result.set("Recibido para revisión. Código " + response.id);
    } catch {
      this.result.set(
        "No se pudo confirmar el envío. Revisa tu conexión y recarga la página.",
      );
    } finally {
      this.sending.set(false);
    }
  }
  departments = departments;
  preview = signal(false);
  region = "";
  district = "";
  kind = "";
  description = "";
  acknowledged = false;
  prepare(form: NgForm) {
    this.result.set("");
    this.sent.set(false);
    if (form.valid && this.acknowledged) this.preview.set(true);
  }
}
