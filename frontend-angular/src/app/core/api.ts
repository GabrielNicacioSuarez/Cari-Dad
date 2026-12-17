import {inject,Injectable,signal,WritableSignal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';

export interface Source {entity:string;title:string;url:string;reviewed:string;period?:string;verification?:string}
export interface Item {id:string;title:string;source:Source|Source[];[key:string]:any}
export interface Payload {rows:Item[];loading?:boolean;error?:string;cached?:boolean;[key:string]:any}
export function slot(){return signal<Payload>({rows:[],loading:true})}
@Injectable({providedIn:'root'})
export class Api {
  private http=inject(HttpClient);
  private versions=new WeakMap<object,number>();
  async request(path:string):Promise<Payload>{const r=await firstValueFrom(this.http.get<any>('/api/'+path,{observe:'response'}));return {...r.body,rows:r.body?.rows||[],cached:r.headers.get('X-M2-Cache')==='offline'};}
  async load(target:WritableSignal<Payload>,path:string){const v=(this.versions.get(target)||0)+1;this.versions.set(target,v);target.set({rows:[],loading:true});try{const data=await this.request(path);if(this.versions.get(target)===v)target.set(data)}catch{if(this.versions.get(target)===v)target.set({rows:[],error:'No se pudo consultar la API. Revisa tu conexión.'})}}
}
export interface Zone {dep:string;prov:string;dist:string;label:string;depName?:string;provName?:string;distName?:string}
@Injectable({providedIn:'root'})
export class ZoneStore {
  zone=signal<Zone>(this.read());
  private read():Zone{try{const z=JSON.parse(sessionStorage.getItem('m2.zone')||'null');if(z?.dep!==undefined){const n=(z.label||'').split(' / ');return {...z,depName:z.depName||n[0],provName:z.provName||n[1],distName:z.distName||n[2]}}}catch{}return {dep:'',prov:'',dist:'',label:'Todo el Perú'}}
  set(z:Zone){z={...z,label:[z.depName,z.provName,z.distName].filter(Boolean).join(' / ')||'Todo el Perú'};this.zone.set(z);try{sessionStorage.setItem('m2.zone',JSON.stringify(z))}catch{}}
  department(code:string,name:string){this.set({dep:code,prov:'',dist:'',label:'',depName:code?name:''})}
  province(code:string,name:string){this.set({...this.zone(),prov:code,dist:'',provName:code?name:'',distName:''})}
  district(code:string,name:string){this.set({...this.zone(),dist:code,distName:code?name:''})}
  pilot(level: 'district' | 'province' = 'district') {
    const district = level === 'district';
    this.set({dep:'13',prov:'1301',dist:district ? '130101' : '',
      depName:'LA LIBERTAD',provName:'TRUJILLO',distName:district ? 'TRUJILLO' : '',label:''});
  }
  code(){const z=this.zone();return z.dist||z.prov||z.dep}
}
@Injectable({providedIn:'root'})
export class Marks {
  plan=signal<Record<string,boolean>>(this.read('m2.plan.v1'));bag=signal<Record<string,boolean>>(this.read('m2.mochila.v1'));warning=signal(false);
  private read(key:string){try{const a=JSON.parse(localStorage.getItem(key)||'{}');return a&&typeof a==='object'?a:{}}catch{return {}}}
  toggle(type:'plan'|'bag',id:string){const target=type==='plan'?this.plan:this.bag;const next={...target(),[id]:!target()[id]};target.set(next);try{localStorage.setItem(type==='plan'?'m2.plan.v1':'m2.mochila.v1',JSON.stringify(next))}catch{this.warning.set(true)}}
}
export function mapsUrl(query:string){return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query)}
export function limaDate(value:string|null|undefined){if(!value)return 'Aún no registrada';try{return new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',dateStyle:'medium',timeStyle:'short'}).format(new Date(value))}catch{return 'Fecha por confirmar'}}
