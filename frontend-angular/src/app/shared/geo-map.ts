import {AfterViewInit,Component,ElementRef,EventEmitter,Input,OnChanges,OnDestroy,Output,ViewChild,signal} from '@angular/core';
import * as L from 'leaflet';
import {Notice} from './ui';

export const DENGUE_CASE_BANDS = [
  {max: 0, color: '#e7f4ec', label: '0 casos'},
  {max: 49, color: '#9ccbd9', label: '1 a 49'},
  {max: 99, color: '#428eae', label: '50 a 99'},
  {max: Infinity, color: '#17658c', label: '100 o más'},
  {max: null, color: '#aab4ba', label: 'Sin dato'}
];

function dengueColor(value: number | null | undefined, bands: typeof DENGUE_CASE_BANDS) {
  return bands.find(band => value == null ? band.max === null :
    band.max !== null && value <= band.max)?.color;
}
@Component({selector:'app-geo-map',imports:[Notice],template:`<div #mapHost class="leaflet-map" role="region" [attr.aria-label]="colored?'Mapa de casos de dengue; alternativa en tabla':'Mapa de límites referenciales; planos en lista'"></div>@if(tileError()){<app-notice [warn]="true">No se pudo cargar el mapa base. Los límites disponibles y la tabla siguen siendo consultables.</app-notice>}<p class="map-caption">Límites referenciales: {{nationalBoundaries ? 'INEI, vía SERFOR; consulta 17/12/2026.' : 'MINAM, ServicioUbigeo; consulta 11/12/2026.'}} El mapa base requiere conexión. <a [href]="nationalBoundaries ? 'https://geo.serfor.gob.pe/geoservicios/rest/services/Visor/Limites_Politicos_Administrativos/MapServer/layers' : 'https://geoservidorperu.minam.gob.pe/arcgis/rest/services/ServicioUbigeo/MapServer/0'" target="_blank" rel="noopener">Fuente de geometría</a></p>`})
export class GeoMap implements AfterViewInit,OnChanges,OnDestroy {
  @ViewChild('mapHost')host!:ElementRef<HTMLDivElement>;
  @Input()geometry:any;@Input()rows:any[]=[];@Input()district='';@Input()colored=false;@Input()vector:any=null;
  @Input() caseBands = DENGUE_CASE_BANDS;
  @Input() nationalBoundaries = false;
  @Output()districtSelect=new EventEmitter<string>();
  tileError=signal(false);private map?:L.Map;private observer?:ResizeObserver;
  ngAfterViewInit(){this.render()}
  ngOnChanges(){if(this.host)this.render()}
  private render(){this.dispose();if(!this.geometry?.features?.length)return;
    const map=this.map=L.map(this.host.nativeElement,{scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false});map.attributionControl.setPrefix('Leaflet');
    const tiles=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',maxZoom:18});tiles.on('tileerror',()=>this.tileError.set(true));tiles.addTo(map);
    const features=this.geometry.features.filter((f:any)=>!this.district||f.properties.IDDIST===this.district);
    const layer=L.geoJSON({...this.geometry,features},{style:(f:any)=>{const value=this.rows.find(r=>r.ubigeo===f.properties.IDDIST)?.cases;return {color:'#2c627b',weight:1.5,fillColor:!this.colored?'#a4c5d5':dengueColor(value,this.caseBands),fillOpacity:.85}},onEachFeature:(f:any,l)=>{const value=this.rows.find(r=>r.ubigeo===f.properties.IDDIST)?.cases;const label=document.createElement('span');label.textContent=f.properties.NOMBDIST+': '+(this.colored?(value==null?'Sin dato':value+' casos reportados'):'límite referencial');l.bindTooltip(label);l.on('click',()=>this.districtSelect.emit(f.properties.IDDIST))}}).addTo(map);
    if(layer.getBounds().isValid())map.fitBounds(layer.getBounds(),{padding:[20,20]});else map.setView([-8.08,-79.04],10);
    if(this.vector){const v=L.geoJSON(this.vector,{style:{color:'#17658c',weight:4},pointToLayer:(f,ll)=>L.circleMarker(ll,{radius:7,color:'#17658c',fillOpacity:1})}).addTo(map);if(v.getBounds().isValid())map.fitBounds(v.getBounds(),{padding:[20,20]})}
    this.observer=new ResizeObserver(()=>map.invalidateSize());this.observer.observe(this.host.nativeElement);
  }
  private dispose(){this.observer?.disconnect();this.map?.stop();this.map?.remove();this.map=undefined}
  ngOnDestroy(){this.dispose()}
}
