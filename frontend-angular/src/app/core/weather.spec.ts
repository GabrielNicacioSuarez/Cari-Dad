import { CITIES, comfortOf, conditionOf, describe as describeCode, moodOf, parseWeather, weatherUrl } from "./weather";

describe("Clima", () => {
  const trujillo = CITIES.find((c) => c.id === "trujillo")!;

  it("agrupa los códigos del servicio en condiciones", () => {
    expect(conditionOf(0)).toBe("sunny");
    expect(conditionOf(3)).toBe("cloudy");
    expect(conditionOf(63)).toBe("rain");
    expect(conditionOf(81)).toBe("rain");
    expect(conditionOf(96)).toBe("storm");
    expect(conditionOf(45)).toBe("fog");
  });

  it("elige el ambiente visual según el tiempo y la hora", () => {
    expect(moodOf(0, true)).toBe("sunny");
    expect(moodOf(0, false)).toBe("clear-night");
    expect(moodOf(61, false)).toBe("rain");
    expect(moodOf(2, true)).toBe("cloudy");
    expect(moodOf(95, true)).toBe("storm");
  });

  it("describe el tiempo en español", () => {
    expect(describeCode(0, true)).toBe("Despejado");
    expect(describeCode(0, false)).toBe("Noche despejada");
    expect(describeCode(65)).toBe("Lluvia");
  });

  it("clasifica la sensación térmica", () => {
    expect(comfortOf(5).level).toBe("cold");
    expect(comfortOf(22).level).toBe("mild");
    expect(comfortOf(29).level).toBe("warm");
    expect(comfortOf(33).level).toBe("hot");
    expect(comfortOf(40).level).toBe("extreme");
  });

  it("construye la consulta con las coordenadas y la zona horaria de Lima", () => {
    const url = weatherUrl(trujillo);
    expect(url).toContain("latitude=-8.11");
    expect(url).toContain("apparent_temperature");
    expect(url).toContain("America%2FLima");
  });

  it("interpreta la respuesta y rechaza datos incompletos", () => {
    const parsed = parseWeather(trujillo, {
      current: { temperature_2m: 24, apparent_temperature: 26.5, relative_humidity_2m: 70, precipitation: 0, weather_code: 1, wind_speed_10m: 12, is_day: 1 },
      daily: { time: ["2026-12-14"], temperature_2m_max: [27], temperature_2m_min: [19], precipitation_probability_max: [10], weather_code: [1] },
    });
    expect(parsed?.current.apparent).toBe(26.5);
    expect(parsed?.current.isDay).toBe(true);
    expect(parsed?.days[0].rainChance).toBe(10);
    expect(parseWeather(trujillo, { current: {} })).toBeNull();
    expect(parseWeather(trujillo, null)).toBeNull();
  });
});
