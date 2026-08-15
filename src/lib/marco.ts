// Datos del módulo Marco Estratégico, extraídos del HTML de referencia
// (Marco-estrategico_v10.html): las 9 capas del embudo, las listas de opciones
// por campo, los ejemplos y el puente a RR.HH. Es solo contenido; la UI vive en
// MarcoEstrategico.tsx.

export interface Capa {
  key: string;
  n: number;
  grupo: string;
  titulo: string;
  preg: string;
  intro: string;
  /** Recomendación de vigencia (frecuencia de revisión), como nota discreta. */
  vig?: string;
}

export const GRUPOS: { grupo: string; label: string }[] = [
  { grupo: "inicio", label: "Dónde estamos" },
  { grupo: "rumbo", label: "A dónde vamos" },
  { grupo: "ejecucion", label: "Cómo llegamos" },
  { grupo: "control", label: "Cómo medimos" },
  { grupo: "personas", label: "Las personas" },
];

export const CAPAS: Capa[] = [
  {
    key: "diag",
    n: 1,
    grupo: "inicio",
    titulo: "Diagnóstico",
    preg: "¿Dónde estamos?",
    intro:
      "Mira la realidad antes de decidir nada. Un FODA basta: hacia adentro tus fortalezas y debilidades; hacia afuera, oportunidades y amenazas. Toca los ejemplos que te representen.",
    vig: "El FODA se revisa idealmente una vez al año, con un chequeo de avance cada trimestre. No hace falta editarlo cada semana: es una herramienta de mediano plazo.",
  },
  {
    key: "idmvv",
    n: 2,
    grupo: "rumbo",
    titulo: "Misión, visión y valores",
    preg: "¿A dónde queremos ir?",
    intro:
      'Tu "por qué", tu rumbo y las reglas que no se negocian. Es la capa más estable del marco: no cambia cada año.',
    vig: "Misión, visión y valores son tu norte de largo plazo. Revísalos cada 3 a 5 años, o solo ante un cambio profundo del negocio. Cambiarlos muy seguido les resta fuerza como brújula.",
  },
  {
    key: "pv",
    n: 3,
    grupo: "rumbo",
    titulo: "Propuesta de valor",
    preg: "¿Qué nos distingue?",
    intro:
      "Por qué un cliente te elige a ti y no al de al lado: el beneficio que entregas + en qué eres distinto.",
  },
  {
    key: "obj",
    n: 4,
    grupo: "ejecucion",
    titulo: "Objetivos estratégicos",
    preg: "¿Qué queremos lograr?",
    intro:
      "Metas concretas y medibles. Idealmente entre 3 y 5: menos es más. Marca las tuyas y edita los números.",
    vig: "El plan y los objetivos son dinámicos: revísalos una vez al año, con un chequeo de avance cada trimestre.",
  },
  {
    key: "estr",
    n: 5,
    grupo: "ejecucion",
    titulo: "Estrategias",
    preg: "¿Cómo lo lograremos?",
    intro:
      "El camino para lograr los objetivos. Marca las líneas de acción que vas a seguir, no todas, solo las que apliquen a tu foco.",
  },
  {
    key: "inic",
    n: 6,
    grupo: "ejecucion",
    titulo: "Iniciativas y planes",
    preg: "¿Qué hacemos concretamente?",
    intro:
      'Los proyectos concretos. Cada uno debería tener responsable, plazo y presupuesto. Ej: "Implementar CRM, resp.: Juan, plazo: Q3".',
  },
  {
    key: "kpi",
    n: 7,
    grupo: "control",
    titulo: "Indicadores (KPIs)",
    preg: "¿Cómo sabemos si vamos bien?",
    intro:
      "Un número que te avisa si vas bien. Idealmente uno por objetivo, medible seguido (mensual o trimestral).",
  },
  {
    key: "seg",
    n: 8,
    grupo: "control",
    titulo: "Seguimiento y ajuste",
    preg: "¿Revisamos y corregimos?",
    intro:
      "El ritmo de revisión que evita que el plan quede en un cajón. Marca las instancias que adoptarás de verdad.",
  },
  {
    key: "rrhh",
    n: 9,
    grupo: "personas",
    titulo: "De la estrategia a las personas",
    preg: "¿Qué personas necesitamos?",
    intro:
      "El corazón del asunto: cada objetivo necesita personas y capacidades para cumplirse. Bajamos cada objetivo a “¿qué personas necesito?” y lo conectamos con los módulos de RR.HH. Esto hace que Perfiles, Capacitación, Compensaciones y Desempeño ejecuten tu estrategia, no se inventen.",
  },
];

