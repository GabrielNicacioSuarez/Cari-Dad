import { HttpErrorResponse } from '@angular/common/http';
import { adminMessage } from './admin-api.service';

describe('adminMessage', () => {
  it('explica sesión vencida', () => {
    expect(adminMessage(new HttpErrorResponse({ status: 401 }))).toContain('sesión');
  });

  it('avisa cuando el panel está deshabilitado en el servidor', () => {
    expect(adminMessage(new HttpErrorResponse({ status: 503 }))).toContain('Servicio');
  });

  it('muestra el mensaje del backend en errores de validación', () => {
    const error = new HttpErrorResponse({ status: 400, error: { message: 'Escribe un mensaje para el ciudadano' } });
    expect(adminMessage(error)).toContain('mensaje');
  });
});
