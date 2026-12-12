import { preventionBase, preventionLinks } from './modules';

describe('enlaces al módulo de prevención', () => {
  afterEach(() => document.head.querySelectorAll('meta[name="prevention-url"]').forEach((m) => m.remove()));

  it('usa la dirección local por defecto', () => {
    expect(preventionBase()).toBe('/prevencion');
  });

  it('toma la dirección configurada y quita la barra final', () => {
    const meta = document.createElement('meta');
    meta.name = 'prevention-url';
    meta.content = 'https://prevencion.example.pe/prevencion/';
    document.head.appendChild(meta);
    expect(preventionLinks()[0].url).toBe('https://prevencion.example.pe/prevencion/avisos');
  });
});