/** Guía corta por campo (el "cómo llenarlo"). */
export const GUIAS: Record<string, string> = {
  "foda.fortalezas":
    "Las fortalezas son de ADENTRO y juegan a tu favor. Sé concreto: no “buen equipo”, sino “equipo con 10 años en el rubro”.",
  "foda.oportunidades":
    "Las oportunidades vienen de AFUERA y podrías aprovechar. Son del mercado, la tecnología o el entorno, no cosas que ya haces.",
  "foda.debilidades":
    "Las debilidades son de ADENTRO y te frenan. Sé honesto: reconocerlas es el primer paso para mejorarlas.",
  "foda.amenazas":
    "Las amenazas vienen de AFUERA y no las controlas, pero puedes prepararte. Piensa en competencia, economía, regulación.",
  "foda.desafio":
    "Resume en UNA frase el problema más importante que tienes que resolver hoy. Esto guiará todo el resto del marco.",
  "id.proposito":
    "El propósito es tu “por qué”: la razón de existir más allá de ganar plata. Si cerraran mañana, ¿qué extrañaría el barrio o el mundo?",
  "id.mision":
    "La misión describe lo que haces HOY: qué haces, para quién y qué te hace distinto. Corta (20-40 palabras), en presente.",
  "id.vision":
    "La visión mira 3 a 5 años adelante. Ambiciosa pero creíble: qué quieres ser + dónde + un logro concreto + cuándo.",
  pv: "¿Por qué un cliente te elige a TI y no al de al lado? El beneficio que entregas + en qué eres distinto. Si le sirve a cualquier empresa, todavía no es propuesta de valor.",
  obj: "Un buen objetivo tiene NÚMERO y PLAZO. No “vender más”, sino “subir ventas 20% en 12 meses”. Elige 3 a 5.",
  estr: "La estrategia es el CAMINO para lograr los objetivos. Marca las líneas de acción que apliquen a tu foco.",
  inic: "Las iniciativas son los PROYECTOS concretos. Marca los que harás y luego añade responsable y plazo.",
  kpi: "Un KPI es un número que te avisa si vas bien. Idealmente uno por objetivo, medible seguido.",
  seg: "El seguimiento evita que el plan quede en un cajón. Marca el ritmo que vas a adoptar de verdad. Trimestral funciona bien.",
};

/** Fórmula sugerida (texto plano) para los campos redactados. */
export const FORMULAS: Record<string, string> = {
  "id.proposito":
    "Verbo de impacto + a quién ayudas + qué cambias en su vida o su entorno.",
  "id.mision":
    "[Verbo en presente] + qué ofrecemos + para quién + cómo nos diferenciamos.",
  "id.vision":
    "Verbo a futuro + qué queremos ser + ámbito + logro concreto + horizonte (2028/2030).",
  pv: "El beneficio principal que entregas + en qué eres distinto a la competencia.",
};

