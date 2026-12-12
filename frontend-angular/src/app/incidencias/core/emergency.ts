/**
 * Contactos de emergencia. Los números enlazan a la página oficial de cada institución
 * porque ahí se publican los datos vigentes (en 2026 la línea 116 tuvo caídas temporales
 * con números alternativos). El teléfono se deja aparte, para llamar desde el celular.
 */
export interface EmergencyContact {
  number: string;
  name: string;
  /** Página oficial de contacto y números de emergencia. */
  url: string;
}

export const FIRE_DEPARTMENT: EmergencyContact = {
  number: '116',
  name: 'Bomberos',
  url: 'https://www.bomberosperu.gob.pe/po_diario.asp',
};

export const POLICE: EmergencyContact = {
  number: '105',
  name: 'Policía',
  url: 'https://www.gob.pe/institucion/pnp/contacto-y-numeros-de-emergencias',
};
