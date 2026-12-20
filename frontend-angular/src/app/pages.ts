import {Component,computed,effect,inject,signal} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {takeUntilDestroyed,toObservable} from '@angular/core/rxjs-interop';
import {filter, fromEvent, merge, exhaustMap, startWith, switchMap, timer} from 'rxjs';
import {Api,Item,Marks,ZoneStore,limaDate,slot} from './core/api';
import {forecastHighlights} from './core/alert-forecast';
import {DataState,Empty,Icon,Notice,SourceBlock} from './shared/ui';
import {DENGUE_CASE_BANDS, GeoMap} from './shared/geo-map';
import {ZonePicker} from './shared/zone-picker';
function published(section: string) {
  return fromEvent<StorageEvent>(window, 'storage').pipe(
    filter(e => e.key === 'caridad.prevencion' && !!e.newValue?.startsWith(section + ':'))
  );
}
function watchSheet(api: Api, target: ReturnType<typeof slot>, section: string) {
  published(section).pipe(startWith(null), takeUntilDestroyed()).subscribe(() => api.load(target, section));
}
const UI=[CommonModule,FormsModule,RouterLink,DataState,Empty,Icon,Notice,SourceBlock];

@Component({selector:'app-preparation',imports:UI,templateUrl:'./pages/preparation.html'})
export class Preparation {
  api=inject(Api);marks=inject(Marks);guides=slot();context=slot();stage=signal('antes');
  rainGuide=computed(()=>this.guides().rows.find(x=>x.id==='antes'));
  guide=computed(()=>this.guides().rows.find(x=>x.id===this.stage()));plan=computed(()=>this.guides().rows.find(x=>x.id==='plan'));ctx=computed(()=>this.context().rows.find(row=>row.id==='enfen-01-2025'));
  extraContext=computed(()=>this.context().rows.filter(row=>row.id!=='enfen-01-2025'));
  extraGuides=computed(()=>this.guides().rows.filter(row=>row['topic']==='preparacion' &&
    !['antes','durante','despues','plan'].includes(row.id)));
  count=computed(()=>[0,1,2].filter(i=>this.marks.plan()['agreement-'+i]).length);
  constructor(){watchSheet(this.api,this.guides,'guias');watchSheet(this.api,this.context,'contexto')}
  goPlan(){const plan=document.getElementById('family-plan');plan?.focus({preventScroll:true});plan?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
}
interface AlertForecastDay { date: string; label: string; description: string }

@Component({selector:'app-alerts',imports:[...UI,ZonePicker],templateUrl:'./pages/alerts.html'})
export class Alerts {
  readonly api = inject(Api);
  readonly zone = inject(ZoneStore);
  readonly data = slot();
  readonly date = limaDate;
  readonly enfen = slot();
  readonly demoNotices = computed(() => this.data()['sync']?.state === 'demo');
  readonly enfenDemo = computed(() => this.enfen()['state'] === 'demo');
  readonly enfenUnverified = computed(() => this.enfen().cached || this.enfen()['state'] !== 'success');
  private readonly areaCode = computed(() => this.zone.zone().prov || this.zone.zone().dep);
  readonly current = computed(() => this.data().rows.filter(a => !a['historical'] &&
    (this.demoNotices() || ['Vigente', 'Próximo'].includes(a['status'])))
    .sort((a, b) => String(b['issued'] ?? '').localeCompare(String(a['issued'] ?? '')) ||
      Number(b['number'] ?? 0) - Number(a['number'] ?? 0))
    .slice(0, 6));
  private readonly forecastDate = new Intl.DateTimeFormat('sv-SE', {timeZone: 'America/Lima'});
  readonly forecasts = computed(() => {
    const today = this.forecastDate.format(new Date());
    return new Map(this.current().map(alert => {
      const days: AlertForecastDay[] = alert['forecastDays'] ?? [];
      const featured = days.filter(day => day.date && day.date >= today)
        .sort((first, second) => first.date.localeCompare(second.date))[0];
      const text = featured?.description ?? (alert['forecastOverview'] || '');
      return [alert.id, {featured, days, ...forecastHighlights(text)}] as const;
    }));
  });

  constructor() {
    toObservable(this.areaCode).pipe(
      switchMap(ubigeo => {
        const path = 'avisos?' + new URLSearchParams({ubigeo});
        return merge(timer(0, 60_000), published('avisos')).pipe(
          exhaustMap(() => this.api.request(path).catch(() => ({
            ...this.data(), loading: false, error: 'No se pudo consultar la API. Revisa tu conexión.'
          }))),
          startWith({rows: [], loading: true})
        );
      }),
      takeUntilDestroyed()
    ).subscribe(data => this.data.set(data));
    timer(0, 60_000).pipe(
      exhaustMap(() => this.api.request('enfen').catch(() => ({...this.enfen(), loading: false, state: 'error'}))),
      takeUntilDestroyed()
    ).subscribe(data => this.enfen.set(data));
  }

