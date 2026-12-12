import { Connection } from "./connection";
import { firstValueFrom } from "rxjs";
import { isValidTrackingCode } from "./tracking-code";

describe("Simulación de incidencias de Cari-Dad", () => {
  beforeEach(() => sessionStorage.removeItem("caridad.ensayo.v4"));
  afterEach(() => sessionStorage.removeItem("caridad.ensayo.v4"));
  it("comparte el estado entre pantallas sin incluir notas, descripción ni GPS en la consulta", async () => {
    const s = new Connection();
    const created = await firstValueFrom(
      s.simulate({
        description: "Descripción ficticia",
        location: { latitude: -8, longitude: -79 },
        addressReference: null,
        occurredAt: null,
      }),
    );
    expect(isValidTrackingCode(created.trackingCode)).toBe(true);
    await firstValueFrom(
      s.detail(created.reportId, {
        status: "UNDER_REVIEW",
        publicMessage: "En evaluación",
        internalNote: "Solo equipo",
        priority: null,
        category: null,
        reviewer: null,
      }),
    );
    const visible = await firstValueFrom(
      new Connection().lookup(created.trackingCode),
    );
    expect(visible.publicNote).toBe("En evaluación");
    expect(visible.status).toBe("UNDER_REVIEW");
    expect(visible).not.toHaveProperty("latitude");
    expect(visible).not.toHaveProperty("description");
    expect(JSON.stringify(visible)).not.toContain("Solo equipo");
  });
  it("permite buscar el ejemplo inicial", async () => {
    expect(
      (await firstValueFrom(new Connection().lookup("PRUEBA234567"))).status,
    ).toBe("RECEIVED");
  });
});