/** Opciones (chips) para los campos de selección múltiple. */
export const OPCIONES: Record<string, string[]> = {
  "foda.fortalezas": [
    "Cercanía y trato personalizado con los clientes",
    "Flexibilidad para adaptarnos rápido a los cambios",
    "Calidad reconocida de nuestro producto/servicio",
    "Equipo comprometido y con experiencia en el rubro",
    "Gente que sabe hacer bien su trabajo",
    "Baja rotación: la gente se queda con nosotros",
    "Buen ambiente y clima de trabajo",
    "Dueño/jefe con mucho conocimiento del negocio",
    "Buena reputación y recomendación boca a boca",
    "Rapidez de respuesta frente a la competencia",
    "Cartera de clientes fieles que repiten",
    "Conocimiento profundo del mercado local",
    "Buena ubicación o cobertura",
    "Amplia variedad o surtido de productos",
    "Cumplimos los plazos y lo que prometemos",
    "Producto o receta difícil de copiar",
    "Costos de operación controlados",
    "Finanzas ordenadas, sin muchas deudas",
    "Precios competitivos",
    "Procesos propios que funcionan bien",
    "Atención postventa y seguimiento al cliente",
    "Buena relación con nuestros proveedores",
  ],
  "foda.oportunidades": [
    "Mercado en crecimiento en nuestro rubro",
    "Demanda no atendida en nuestra zona",
    "Nuevos segmentos de clientes por atender",
    "Tendencia de consumo a favor nuestro",
    "Clientes buscan proveedores más cercanos y ágiles",
    "Venta online y canales digitales",
    "Redes sociales para darnos a conocer",
    "Nuevas tecnologías que bajan costos",
    "Vender en marketplaces o plataformas",
    "Alianzas posibles con otras empresas",
    "Apoyo estatal disponible (Sercotec, CORFO, SENCE)",
    "Acceso a financiamiento o créditos",
    "Proveedores nuevos con mejores precios",
    "Competencia con mal servicio al cliente",
    "Competidores que se están retirando",
    "Opción de exportar o vender fuera de la región",
    "Abrir nuevos locales o sucursales",
    "Ampliar la línea de productos o servicios",
  ],
  "foda.debilidades": [
    "Procesos poco definidos o muy informales",
    "No tenemos estrategia escrita",
    "No medimos: faltan indicadores de gestión",
    "El dueño/gerente no tiene tiempo para gestionar",
    "Todo depende de la cabeza de pocas personas",
    "Alta rotación de personal",
    "Falta capacitación del equipo",
    "Cuesta atraer y retener buen talento",
    "No hay roles ni funciones claras",
    "Poca tecnología o sistemas de apoyo",
    "Capital de trabajo limitado",
    "Infraestructura o equipos antiguos",
    "Dependemos de pocos proveedores",
    "Marca poco conocida fuera de nuestros clientes",
    "Poca presencia digital y en redes",
    "Dependemos de muy pocos clientes",
    "No hacemos seguimiento postventa",
    "Costos altos o poco controlados",
  ],
  "foda.amenazas": [
    "Competencia más grande o con más recursos",
    "Entrada de competidores nuevos o extranjeros",
    "Guerra de precios en el rubro",
    "Competidores que copian nuestra propuesta",
    "Alza de costos (insumos, arriendo, sueldos)",
    "Incertidumbre económica del país",
    "Variaciones del tipo de cambio",
    "Baja en el poder de compra de los clientes",
    "Clientes cada vez más exigentes",
    "Dependencia de pocos clientes o proveedores",
    "Estacionalidad: meses fuertes y meses débiles",
    "Cambios en los gustos del consumidor",
    "Cambios en regulación o normativa",
    "Cambios tecnológicos rápidos",
    "Delincuencia o inseguridad",
    "Escasez de mano de obra calificada",
  ],
  obj: [
    "Aumentar las ventas en un __% en los próximos 12 meses",
    "Aumentar la participación de mercado de __% a __%",
    "Abrir __ nuevos puntos de venta o sucursales",
    "Lanzar __ productos o servicios nuevos",
    "Sumar __ clientes nuevos al año",
    "Aumentar el ticket promedio de compra en __%",
    "Subir el margen operacional de __% a __%",
    "Reducir los costos operativos en __%",
    "Reducir mermas o desperdicios en __%",
    "Mejorar el flujo de caja y la cobranza",
    "Mejorar la satisfacción del cliente de __ a __",
    "Aumentar la recompra de clientes en __%",
    "Reducir los reclamos o devoluciones en __%",
    "Subir la retención de clientes a __%",
    "Reducir la rotación de personal a menos de __%",
    "Capacitar al __% del equipo este año",
    "Digitalizar el __% de los procesos clave",
    "Cumplir el __% de las entregas a tiempo",
  ],
  estr: [
    "Expandirnos a nuevas regiones o comunas",
    "Lanzar nuevos productos o servicios",
    "Fidelizar a los clientes actuales",
    "Fortalecer la marca y la presencia digital",
    "Mejorar y digitalizar nuestros procesos",
    "Competir por valor y servicio, no solo por precio",
    "Crear alianzas con otras empresas",
    "Mejorar la experiencia y el servicio al cliente",
    "Capacitar y fortalecer al equipo",
    "Abrir nuevos canales de venta (online, distribuidores)",
    "Optimizar costos y productividad",
    "Diversificar a nuevos segmentos de clientes",
    "Enfocarnos en un nicho y ser los mejores ahí",
    "Profesionalizar la gestión y el control",
    "Mejorar la calidad y estandarizar",
    "Automatizar tareas repetitivas",
  ],
  inic: [
    "Implementar un CRM para gestionar clientes",
    "Rediseñar el sitio web y activar la venta online",
    "Plan de marketing digital (redes y pauta)",
    "Programa de capacitación al equipo",
    "Digitalizar pedidos, inventario o facturación",
    "Plan de fidelización y postventa",
    "Abrir un nuevo local o bodega",
    "Revisión de precios y estructura de costos",
    "Programa de mejora de la calidad",
    "Plan de seguridad y prevención de riesgos",
    "Definir perfiles de cargo y funciones",
    "Implementar indicadores y un tablero de control",
    "Programa de bienestar y clima laboral",
    "Buscar alianzas o nuevos proveedores",
    "Certificaciones o postulación a fondos (CORFO/Sercotec)",
  ],
  kpi: [
    "Ventas mensuales ($)",
    "Crecimiento de ventas (%)",
    "Margen operacional (%)",
    "Participación de mercado (%)",
    "Ticket promedio de compra ($)",
    "Satisfacción del cliente (NPS / encuesta)",
    "Cumplimiento de entregas a tiempo (%)",
    "Clientes nuevos por mes",
    "Tasa de recompra o retención (%)",
    "Reclamos o devoluciones (N°)",
    "Rotación de personal (%)",
    "Ausentismo (%)",
    "Horas de capacitación por persona",
    "Productividad por persona",
    "Mermas o desperdicios (%)",
    "Días de cobranza promedio",
  ],
  seg: [
    "Reunión semanal de avance operativo",
    "Revisión mensual de indicadores (KPIs)",
    "Comité estratégico trimestral",
    "Ajuste de prioridades cada semestre",
    "Revisión estratégica completa una vez al año",
    "Tablero visible con los indicadores clave",
    "Un responsable de seguimiento por cada meta",
    "Reunión de cierre y aprendizajes cada trimestre",
  ],
  "rrhh.evp": [
    "Sueldo justo y competitivo",
    "Bonos por cumplimiento de metas",
    "Desarrollo de carrera y posibilidad de ascender",
    "Capacitación y aprendizaje continuo",
    "Buen ambiente y trato cercano",
    "Flexibilidad y equilibrio con la vida personal",
    "Estabilidad y proyección",
    "Un trabajo con propósito y sentido",
    "Reconocimiento al buen desempeño",
    "Beneficios (colación, movilización, seguro)",
  ],
};

