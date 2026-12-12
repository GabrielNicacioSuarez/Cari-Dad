import { clearRecent, loadRecent, rememberReport } from './recent-reports';

describe('recent-reports', () => {
  beforeEach(() => clearRecent());

  it('guarda primero el reporte más nuevo y no repite códigos', () => {
    rememberReport({ code: '54LH3MJBGD6S', createdAt: '2026-12-09T20:00:00Z', category: 'FLOODING' });
    rememberReport({ code: '6F5YXLJ7JVB9', createdAt: '2026-12-09T21:00:00Z', category: null });
    rememberReport({ code: '54LH3MJBGD6S', createdAt: '2026-12-09T22:00:00Z', category: 'FLOODING' });

    expect(loadRecent().map((r) => r.code)).toEqual(['54LH3MJBGD6S', '6F5YXLJ7JVB9']);
  });

  it('guarda como máximo 5 reportes', () => {
    const codes = ['AAAAAAAAAAAA', 'BBBBBBBBBBBB', 'CCCCCCCCCCCC', 'DDDDDDDDDDDD', 'EEEEEEEEEEEE', 'FFFFFFFFFFFF'];
    codes.forEach((code) => rememberReport({ code, createdAt: '2026-12-09T20:00:00Z', category: null }));

    expect(loadRecent()).toHaveLength(5);
    expect(loadRecent()[0].code).toBe('FFFFFFFFFFFF');
  });

  it('ignora datos corruptos o con códigos inválidos', () => {
    sessionStorage.setItem('caridad.recent-reports.v1', '[{"code":"<script>","createdAt":"x"},5,null]');
    expect(loadRecent()).toEqual([]);
    sessionStorage.setItem('caridad.recent-reports.v1', 'no es json');
    expect(loadRecent()).toEqual([]);
  });

  it('clearRecent borra la lista', () => {
    rememberReport({ code: '54LH3MJBGD6S', createdAt: '2026-12-09T20:00:00Z', category: null });
    clearRecent();
    expect(loadRecent()).toEqual([]);
  });
});
