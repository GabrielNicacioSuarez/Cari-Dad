import { KeyValuePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

interface Session {
  local: boolean;
  enabled: boolean;
  email: string;
  admin: boolean;
  token: string;
}

interface Source {
  entity: string;
  title: string;
  url: string;
  reviewed: string;
  period: string;
}

interface Entry {
  id: string;
  title: string;
  source: Source;
  revision: number;
  readOnly: boolean;
  [key: string]: unknown;
}

interface Field {
  key: string;
  label: string;
  type?: 'textarea' | 'date';
  options?: Record<string, string>;
  help?: string;
}

const historical: Field = { key: 'historical', label: 'Tipo de referencia', options: { true: 'Histórica', false: 'Actual' } };
const area: Field[] = [
  { key: 'scope', label: 'Ámbito descrito por la fuente', type: 'textarea' },
  { key: 'scopes', label: 'Códigos UBIGEO', help: 'Sepáralos con comas. Usa 2 dígitos para departamento, 4 para provincia o 6 para distrito.' }
];
const sections: { id: string; label: string; fields: Field[] }[] = [
  { id: 'contexto', label: 'Contexto de El Niño', fields: [
    { key: 'description', label: 'Explicación', type: 'textarea' }, area[0], historical
  ] },
  { id: 'guias', label: 'Guías de preparación y salud', fields: [
    { key: 'topic', label: 'Dónde se muestra', options: { preparacion: 'Preparación', salud: 'Salud', dengue: 'Prevención del dengue' } },
    { key: 'items', label: 'Contenido', type: 'textarea', help: 'Escribe un paso o párrafo por línea. El plan familiar mantiene tres acuerdos.' }
  ] },
  { id: 'avisos', label: 'Avisos', fields: [
    { key: 'issuer', label: 'Emisor' }, ...area,
    { key: 'issued', label: 'Fecha de emisión', type: 'date' },
    { key: 'start', label: 'Inicio de vigencia', help: 'Ejemplo para hora peruana: 2026-12-17T12:00:00-05:00' },
    { key: 'end', label: 'Fin de vigencia', help: 'Usa el mismo formato que en el inicio de vigencia.' },
    { key: 'level', label: 'Nivel', options: { 'Sin nivel': 'Sin nivel', Amarillo: 'Amarillo', Naranja: 'Naranja', Rojo: 'Rojo' } },
    historical
  ] },
  { id: 'mapas', label: 'Mapas y planos', fields: [
    { key: 'type', label: 'Tipo', options: { inundacion: 'Inundación', evacuacion: 'Evacuación' } }, ...area,
    { key: 'documentDate', label: 'Fecha del documento' }, { key: 'year', label: 'Año del documento' },
    { key: 'format', label: 'Formato', options: { PDF: 'PDF', 'Mapa web': 'Mapa web', 'Ficha oficial': 'Ficha oficial' } },
    { key: 'note', label: 'Nota sobre la cobertura o vigencia', type: 'textarea', help: 'Los planos se publican como referencias.' }
  ] },
  { id: 'mochila', label: 'Mochila', fields: [
    { key: 'category', label: 'Categoría' }, { key: 'use', label: 'Para qué sirve', type: 'textarea' },
    { key: 'where', label: 'Dónde conseguirlo' }, { key: 'tip', label: 'Consejo práctico', type: 'textarea' }
  ] },
  { id: 'cortes', label: 'Cortes de dengue', fields: [
    { key: 'year', label: 'Año epidemiológico' }, { key: 'week', label: 'Semana epidemiológica' },
    { key: 'date', label: 'Fecha de corte', type: 'date' }, { key: 'classification', label: 'Clasificación según el informe' },
    { key: 'counts', label: 'Conteos de la provincia de Trujillo', type: 'textarea',
      help: 'Una línea por distrito, por ejemplo 130101,195. Escribe 0 solo si la fuente indica cero. Omite el distrito si la fuente no publica su conteo.' }
  ] }
];

@Component({
  imports: [FormsModule, RouterLink, KeyValuePipe],
  templateUrl: './prevention-admin.html',
  styleUrl: './prevention-admin.css'
})
export class PreventionAdmin {
  private http = inject(HttpClient);
  readonly sections = sections;
  readonly sourceFields: { key: keyof Source; label: string; type: string }[] = [
    { key: 'entity', label: 'Entidad responsable', type: 'text' },
    { key: 'title', label: 'Título de la publicación', type: 'text' },
    { key: 'url', label: 'Enlace oficial HTTPS', type: 'url' },
    { key: 'period', label: 'Fecha de publicación o periodo', type: 'text' },
    { key: 'reviewed', label: 'Fecha de revisión de la fuente', type: 'date' }
  ];
  session = signal<Session | null>(null);
  section = signal(sections[0]);
  entries = signal<Entry[]>([]);
  editing = signal(false);
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  message = signal('');
  private request = 0;
  id = '';
  revision = 0;
  fields: Record<string, string> = {};
  source: Source = this.emptySource();

  publicPath() {
    const type = this.section().id;
    if (type === 'contexto') return 'preparacion';
    if (type === 'guias') return ['salud','dengue'].includes(this.fields['topic']) ? 'salud' : 'preparacion';
    return type === 'cortes' ? 'salud' : type;
  }

  constructor() {
    void this.initialize();
  }

  private async initialize() {
    try {
      const session = await firstValueFrom(this.http.get<Session>('/api/sesion'));
      this.session.set(session);
      if (session.admin) await this.load();
    } catch (error) {
      this.showError(error);
    } finally {
      this.loading.set(false);
    }
  }

  async changeSection(id: string) {
    const section = this.sections.find(section => section.id === id);
    if (!section) return;
    this.section.set(section);
    this.editing.set(false);
    this.message.set('');
    await this.load();
  }

  private async load() {
    const request = ++this.request;
    this.loading.set(true);
    this.error.set('');
    this.entries.set([]);
    try {
      const result = await firstValueFrom(this.http.get<{ rows: Entry[] }>(this.endpoint()));
      if (request === this.request) this.entries.set(result.rows);
    } catch (error) {
      if (request === this.request) this.showError(error);
    } finally {
      if (request === this.request) this.loading.set(false);
    }
  }

  open(entry?: Entry) {
    this.error.set('');
    this.message.set('');
    this.id = entry?.id ?? '';
    this.revision = entry?.revision ?? 0;
    this.fields = { title: entry?.title ?? '' };
    for (const field of this.section().fields) {
      const value = entry?.[field.key];
      this.fields[field.key] = Array.isArray(value)
        ? value.join(field.key === 'items' ? '\n' : ', ')
        : String(value ?? Object.keys(field.options ?? {})[0] ?? '');
    }
    if (entry?.id === 'dengue') this.fields['topic'] = 'dengue';
    if (Array.isArray(entry?.['rows'])) {
      this.fields['counts'] = entry['rows'].filter(row => row.cases != null)
        .map(row => row.ubigeo + ',' + row.cases).join('\n');
    }
    this.source = { ...this.emptySource(), ...entry?.source };
    this.editing.set(true);
    setTimeout(() => document.getElementById('prevention-draft-title')?.focus());
  }

  fixedTopic(field: Field) {
    return field.key === 'topic' && ['antes', 'durante', 'despues', 'plan', 'dengue'].includes(this.id);
  }

  async save() {
    const token = this.session()?.token;
    if (!token || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.http.post(this.endpoint(), {
        id: this.id, revision: this.revision, fields: this.fields, source: this.source
      }, { headers: { 'X-CSRF-TOKEN': token } }));
      this.editing.set(false);
      this.message.set('Ficha publicada.');
      try { localStorage.setItem('caridad.prevencion', this.section().id + ':' + Date.now()); }
      catch { /* La ficha ya está publicada, aunque el navegador bloquee el almacenamiento. */ }
      await this.load();
    } catch (error) {
      this.showError(error);
    } finally {
      this.saving.set(false);
    }
  }

  private endpoint() {
    return '/api/gestion/prevencion/' + this.section().id;
  }

  private emptySource(): Source {
    return { entity: '', title: '', url: '', period: '', reviewed: '' };
  }

  private showError(error: unknown) {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.error ?? (error.status === 401 || error.status === 403
        ? 'Vuelve a iniciar sesión con una cuenta administradora.'
        : 'Hubo un problema al conectar con Prevención. Inténtalo de nuevo.');
      this.error.set(message);
    }
  }
}
