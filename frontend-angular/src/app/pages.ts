import {Component,computed,effect,inject,signal} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {Api,Item,Marks,ZoneStore,limaDate,mapsUrl,slot} from './core/api';
import {DataState,Empty,Icon,Notice,SourceBlock,Weather} from './shared/ui';
import {GeoMap} from './shared/geo-map';
const UI=[CommonModule,FormsModule,RouterLink,DataState,Empty,Icon,Notice,SourceBlock];

@Component({selector:'app-preparation',imports:[...UI,Weather],templateUrl:'./pages/preparation.html'})
export class Preparation {
  api=inject(Api);marks=inject(Marks);guides=slot();context=slot();stage=signal('antes');
  guide=computed(()=>this.guides().rows.find(x=>x.id===this.stage()));plan=computed(()=>this.guides().rows.find(x=>x.id==='plan'));ctx=computed(()=>this.context().rows[0]);
  count=computed(()=>[0,1,2].filter(i=>this.marks.plan()['agreement-'+i]).length);
  constructor(){this.api.load(this.guides,'guias');this.api.load(this.context,'contexto')}
  goPlan(){document.getElementById('family-plan')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
}
@Component({selector:'app-alerts',imports:UI,templateUrl:'./pages/alerts.html'})
export class Alerts {
  api=inject(Api);zone=inject(ZoneStore);data=slot();tab=signal('actual');date=limaDate;
  historic=computed(()=>this.data().rows.filter(a=>a['historical']||['Vencido','Retirado'].includes(a['status'])));
  current=computed(()=>this.data().rows.filter(a=>!a['historical']&&!['Vencido','Retirado'].includes(a['status'])));
  rows=computed(()=>this.tab()==='historial'?this.historic():this.current());
  constructor(){effect(()=>{this.zone.zone();this.refresh()})}
  refresh(){this.api.load(this.data,'avisos?ubigeo='+this.zone.code())}
}
@Component({selector:'app-maps',imports:[...UI,GeoMap],templateUrl:'./pages/maps.html'})
export class Maps {
  api=inject(Api);zone=inject(ZoneStore);data=slot();geo=slot();type=signal('inundacion');view=signal('map');selected=signal('');
  layer=computed(()=>this.data().rows.find(a=>a.id===this.selected())||this.data().rows[0]);
  constructor(){this.api.load(this.geo,'geometria');effect(()=>{const type=this.type(),z=this.zone.zone();this.selected.set('');this.api.load(this.data,`mapas?tipo=${type}&ubigeo=${z.dist||z.prov||z.dep}`)})}
  operational(a:Item|undefined){return !!(a&&a['type']==='evacuacion'&&a['applicabilityConfirmed']===true&&a['geojson']?.features?.length)}
}
@Component({selector:'app-backpack',imports:UI,templateUrl:'./pages/backpack.html'})
export class Backpack {
  api=inject(Api);marks=inject(Marks);data=slot();category=signal('');pending=signal(false);
  categories=computed(()=>[...new Set(this.data().rows.map(a=>a['category']))]);
  count=computed(()=>this.data().rows.filter(a=>this.marks.bag()[a.id]).length);
  filtered=computed(()=>this.data().rows.filter(a=>(!this.category()||a['category']===this.category())&&(!this.pending()||!this.marks.bag()[a.id])));
  constructor(){this.api.load(this.data,'mochila')}
  icon(a:Item){return ({Droplets:'water',Utensils:'food',Cross:'cross',Bath:'water',Flashlight:'light',Radio:'radio',Volume2:'bell',Shirt:'shirt',Files:'file',Accessibility:'heart'} as Record<string,string>)[a['icon']]||'bag'}
}
@Component({selector:'app-centers',imports:UI,templateUrl:'./pages/centers.html'})
export class Centers {
  api=inject(Api);zone=inject(ZoneStore);data=slot();mapsUrl=mapsUrl;
  constructor(){effect(()=>{this.zone.zone();this.api.load(this.data,'centros?ubigeo='+this.zone.code())})}
  boticas(){const z=this.zone.zone(),names=z.label.split(' / ');return mapsUrl('boticas '+(z.distName||names.at(-1))+', '+(z.provName||names.at(-2))+', Perú')}
}
@Component({selector:'app-dengue',imports:[...UI,GeoMap],templateUrl:'./pages/dengue.html'})
export class Dengue {
  api=inject(Api);zone=inject(ZoneStore);data=slot();guides=slot();geo=slot();territories=slot();cuts=slot();cut=signal('prueba-2025-01');selected=signal('');
  guide=computed(()=>this.guides().rows.find(a=>a.id==='dengue'));filtered=computed(()=>this.data().rows.filter(r=>!this.selected()||r['ubigeo']===this.selected()));
  constructor(){this.api.load(this.guides,'guias');this.api.load(this.geo,'geometria');this.api.load(this.cuts,'cortes');effect(()=>{const z=this.zone.zone(),cut=this.cut();this.selected.set('');if(z.prov){this.api.load(this.data,`dengue?provincia=${z.prov}&ubigeo=${z.dist}&anio=2025&semana=1&corte=${cut}`);this.api.load(this.territories,`territorios?departamento=${z.dep}&provincia=${z.prov}`)}else this.data.set({rows:[]})})}
  districtName(code:string){return this.territories()['districts']?.find((d:any)=>d.code===code)?.name||'Distrito del piloto'}
  missingGeometry(){return this.geo()['features']&&this.data().rows.some(r=>!this.geo()['features'].some((f:any)=>f.properties.IDDIST===r['ubigeo']))}
  attend(){window.dispatchEvent(new CustomEvent('m2-attend'))}
}
@Component({selector:'app-health',imports:[...UI,Centers,Dengue],template:`<div class="page-title"><p class="badge"><app-icon name="heart"/> Cuidarnos también es prevenir</p><h1>Salud para <span>tu familia.</span></h1><p class="lead">Encuentra atención y conoce cómo prevenir el dengue.</p></div><div class="segmented health-tabs" aria-label="Secciones de salud"><button [class.selected]="tab()==='centros'" [attr.aria-pressed]="tab()==='centros'" (click)="tab.set('centros')"><app-icon name="cross"/> Dónde atenderme</button><button [class.selected]="tab()==='dengue'" [attr.aria-pressed]="tab()==='dengue'" (click)="tab.set('dengue')"><app-icon name="shield"/> Prevención y mapa de dengue</button></div>@if(tab()==='centros'){<app-centers/>}@else{<app-dengue/>}` ,host:{'(window:m2-attend)':'tab.set("centros")'}})
export class Health {tab=signal('centros')}