/** Ejemplos (chips) para los campos redactados; al tocar, rellenan el texto. */
// Cada ejemplo es [texto, rubro]; el rubro se usa para marcar/ordenar "★ para
// tu rubro" según el sector de la empresa.
export const EJEMPLOS: Record<string, [string, string][]> = {
  "foda.desafio": [
    [
      "Crecer sin perder la cercanía con el cliente que nos hizo conocidos.",
      "general",
    ],
    ["Ordenar y profesionalizar la gestión para poder escalar.", "general"],
    ["Dejar de depender de pocas personas clave.", "general"],
    [
      "Diferenciarnos por servicio para no competir solo por precio.",
      "servicios",
    ],
    [
      "Digitalizar la operación y empezar a medir lo que hacemos.",
      "tecnología",
    ],
    ["Aumentar la rentabilidad sin tener que subir los precios.", "general"],
    ["Atraer y retener buen talento en un mercado competitivo.", "general"],
    ["Hacer que el negocio funcione sin depender del dueño.", "general"],
    ["Profesionalizar el área de personas / RRHH.", "general"],
    ["Recuperar margen frente al alza de costos.", "general"],
    ["Ordenar las finanzas y separar la caja del dueño.", "general"],
    ["Construir una marca reconocida más allá del boca a boca.", "general"],
    [
      "Formalizar y estandarizar la calidad del producto o servicio.",
      "producción",
    ],
    ["Pasar de apagar incendios a trabajar con planificación.", "general"],
  ],
  "id.proposito": [
    [
      "Que cada barrio tenga pan fresco y un lugar cálido donde encontrarse.",
      "alimentos",
    ],
    [
      "Que cualquier pyme acceda a herramientas de gestión que antes solo tenían las grandes empresas.",
      "servicios tecnología",
    ],
    [
      "Ayudar a las familias a vivir en hogares más cómodos, seguros y a su medida.",
      "productos hogar",
    ],
    ["Que cada cliente se sienta cuidado y escuchado de verdad.", "servicios"],
    [
      "Mejorar la salud y el bienestar de nuestra comunidad con cercanía y profesionalismo.",
      "salud",
    ],
    [
      "Crear empleo de calidad y oportunidades de desarrollo en nuestra región.",
      "industrial",
    ],
    [
      "Cuidar el medio ambiente mientras hacemos crecer un negocio rentable.",
      "sostenibilidad",
    ],
    ["Hacer accesible la educación de calidad para más personas.", "educación"],
    [
      "Impulsar el crecimiento de nuestros clientes entregándoles más que un producto: una solución.",
      "consultoría",
    ],
    [
      "Conectar a los productores locales con quienes valoran lo hecho cerca.",
      "alimentos retail",
    ],
    [
      "Entregar tranquilidad resolviendo bien y a la primera.",
      "servicios técnicos",
    ],
  ],
  "id.mision": [
    [
      "Fabricamos muebles a medida para hogares y oficinas, combinando diseño propio con la entrega más rápida del mercado.",
      "producción",
    ],
    [
      "Brindamos servicios contables y tributarios a pymes, con un trato cercano y respuestas claras en lenguaje simple.",
      "servicios profesionales",
    ],
    [
      "Entregamos soluciones logísticas confiables a empresas de la región, cumpliendo siempre los plazos comprometidos.",
      "logística",
    ],
    [
      "Ofrecemos alimentos frescos y de calidad a las familias de nuestra comuna, con el mejor servicio del barrio.",
      "retail alimentos",
    ],
    [
      "Diseñamos y desarrollamos software a la medida de cada cliente, simplificando su día a día.",
      "tecnología",
    ],
    [
      "Construimos y remodelamos espacios con altos estándares de calidad y cumplimiento de plazos.",
      "construcción",
    ],
    [
      "Brindamos atención de salud cercana y oportuna a las personas de nuestra comunidad.",
      "salud",
    ],
    [
      "Asesoramos a empresas para que crezcan de forma ordenada y rentable.",
      "consultoría",
    ],
    [
      "Ofrecemos experiencias gastronómicas memorables con ingredientes de calidad y servicio cálido.",
      "gastronomía",
    ],
    [
      "Comercializamos productos de ferretería y construcción para maestros y hogares, con stock y asesoría en el mostrador.",
      "comercio ferretería",
    ],
    [
      "Reparamos y mantenemos vehículos con diagnóstico honesto y precios claros.",
      "automotriz",
    ],
    [
      "Ofrecemos servicios de belleza y cuidado personal en un ambiente cálido y cercano.",
      "belleza",
    ],
    [
      "Transportamos la carga de nuestros clientes con seguridad, puntualidad y seguimiento.",
      "transporte",
    ],
    [
      "Producimos y vendemos productos agrícolas frescos, cuidando el origen y la calidad.",
      "agrícola alimentos",
    ],
    [
      "Brindamos servicios de aseo y mantención para empresas y comunidades, con personal confiable.",
      "servicios aseo",
    ],
    [
      "Confeccionamos prendas y uniformes a pedido, con buena terminación y cumplimiento.",
      "textil",
    ],
    [
      "Formamos y capacitamos a personas para mejorar su empleabilidad y desarrollo.",
      "educación",
    ],
  ],
  "id.vision": [
    [
      "Hacia 2030, ser la pyme de muebles a medida preferida de la Región Metropolitana, reconocida por su diseño y cumplimiento.",
      "producción",
    ],
    [
      "Convertirnos en el estudio contable de referencia para pymes de la zona centro hacia 2028.",
      "servicios",
    ],
    [
      "Ser reconocidos como la empresa de logística más confiable de la región en los próximos 5 años.",
      "logística",
    ],
    [
      "Liderar la venta de alimentos saludables en nuestra comuna, con 3 locales operando hacia 2030.",
      "retail",
    ],
    [
      "Convertirnos en el proveedor tecnológico preferido de las pymes del rubro hacia 2028.",
      "tecnología",
    ],
    [
      "Ser el centro de salud de confianza de nuestra comuna, ampliando nuestra cobertura hacia 2030.",
      "salud",
    ],
    [
      "Ser la constructora de mediana escala más confiable de la región hacia 2030.",
      "construcción",
    ],
    [
      "Posicionarnos como el referente gastronómico de nuestra zona en los próximos 5 años.",
      "gastronomía",
    ],
    [
      "Duplicar nuestras ventas y ser el mejor lugar para trabajar del rubro hacia 2030.",
      "general",
    ],
    [
      "Consolidarnos como la distribuidora líder de la zona sur hacia 2028.",
      "comercio",
    ],
  ],
  pv: [
    [
      "Calidad de empresa grande con el trato cercano y la flexibilidad de una pyme.",
      "general",
    ],
    [
      "Entregamos en la mitad del tiempo que la competencia, sin subir el precio.",
      "producción logística",
    ],
    [
      "Atención personal: siempre hablas con la misma persona, que conoce tu caso.",
      "servicios",
    ],
    [
      "Resolvemos a la primera, sin que tengas que volver a llamar.",
      "servicios técnicos",
    ],
    ["Productos hechos a tu medida, no soluciones estándar.", "producción"],
    [
      "Precios justos y transparentes, sin letra chica ni sorpresas.",
      "general",
    ],
    [
      "Te acompañamos como un socio, no como un proveedor más.",
      "consultoría servicios",
    ],
    ["Lo más fresco y local, en tu mesa el mismo día.", "alimentos"],
    ["Tecnología simple que cualquiera usa, sin manuales.", "tecnología"],
    ["Cumplimos los plazos comprometidos, siempre.", "construcción logística"],
    [
      "Todo lo que necesitas en un solo lugar, con asesoría incluida.",
      "comercio ferretería",
    ],
    ["Te ahorramos tiempo: nos hacemos cargo de principio a fin.", "servicios"],
    ["Garantía real: si algo falla, lo resolvemos sin costo.", "general"],
  ],
};

