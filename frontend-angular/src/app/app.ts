import {Publications} from './shared/publications';
import {Component,effect,inject,signal,isDevMode,computed} from '@angular/core';
import {RouterLink,RouterLinkActive,RouterOutlet,Router,NavigationEnd} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {Api,ZoneStore,slot} from './core/api';
import {WeatherService,describe as describeWeather} from './core/weather';
import {DecimalPipe} from '@angular/common';
import {DataState,Icon,Notice} from './shared/ui';
import {SolareWidget} from './shared/solare-widget';
@Component({selector:'app-root',imports:[DecimalPipe,Publications,RouterLink,RouterLinkActive,RouterOutlet,FormsModule,Icon,Notice,DataState,SolareWidget],templateUrl:'./app.html'})
export class App {
  router=inject(Router); currentUrl=signal(this.router.url); menuOpen=signal(false);
  isPrevention=computed(()=>this.currentUrl().startsWith('/prevencion'));
  readonly mainNavigation=[{path:'/',title:'Inicio'},{path:'/prevencion',title:'Prevención'},{path:'/donaciones',title:'Cómo ayudar'},{path:'/actualidad',title:'Ayuda en regiones'},{path:'/comunidad',title:'Comunidad'},{path:'/clima',title:'Clima'},{path:'/contactos',title:'Contactos'}];
  weather=inject(WeatherService);describeWeather=describeWeather;
  api=inject(Api);zone=inject(ZoneStore);departments=slot();provinces=slot();districts=slot();config=slot();
  theme=signal(this.readTheme());online=signal(navigator.onLine);offlineReady=signal(false);
  readonly navigation=[{path:'preparacion',title:'Preparación familiar',icon:'home'},{path:'avisos',title:'Avisos oficiales',icon:'bell'},{path:'mapas',title:'Inundación y evacuación',icon:'map'},{path:'mochila',title:'Mochila de emergencia',icon:'bag'},{path:'salud',title:'Salud',icon:'heart'}];
  constructor(){this.router.events.subscribe(e=>{if(e instanceof NavigationEnd){this.currentUrl.set(e.urlAfterRedirects);this.menuOpen.set(false)}});effect(()=>{document.documentElement.dataset['theme']=this.theme();document.documentElement.style.colorScheme=this.theme()});
    void this.weather.load();
    effect(()=>{const m=this.weather.mood();if(m)document.documentElement.dataset['weather']=m;else delete document.documentElement.dataset['weather']});
    this.api.load(this.departments,'territorios');this.api.load(this.config,'config');
    effect(()=>{const z=this.zone.zone();this.api.load(this.provinces,'territorios?departamento='+z.dep);this.api.load(this.districts,`territorios?departamento=${z.dep}&provincia=${z.prov}`)});
    window.addEventListener('online',()=>this.online.set(true));window.addEventListener('offline',()=>this.online.set(false));
    effect(()=>{if(this.isPrevention()&&!this.offlineStarted&&!isDevMode()&&'serviceWorker' in navigator){this.offlineStarted=true;this.prepareOffline()}});
  }
  private offlineStarted=false;
  private readTheme(){try{const t=localStorage.getItem('caridad.theme');if(t==='light'||t==='dark')return t}catch{}return 'light'}
  toggleTheme(){const next=this.theme()==='light'?'dark':'light';this.theme.set(next);try{localStorage.setItem('caridad.theme',next)}catch{}}
  skip(event:Event){event.preventDefault();const main=document.getElementById('main');main?.focus();main?.scrollIntoView({block:'start'})}
  private async prepareOffline(){try{
    // Retira únicamente el service worker legado de M2 y su alcance raíz.
    for(const reg of await navigator.serviceWorker.getRegistrations())if(reg.active?.scriptURL===location.origin+'/sw.js')await reg.unregister();
    await navigator.serviceWorker.register('/prevencion/sw.js',{scope:'/prevencion/'});await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));
    await Promise.all(['guias','mochila','contexto','territorios','config'].map(p=>this.api.request(p)));this.offlineReady.set(true);
  }catch{this.offlineReady.set(false)}}
  selectDepartment(event:Event){const s=event.target as HTMLSelectElement;this.zone.department(s.value,s.selectedOptions[0]?.text||'')}
  selectProvince(event:Event){const s=event.target as HTMLSelectElement;this.zone.province(s.value,s.selectedOptions[0]?.text||'')}
  selectDistrict(event:Event){const s=event.target as HTMLSelectElement;this.zone.district(s.value,s.selectedOptions[0]?.text||'')}
}
