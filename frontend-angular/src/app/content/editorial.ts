// Fuente única para contenidos editoriales. No representa una fuente en tiempo real.
// Para añadir una ficha: conservar fecha del hecho, entidad, alcance y enlace primario.
export interface AidStory {
  id: string;
  title: string;
  summary: string;
  entity: string;
  date: string;
  departments: string[];
  category: "Cooperación" | "Estado" | "Solidaridad";
  url: string;
  image?: string;
  alt?: string;
  credit?: string;
  archival?: boolean;
}
export const REVIEWED = "11 de diciembre de 2026";
export const CARITAS_URL = "https://www.caritas.org.pe/fenomeno-el-nino/";
export const stories: AidStory[] = [
  {
    id: "piura-kits",
    title: "Kits y apoyo a familias en Piura",
    summary:
      "Save the Children y Ayuda en Acción, con apoyo de Suiza, informaron sobre una primera jornada de asistencia a hogares vulnerables. La intervención incluye higiene y prevención del dengue.",
    entity: "Save the Children Perú",
    date: "4 dic 2026",
    departments: ["Piura", "Tumbes"],
    category: "Cooperación",
    url: "https://www.savethechildren.org.pe/noticias/fenomeno-el-nino-ayuda-humanitaria-piura/",
    image:
      "https://www.savethechildren.org.pe/wp-content/uploads/2026/12/Ayuda-Humanitaria_Save-the-Children-1-1024x683.jpg",
    alt: "Jornada de ayuda humanitaria publicada por Save the Children en Piura",
    credit: "Save the Children Perú · publicación del 04/12/2026",
  },
  {
    id: "tumbes-refugio",
    title: "Refugio y artículos de ayuda en Tumbes",
    summary:
      "ACNUR entregó carpas, un módulo de vivienda y lámparas solares a INDECI, en coordinación con el Gobierno Regional de Tumbes, para reforzar la respuesta a las inundaciones.",
    entity: "ACNUR e INDECI",
    date: "23 nov 2026",
    departments: ["Tumbes"],
    category: "Cooperación",
    url: "https://www.acnur.org/noticias/avisos/el-nino-pone-en-riesgo-millones-de-personas-en-peru-acnur-e-indeci-refuerzan-la-ayuda-humanitaria-en-tumbes",
    image:
      "https://www.acnur.org/sites/default/files/styles/standard_08/public/2026-11/tuyd5945_1.jpg?h=ed29120c&itok=xSXoifx5",
    alt: "Personal de ACNUR e INDECI revisa la donación en Tumbes",
    credit: "© ACNUR · 23/11/2026",
  },
  {
    id: "estado-respuesta",
    title: "Respuesta del Estado frente a las lluvias",
    summary:
      "El Ejecutivo informó sobre asistencia a hogares afectados y trabajos con maquinaria y motobombas en el norte. Consulta la publicación y los canales estatales para conocer requisitos y avances.",
    entity: "Diario Oficial El Peruano",
    date: "3 dic 2026",
    departments: ["Piura", "Tumbes", "Lambayeque"],
    category: "Estado",
    url: "https://elperuano.pe/noticia/310291-gobierno-anuncio-medidas-economicas-para-proteger-a-las-familias-frente-al-fenomeno-el-nino",
  },
  {
    id: "piura-ejercito",
    title: "Apoyo al traslado de ayuda en Tambo Grande",
    summary:
      "El reporte de INDECI registra el despliegue del Ejército para apoyar el traslado de ayuda humanitaria en coordinación con la autoridad local. Es un registro fechado, no un aviso de tránsito actual.",
    entity: "INDECI · COEN",
    date: "3 dic 2026",
    departments: ["Piura"],
    category: "Estado",
    url: "https://portal.indeci.gob.pe/wp-content/uploads/2026/12/REPORTE-COMPLEMENTARIO-N.%C2%BA-16901-3DIC2026-LLUVIAS-INTENSAS-EN-EL-DISTRITO-DE-TAMBO-GRANDE-PIURA-7.pdf",
  },
  {
    id: "huancavelica",
    title: "Atención local en Salcabamba",
    summary:
      "El reporte registra la entrega de bienes de ayuda humanitaria y el cierre de la emergencia atendida. Se conserva como evidencia de respuesta, sin afirmar que exista una alerta vigente.",
    entity: "INDECI · COEN",
    date: "29 nov 2026",
    departments: ["Huancavelica"],
    category: "Estado",
    url: "https://portal.indeci.gob.pe/wp-content/uploads/2026/11/REPORTE-COMPLEMENTARIO-N.%C2%BA-16670-29NOV2026-LLUVIAS-INTENSAS-EN-EL-DISTRITO-DE-SALCABAMBA-HUANCAVELICA-2.pdf",
  },
  {
    id: "cajamarca",
    title: "Coordinación de ayuda en Cajamarca",
    summary:
      "El reporte de INDECI detalla coordinaciones de bienes de ayuda y actuaciones municipales frente a las lluvias. Consulta el documento completo para distinguir acciones realizadas y previstas.",
    entity: "INDECI · COEN",
    date: "28 nov 2026",
    departments: ["Cajamarca"],
    category: "Estado",
    url: "https://portal.indeci.gob.pe/wp-content/uploads/2026/11/REPORTE-COMPLEMENTARIO-N.%C2%BA-16648-28NOV2026-LLUVIAS-INTENSAS-EN-EL-DISTRITO-DE-CAJAMARCA-CAJAMARCA-1.pdf",
  },
  {
    id: "mimp-archivo",
    title: "Ayuda social coordinada para doce regiones",
    summary:
      "El MIMP publicó una entrega de bienes para poblaciones vulnerables o en emergencia, en articulación con SUNAT. Esta nota de febrero se conserva como antecedente; no describe una entrega de diciembre.",
    entity: "Ministerio de la Mujer y Poblaciones Vulnerables",
    date: "19 feb 2026",
    departments: [
      "Amazonas",
      "Ayacucho",
      "Cajamarca",
      "Cusco",
      "Puno",
      "Áncash",
      "Apurímac",
      "Arequipa",
      "Huancavelica",
      "Huánuco",
      "Lambayeque",
      "Loreto",
    ],
    category: "Estado",
    url: "https://www.gob.pe/institucion/mimp/noticias/1356431-mimp-articula-entrega-de-ayuda-social-para-poblaciones-vulnerables-de-12-regiones",
    image:
      "https://cdn.www.gob.pe/uploads/document/file/9476073/1356431-mimp.jpeg",
    alt: "Actividad de entrega de ayuda social documentada por el MIMP",
    credit: "MIMP · archivo del 19/02/2026",
    archival: true,
  },
];
export const caritasArchive = {
  image:
    "https://www.caritas.org.pe/wp-content/uploads/2026/11/Entrega-de-ayuda-Caritas-Piura-Tumbes-FEN-2017-1-768x448.png",
  alt: "Entrega de ayuda de Cáritas en Piura y Tumbes durante El Niño de 2017",
  credit: "Cáritas del Perú · archivo FEN 2017",
  url: CARITAS_URL,
};
export const departments = [
  "Amazonas",
  "Áncash",
  "Apurímac",
  "Arequipa",
  "Ayacucho",
  "Cajamarca",
  "Callao",
  "Cusco",
  "Huancavelica",
  "Huánuco",
  "Ica",
  "Junín",
  "La Libertad",
  "Lambayeque",
  "Lima",
  "Loreto",
  "Madre de Dios",
  "Moquegua",
  "Pasco",
  "Piura",
  "Puno",
  "San Martín",
  "Tacna",
  "Tumbes",
  "Ucayali",
];