/** Valores sugeridos: [nombre, conducta observable]. */
export const VALORES_SUGERIDOS: [string, string][] = [
  [
    "Cumplimiento",
    "Cumplimos lo que prometemos al cliente; si algo falla, avisamos a tiempo.",
  ],
  ["Cercanía", "Conocemos a nuestros clientes y los escuchamos de verdad."],
  ["Honestidad", "Decimos la verdad aunque incomode, también al cliente."],
  ["Calidad", "No entregamos nada que no compraríamos nosotros mismos."],
  ["Excelencia", "Buscamos hacerlo bien a la primera y mejorar siempre."],
  ["Seguridad", "Ninguna meta justifica poner en riesgo a una persona."],
  [
    "Trabajo en equipo",
    "Pedimos y ofrecemos ayuda; el resultado del equipo está sobre el individual.",
  ],
  ["Innovación", "Probamos cosas nuevas y aprendemos rápido del error."],
  ["Respeto", "Tratamos a todos por igual, sin importar el cargo."],
  [
    "Responsabilidad",
    "Cada uno se hace cargo de sus compromisos y resultados.",
  ],
  [
    "Orientación al cliente",
    "Tomamos decisiones pensando primero en el cliente.",
  ],
  [
    "Transparencia",
    "Compartimos la información que el equipo necesita para decidir.",
  ],
  ["Compromiso", "Damos un paso más cuando hace falta."],
  ["Sostenibilidad", "Cuidamos el entorno y a la comunidad en cada decisión."],
  ["Empatía", "Nos ponemos en el lugar del cliente y del compañero."],
  ["Puntualidad", "Llegamos y entregamos a la hora comprometida."],
  ["Lealtad", "Cuidamos a la empresa y a las personas, dentro y fuera."],
  ["Agilidad", "Respondemos rápido y sin trámites innecesarios."],
  ["Servicio", "Estar para ayudar es nuestra primera reacción."],
  ["Confianza", "Cumplimos nuestra palabra; se puede contar con nosotros."],
  ["Pasión", "Hacemos las cosas con energía y orgullo por lo que somos."],
  ["Mejora continua", "Revisamos lo que hacemos y buscamos hacerlo mejor."],
  ["Colaboración", "Trabajamos entre áreas sin competir internamente."],
  ["Disciplina", "Hacemos lo que hay que hacer, aunque cueste."],
  ["Humildad", "Escuchamos, reconocemos errores y aprendemos."],
  ["Iniciativa", "No esperamos que nos digan: proponemos y actuamos."],
  ["Rigor", "Cuidamos los detalles y no dejamos cabos sueltos."],
  ["Cuidado", "Cuidamos a las personas, los recursos y los tiempos."],
  ["Flexibilidad", "Nos adaptamos a lo que cada cliente necesita."],
  ["Perseverancia", "No nos rendimos ante el primer obstáculo."],
];

/** Puente a RR.HH.: áreas/módulos a los que alimenta cada objetivo. */
export const RRHH_AREAS = [
  "Selección/Perfiles",
  "Capacitación",
  "Compensaciones",
  "Desempeño",
  "Cultura/Onboarding",
];

/** Capacidades sugeridas por objetivo (chips). */
export const RRHH_CAPS = [
  "Contratar un nuevo cargo especializado",
  "Capacitar al equipo actual en nuevas habilidades",
  "Formar y fortalecer a las jefaturas",
  "Desarrollar habilidades de venta y servicio",
  "Retener al talento clave",
  "Definir un plan de sucesión",
  "Incorporar un perfil técnico o digital",
  "Sumar personas para la nueva operación",
  "Fortalecer el liderazgo del equipo",
];
