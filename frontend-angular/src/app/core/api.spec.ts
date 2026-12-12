import {Marks,mapsUrl} from './api';
describe('Persistencia compatible y mapas externos',()=>{
  beforeEach(()=>localStorage.clear());
  it('P04/P10 conserva las claves React anteriores y su independencia',()=>{localStorage.setItem('m2.plan.v1',JSON.stringify({'agreement-0':true}));localStorage.setItem('m2.mochila.v1',JSON.stringify({agua:true}));const m=new Marks();expect(m.plan()['agreement-0']).toBe(true);expect(m.bag()['agua']).toBe(true);m.toggle('bag','agua');expect(m.plan()['agreement-0']).toBe(true);expect(JSON.parse(localStorage.getItem('m2.mochila.v1')!)['agua']).toBe(false)});
  it('P14 incluye distrito, provincia y Perú en enlace Google Maps',()=>{expect(new URL(mapsUrl('boticas El Porvenir, Trujillo, Perú')).searchParams.get('query')).toBe('boticas El Porvenir, Trujillo, Perú')});
});