  scopeSummary(alert: Item) {
    const zone = this.zone.zone();
    if (zone.prov && zone.provName) return 'Incluye sectores de la provincia de ' + zone.provName + '.';
    if (zone.dep && zone.depName) return 'Incluye sectores de ' + zone.depName + '.';
    const provinces = new Set<string>();
    for (const code of alert['scopes'] ?? []) {
      if (/^\d{4}(\d{2})?$/.test(code)) provinces.add(code.slice(0, 4));
    }
    if (provinces.size) return provinces.size === 1 ? 'Incluye sectores de una provincia.'
      : 'Incluye sectores de ' + provinces.size + ' provincias.';
    return 'Consulta el ámbito para saber qué zonas incluye.';
  }

  readonly levels = [
    {color: 'Amarillo', name: 'Moderado', meaning: 'Se esperan condiciones que pueden ser peligrosas. Mantente informado y ten cuidado con las actividades al aire libre.'},
    {color: 'Naranja', name: 'Fuerte', meaning: 'Se esperan condiciones peligrosas de consideración. Toma las precauciones indicadas y sigue las instrucciones de las autoridades.'},
    {color: 'Rojo', name: 'Extremo', meaning: 'Se esperan fenómenos de gran magnitud. Extrema las precauciones y sigue de cerca las indicaciones oficiales.'},
  ];

  levelName(color: string) {
    return this.levels.find(level => level.color === color)?.name;
  }

  eventIcon(alert: Item) {
    if (/precipit|lluvi|lloviz|tormenta/i.test(alert.title)) return 'rain';
    if (/temperatura|calor|radiaci/i.test(alert.title)) return 'sun';
    if (/viento/i.test(alert.title)) return 'wind';
    return 'bell';
  }
}
@Component({selector:'app-maps',imports:[...UI,GeoMap,ZonePicker],templateUrl:'./pages/maps.html'})
export class Maps {
  readonly api = inject(Api);
  readonly zone = inject(ZoneStore);
  readonly data = slot();
  readonly geo = slot();
  readonly type = signal<'inundacion' | 'evacuacion'>('inundacion');
  readonly selected = signal('');
  readonly plans = computed(() => this.data().rows.filter(plan => plan['type'] === this.type()));
  readonly layer = computed(() => this.plans().find(plan => plan.id === this.selected()) ?? this.plans()[0]);
  private readonly zoneCode = computed(() => this.zone.code());

  constructor() {
    published('mapas').pipe(takeUntilDestroyed()).subscribe(() =>
      this.api.load(this.data, 'mapas?' + new URLSearchParams({ ubigeo: this.zoneCode() })));
    this.api.load(this.geo, 'geometria');
    effect(() => {
      this.selected.set('');
      this.api.load(this.data, 'mapas?' + new URLSearchParams({ ubigeo: this.zoneCode() }));
    });
    effect(() => {
      for (const plan of this.data().rows) {
        if (plan['image']) new Image().src = plan['image'];
      }
    });
  }

  selectType(type: 'inundacion' | 'evacuacion') {
    if (type === this.type()) return;
    this.selected.set('');
    this.type.set(type);
  }

