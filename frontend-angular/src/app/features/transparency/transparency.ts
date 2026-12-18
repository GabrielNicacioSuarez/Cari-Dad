import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { stories, CARITAS_URL } from "../../content/editorial";
@Component({
  imports: [RouterLink],
  template: `<header class="cd-page-heading">
      <p class="eyebrow">Fuentes y transparencia</p>
      <h1>Confianza con información<br /><em>que puedes comprobar.</em></h1>
      <p class="lead">
        Cari-Dad es un proyecto académico independiente. Reúne información de
        terceros y no representa al Estado ni a las organizaciones mencionadas.
      </p>
    </header>
    <div class="cd-three">
      <article class="panel">
        <h2>Donaciones directas</h2>
        <p>
          No recibimos, almacenamos ni administramos dinero. Los canales de
          aporte pertenecen a cada organización.
        </p>
      </article>
      <article class="panel">
        <h2>Fechas visibles</h2>
        <p>
          Una publicación describe lo conocido en su fecha. No equivale a una
          alerta vigente ni a cobertura completa del país.
        </p>
      </article>
      <article class="panel">
        <h2>Autoría de las imágenes</h2>
        <p>
          Las fotografías están enlazadas a la entidad que las publica. Su
          crédito y contexto se muestran junto a cada imagen.
        </p>
      </article>
    </div>
    <section class="cd-section">
      <h2>Fuentes de la selección editorial</h2>
      <p>
        Revisión editorial: 11/12/2026. Los avisos del módulo de prevención
        muestran su propio estado de consulta.
      </p>
      <div class="cd-source-list">
        @for (s of sources; track s.id) {
          <article>
            <div>
              <h3>{{ s.title }}</h3>
              <p>
                {{ s.entity }} · {{ s.date
                }}{{ s.archival ? " · Archivo" : "" }}
              </p>
            </div>
            <a [href]="s.url" target="_blank" rel="noopener noreferrer"
              >Ver fuente</a
            >
          </article>
        }
        <article>
          <div>
            <h3>Campaña ante El Niño</h3>
            <p>Cáritas del Perú · actualización visible del 04/11/2026</p>
          </div>
          <a [href]="caritas" target="_blank" rel="noopener noreferrer"
            >Ver campaña</a
          >
        </article>
      </div>
    </section>
    <section class="panel" id="uso-ia" aria-labelledby="uso-ia-title">
      <h2 id="uso-ia-title">Uso de inteligencia artificial</h2>
      <p>
        Declaramos qué partes de Cari-Dad usan IA y con qué límites. Ninguna
        respuesta de IA es una alerta oficial ni una indicación médica.
      </p>
      <ul>
        <li>
          <strong>Comunidad (modelo local Qwen3 con Ollama).</strong> Sugiere la
          categoría de un reporte, resume los reportes visibles, redacta un
          consejo según el clima y ayuda a detectar datos personales u
          ofensas. Si la IA no responde, se usan reglas automáticas. Un
          reporte dudoso queda a la espera de revisión de una persona.
        </li>
        <li>
          <strong>Reportes de incidencias.</strong> Qwen3 y bge-m3 (Ollama)
          clasifican el caso y buscan reportes parecidos. Una persona revisa
          antes de publicar o actuar.
        </li>
        <li>
          <strong>Asistente Solare.</strong> Responde preguntas y guía la
          navegación mediante un flujo en n8n. No lo uses para emergencias ni
          para decisiones médicas. No escribas datos personales.
        </li>
        <li>
          <strong>Clima.</strong> Los datos son de Open-Meteo. El texto del
          consejo lo redacta la IA a partir de esos datos.
        </li>
        <li>
          <strong>Imágenes.</strong> Las fotos marcadas como «ilustrativa
          generada con IA» no muestran hechos reales.
        </li>
        <li>
          <strong>Desarrollo.</strong> Parte del código y de las pruebas se
          escribió con apoyo de Claude (Anthropic) y fue revisado por el
          equipo.
        </li>
      </ul>
      <p>
        Los datos de avisos, clima y salud provienen de las fuentes oficiales
        citadas arriba. La IA no inventa cifras: cuando falta un dato, la
        página lo indica.
      </p>
    </section>
    <section class="panel">
      <h2>Qué está disponible en esta versión</h2>
      <p>
        Prevención integra el trabajo recibido: guías, avisos, mapas, mochila y
        salud. Sus datos sintéticos, planos históricos y cobertura piloto están
        señalados. En modo de prueba los reportes no se envían. Cuando el equipo habilita la recepción, el envío requiere confirmación y se guarda para revisión interna. La orientación
        de la página «Asistente» usa opciones predefinidas. El asistente Solare y las funciones de Comunidad usan IA, como se explica en «Uso de inteligencia artificial».
      </p>
      <p>
        La administración y la autenticación todavía no están conectadas. No
        existe un registro público para obtener permisos de administrador ni
        información administrativa real en esta entrega.
      </p>
      <a class="btn-secondary" routerLink="/">Volver al inicio</a>
    </section>`,
})
export class Transparency {
  sources = stories;
  caritas = CARITAS_URL;
}

