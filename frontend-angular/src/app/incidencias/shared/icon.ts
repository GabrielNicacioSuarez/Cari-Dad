import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

function circle(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
}

/** Íconos de trazo (24×24). Se dibujan como SVG para verse igual en todos los sistemas. */
const ICONS = {
  plus: ['M12 5v14M5 12h14'],
  search: [circle(11, 11, 7), 'M20 20l-3.5-3.5'],
  moon: ['M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'],
  sun: [circle(12, 12, 4), 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'],
  locate: [circle(12, 12, 7), circle(12, 12, 2), 'M12 2v3M12 19v3M2 12h3M19 12h3'],
  pin: ['M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z', circle(12, 9.5, 2.5)],
  sparkles: ['M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z', 'M19 15v4M17 17h4'],
  shield: ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', 'M9 12l2 2 4-4'],
  info: [circle(12, 12, 9), 'M12 11v5M12 8h.01'],
  arrowRight: ['M5 12h14M13 6l6 6-6 6'],
  arrowDown: ['M12 5v14M6 13l6 6 6-6'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  alert: ['M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', 'M12 9v4M12 17h.01'],
  refresh: ['M20 11a8 8 0 0 0-14.9-3M4 5v3.5h3.5', 'M4 13a8 8 0 0 0 14.9 3M20 19v-3.5h-3.5'],
  lock: ['M5 11h14v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z', 'M8 11V8a4 4 0 0 1 8 0v3'],
  copy: ['M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1z', 'M5 15V5a1 1 0 0 1 1-1h10'],
  link: ['M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1', 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'],
  clock: [circle(12, 12, 9), 'M12 7v5l3 2'],
  file: ['M7 3h8l4 4v14H7z', 'M15 3v4h4M10 13h6M10 17h6'],
  phone: ['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z'],
  cloudRain: ['M7 15a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 8.5 3.25 3.25 0 0 1 17.5 15H7z', 'M8 18l-1 3M12 18l-1 3M16 18l-1 3'],
  trash: ['M4 7h16M10 11v6M14 11v6', 'M6 7l1 13h10l1-13M9 7V4h6v3'],
  external: ['M14 4h6v6M20 4l-9 9', 'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'],
} as const;

export type IconName = keyof typeof ICONS;

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg
    class="icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    @for (d of paths(); track $index) {
      <path [attr.d]="d" />
    }
  </svg>`,
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly paths = computed<readonly string[]>(() => ICONS[this.name()]);
}