  operational(a:Item|undefined){return !!(a&&a['type']==='evacuacion'&&a['applicabilityConfirmed']===true&&a['geojson']?.features?.length)}
}
@Component({selector:'app-backpack',imports:UI,templateUrl:'./pages/backpack.html'})
export class Backpack {
  api=inject(Api);marks=inject(Marks);data=slot();category=signal('');pending=signal(false);
  categories=computed(()=>[...new Set(this.data().rows.map(a=>a['category']))]);
  count=computed(()=>this.data().rows.filter(a=>this.marks.bag()[a.id]).length);
  filtered=computed(()=>this.data().rows.filter(a=>(!this.category()||a['category']===this.category())&&(!this.pending()||!this.marks.bag()[a.id])));
  readonly photoIds = new Set(["agua", "alimentos", "botiquin", "higiene", "linterna", "radio", "silbato", "manta", "documentos", "necesidades"]);
  constructor(){watchSheet(this.api,this.data,'mochila')}
  icon(a:Item){return ({Droplets:'water',Utensils:'food',Cross:'cross',Bath:'water',Flashlight:'light',Radio:'radio',Volume2:'bell',Shirt:'shirt',Files:'file',Accessibility:'heart'} as Record<string,string>)[a['icon']]||'bag'}
}
@Component({selector:'app-centers',imports:UI,templateUrl:'./pages/centers.html'})
export class Centers {
  readonly guidePhotos = new Set(['salud-consulta', 'salud-directorio', 'salud-orientacion']);
  api=inject(Api);guides=slot();
  healthGuides=computed(()=>this.guides().rows.filter(row=>row['topic']==='salud'));
  constructor(){watchSheet(this.api,this.guides,'guias')}
}
@Component({selector:'app-dengue',imports:[...UI,GeoMap,ZonePicker],templateUrl:'./pages/dengue.html'})
export class Dengue {
  readonly api = inject(Api);
  readonly zone = inject(ZoneStore);
  readonly data = slot();
  readonly guides = slot();
  readonly geo = slot();
  readonly territories = slot();
  readonly cuts = slot();
  readonly cutId = signal('');
  readonly selected = signal('');
  readonly guide = computed(() => this.guides().rows.find(a => a.id === 'dengue'));
  readonly extraGuides = computed(() => this.guides().rows.filter(a => a.id !== 'dengue' && a['topic'] === 'dengue'));
  readonly officialCuts = computed(() => this.cuts().rows.filter(cut => cut['test'] === false)
    .sort((a, b) => b['year'] - a['year'] || b['week'] - a['week']));
  readonly cut = computed(() => this.officialCuts().find(cut => cut.id === this.cutId()) ?? this.officialCuts()[0]);
  readonly isNationalCut = computed(() => this.cut()?.['national'] === true);
  readonly province = computed(() => {
    const zone = this.zone.zone();
    return zone.prov || (!this.isNationalCut() && (!zone.dep || zone.dep === '13') ? '1301' : '');
  });
  readonly districtCoverage = computed(() => this.cut()?.['scopes']?.includes(this.province()) === true);
  readonly level = computed(() => {
    if (!this.isNationalCut() || this.districtCoverage()) return 'distritos';
    const {dep, prov} = this.zone.zone();
    const provinces = this.cut()?.['provinces'] ?? {};
    return prov in provinces || (!prov && dep === '13') ? 'provincias' : 'departamentos';
  });
  readonly broaderCoverage = computed(() => {
    const {prov, dist} = this.zone.zone();
    return this.isNationalCut() && !this.districtCoverage() && (!!dist || !!prov && this.level() === 'departamentos');
  });
  readonly mapRows = computed(() => {
    const level = this.level();
    if (level === 'distritos') return this.districtCoverage() ? this.data().rows : [];
    const {dep, prov} = this.zone.zone();
    const counts = this.cut()?.[level === 'provincias' ? 'provinces' : 'departments'] ?? {};
    const scope = level === 'provincias' ? prov || dep : dep;
    return Object.entries(counts).filter(([code]) => code.startsWith(scope))
      .map(([code, cases]) => ({ubigeo: code, cases}));
  });
  readonly filtered = computed(() => this.mapRows().filter(row => !this.selected() || row['ubigeo'] === this.selected()));
  readonly geometryLevel = computed(() => this.isNationalCut() ? this.level() : 'trujillo');
  readonly mapGeometry = computed(() => {
    const geometry = this.geo();
    const codes = new Set(this.mapRows().map(row => row['ubigeo']));
    return {...geometry, features: geometry['features']?.filter((feature: any) => codes.has(feature.properties.IDDIST)) ?? []};
  });
  readonly missingGeometry = computed(() => {
    const codes = new Set(this.mapGeometry().features.map((feature: any) => feature.properties.IDDIST));
    return !this.geo().loading && this.mapRows().some(row => row['cases'] != null && !codes.has(row['ubigeo']));
  });
  readonly tableLoading = computed(() => this.level() === 'distritos' && this.districtCoverage() && this.data().loading);
  readonly legend = computed(() => {
    const bands = DENGUE_CASE_BANDS;
    if (!this.isNationalCut()) return bands;
    if (this.level() === 'departamentos') {
      return [bands[0], {...bands[1], max: 999, label: '1 a 999'},
        {...bands[2], max: 9999, label: '1.000 a 9.999'}, {...bands[3], label: '10.000 o más'}, bands[4]];
    }
    return [bands[0], {...bands[1], max: 99, label: '1 a 99'},
      {...bands[2], max: 999, label: '100 a 999'}, {...bands[3], label: '1.000 o más'}, bands[4]];
  });

  constructor() {
    watchSheet(this.api,this.guides,'guias');
    watchSheet(this.api,this.cuts,'cortes');
    effect(() => this.api.load(this.geo, 'geometria?nivel=' + this.geometryLevel()));
    effect(() => {
      const cut = this.cut();
      const province = this.province();
      const {dep, dist} = this.zone.zone();
      this.selected.set('');
      const territoryParams = new URLSearchParams({departamento: dep || province.slice(0, 2), provincia: province});
      this.api.load(this.territories, 'territorios?' + territoryParams);
      if (!cut || !this.districtCoverage()) return;
      this.api.load(this.data, 'dengue?' + new URLSearchParams({
        provincia: province, ubigeo: dist, anio: String(cut['year']),
        semana: String(cut['week']), corte: cut.id
      }));
    });
  }

  areaName(code: string) {
    const key = code.length === 2 ? 'departments' : code.length === 4 ? 'provinces' : 'districts';
    return this.territories()[key]?.find((area: any) => area.code === code)?.name ?? code;
  }

}

@Component({
  selector: 'app-health',
  imports: [...UI, Centers, Dengue],
  templateUrl: './pages/health.html'
})
export class Health {
  tab = signal<'guia' | 'dengue'>('guia');
}
