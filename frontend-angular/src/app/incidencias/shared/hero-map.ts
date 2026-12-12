import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Ilustración de la portada: un mapa de barrio con tres reportes dentro del mismo radio.
 * Explica la idea del sistema (agrupar reportes cercanos para revisarlos) sin datos inventados de personas.
 */
@Component({
  selector: 'app-hero-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="hero-map" viewBox="0 0 480 360" role="img" aria-labelledby="hm-title hm-desc">
      <title id="hm-title">Ilustración de un mapa con reportes cercanos</title>
      <desc id="hm-desc">Tres reportes de inundación dentro de un mismo radio, cerca de un río.</desc>

      <rect class="hm-bg" width="480" height="360" rx="26" />
      <g class="hm-streets">
        <path d="M0 78H480M0 150H480M0 226H480M0 304H480" />
        <path d="M86 0V360M186 0V360M300 0V360M404 0V360" />
      </g>
      <path class="hm-river" d="M-10 268C80 214 150 316 250 262S410 196 490 244" />
      <ellipse class="hm-flood" cx="302" cy="236" rx="92" ry="44" />
      <g class="hm-rain">
        <path d="M330 24l-9 26M352 18l-9 26M374 30l-9 26M396 20l-9 26M418 34l-9 26M440 24l-9 26M362 62l-9 26M388 70l-9 26M414 66l-9 26" />
      </g>
      <circle class="hm-radius" cx="302" cy="196" r="112" />
      <g class="hm-links">
        <path d="M302 196L360 244M302 196L246 238" />
      </g>
      <circle class="hm-pulse" cx="302" cy="196" r="14" />
      <g class="hm-pin hm-pin-main" transform="translate(302 196)">
        <circle r="15" />
        <circle class="hm-pin-dot" r="5" />
      </g>
      <g class="hm-pin" transform="translate(360 244)"><circle r="11" /><circle class="hm-pin-dot" r="3.5" /></g>
      <g class="hm-pin" transform="translate(246 238)"><circle r="11" /><circle class="hm-pin-dot" r="3.5" /></g>

      <g class="hm-chip" transform="translate(34 40)">
        <rect width="250" height="62" rx="16" />
        <circle class="hm-chip-dot" cx="30" cy="31" r="9" />
        <text x="52" y="28" class="hm-chip-title">Ejemplo de inundación</text>
        <text x="52" y="47" class="hm-chip-sub">3 casos ficticios cercanos</text>
      </g>
    </svg>
  `,
})
export class HeroMap {}

