import {
  Campaign,
  CrmDeal,
  EmailTemplate,
  InboxThread,
  Lead,
  LeadList,
  Mailbox,
  Niche,
  OutreachState,
  SequenceStep,
  SequenceTemplate,
  ServiceOffer,
  SuppressionEntry,
} from '../types/outreach';

const INITIAL_HIGHLIGHT_LEADS: Lead[] = [
  {
    id: 'lead-1',
    company: 'Horizonte Propiedades',
    domain: 'horizontebienes.example',
    firstName: 'Valeria',
    lastName: 'Mendoza',
    role: 'Directora Comercial',
    email: 'valeria@horizontebienes.example',
    verificationStatus: 'valid',
    niche: 'Inmobiliarias',
    avatar: 'Agencia mediana',
    city: 'Monterrey',
    country: 'MX',
    listIds: ['list-1'],
  },
  {
    id: 'lead-2',
    company: 'Clínica Dental Valle',
    domain: 'dentalvalle.example',
    firstName: 'Lucía',
    lastName: 'Paredes',
    role: 'Socia Fundadora',
    email: 'direccion@dentalvalle.example',
    verificationStatus: 'role-based',
    niche: 'Clínicas privadas',
    avatar: 'Agenda manual',
    city: 'Bogotá',
    country: 'CO',
    listIds: ['list-2'],
  },
  {
    id: 'lead-3',
    company: 'Estudio Norte Arquitectura',
    domain: 'estudionorte.example',
    firstName: 'Martín',
    lastName: 'Salgado',
    role: 'Director de Proyectos',
    email: 'msalgado@estudionorte.example',
    verificationStatus: 'valid',
    niche: 'Constructoras',
    avatar: 'Estudio residencial',
    city: 'Córdoba',
    country: 'AR',
    listIds: ['list-1'],
  },
  {
    id: 'lead-4',
    company: 'Pulso Creativo',
    domain: 'pulsocreativo.example',
    firstName: 'Andrés',
    lastName: 'Navarro',
    role: 'CEO',
    email: 'andres@pulsocreativo.example',
    verificationStatus: 'catch-all',
    niche: 'Agencias',
    avatar: 'Sin área técnica',
    city: 'Madrid',
    country: 'ES',
    listIds: [],
  },
  {
    id: 'lead-5',
    company: 'Logística Austral',
    domain: 'logisticaaustral.example',
    firstName: 'Camila',
    lastName: 'Rojas',
    role: 'Gerente de Operaciones',
    email: 'crojas@logisticaaustral.example',
    verificationStatus: 'suppressed',
    niche: 'Servicios industriales',
    avatar: 'Flota y rutas',
    city: 'Santiago',
    country: 'CL',
    listIds: [],
  },
];

// Deterministic realistic B2B demo leads so total = 148 across niches
// Counts: Inmobiliarias=42, Clínicas privadas=38, Constructoras=41, Servicios industriales=21, Agencias=6 => 148 total
// Suppressed = 6 (1 highlight + 5 generated), Valid syntax = 134, Role-based/Catch-all = 8
function buildGeneratedLeads(): Lead[] {
  const specs: Array<{
    niche: string;
    avatar: string;
    count: number;
    cities: Array<[string, string]>;
    companies: string[];
    roles: string[];
  }> = [
    {
      niche: 'Inmobiliarias',
      avatar: 'Agencia mediana',
      count: 41, // +1 highlight = 42
      cities: [
        ['Monterrey', 'MX'],
        ['Guadalajara', 'MX'],
        ['Ciudad de México', 'MX'],
        ['Medellín', 'CO'],
        ['Querétaro', 'MX'],
      ],
      companies: [
        'Bienes Raíces Altavista',
        'Grupo Urbano Sur',
        'Habitat Selecto',
        'Inmobiliaria Sierra Madre',
        'Capital Metropolitano',
        'Casa Nueva Propiedades',
        'Vértice Bienes Raíces',
        'Avenida Real Inmuebles',
        'Torre Blanca Asesores',
        'Nexo Residencial',
      ],
      roles: ['Director Comercial', 'Gerente de Ventas', 'Socio Director', 'Coordinador de Portales'],
    },
    {
      niche: 'Clínicas privadas',
      avatar: 'Agenda manual',
      count: 37, // +1 highlight = 38
      cities: [
        ['Bogotá', 'CO'],
        ['Lima', 'PE'],
        ['Ciudad de México', 'MX'],
        ['Santiago', 'CL'],
        ['San José', 'CR'],
      ],
      companies: [
        'Centro Médico San Lucas',
        'Clínica Oftalmológica Norte',
        'Instituto Integral Salud',
        'Odontología Avanzada Sur',
        'Centro de Especialidades Vital',
        'Clínica Dermatológica Prisma',
        'Consultorios Médicos El Prado',
        'Red Dental Cordillera',
        'Fisioterapia y Bienestar Integral',
        'Unidad Diagnóstica Santa Fe',
      ],
      roles: ['Director Médico', 'Gerente de Clínica', 'Administrador General', 'Socio Fundador'],
    },
    {
      niche: 'Constructoras',
      avatar: 'Estudio residencial',
      count: 40, // +1 highlight = 41
      cities: [
        ['Córdoba', 'AR'],
        ['Buenos Aires', 'AR'],
        ['Monterrey', 'MX'],
        ['Puebla', 'MX'],
        ['Montevideo', 'UY'],
      ],
      companies: [
        'Constructora Andina',
        'Obras Civiles del Valle',
        'Arquitectura & Espacio Studio',
        'Desarrollos Urbanos Pacífico',
        'Estudio Estructural Sur',
        'Grupo Edificador Central',
        'Ingeniería y Proyectos Delta',
        'Taller de Arquitectura Moderna',
        'Edificaciones Roble',
        'Cimientos del Norte',
      ],
      roles: ['Director de Obra', 'Socio Arquitecto', 'Gerente de Proyectos', 'Jefe de Presupuestos'],
    },
    {
      niche: 'Servicios industriales',
      avatar: 'Flota y rutas',
      count: 20, // +1 highlight = 21
      cities: [
        ['Santiago', 'CL'],
        ['Monterrey', 'MX'],
        ['Valparaíso', 'CL'],
        ['Quito', 'EC'],
      ],
      companies: [
        'Transportes del Pacífico',
        'Mantenimiento Industrial Alfa',
        'Maquinaria y Servicios Sur',
        'Operadora Logística Andes',
        'Soluciones Técnicas Industriales',
        'Servicios de Flota Nacional',
      ],
      roles: ['Gerente de Operaciones', 'Director de Planta', 'Jefe de Logística'],
    },
    {
      niche: 'Agencias',
      avatar: 'Sin área técnica',
      count: 5, // +1 highlight = 6
      cities: [
        ['Madrid', 'ES'],
        ['Barcelona', 'ES'],
        ['Ciudad de México', 'MX'],
      ],
      companies: [
        'Estudio Creativo Brújula',
        'Agencia Impulso Digital',
        'Marca & Estrategia Studio',
        'Colectivo Visual Norte',
        'Factoría de Contenidos',
      ],
      roles: ['Director Creativo', 'CEO', 'Account Lead'],
    },
  ];

  const firstNames = [
    'Sofía', 'Diego', 'Mateo', 'Valentina', 'Sebastián', 'Mariana', 'Nicolás', 'Fernanda',
    'Joaquín', 'Paula', 'Tomás', 'Carolina', 'Emilio', 'Daniela', 'Gabriel', 'Renata',
  ];
  const lastNames = [
    'Gómez', 'Fernández', 'Morales', 'Castillo', 'Herrera', 'Vargas', 'Ortega', 'Ríos',
    'Silva', 'Romero', 'Delgado', 'Acosta', 'Ibarra', 'Medina', 'Pérez', 'Suárez',
  ];

  const result: Lead[] = [];
  let idx = 6;
  let suppressedAdded = 0;
  let nonValidAdded = 0;

  for (const spec of specs) {
    for (let i = 0; i < spec.count; i++) {
      const fn = firstNames[(idx + i) % firstNames.length];
      const ln = lastNames[(idx * 3 + i) % lastNames.length];
      const baseCompany = spec.companies[i % spec.companies.length];
      const suffix = i >= spec.companies.length ? ` ${Math.floor(i / spec.companies.length) + 1}` : '';
      const company = `${baseCompany}${suffix}`;
      const slug = company
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '');
      const domain = `${slug}.example`;
      const [city, country] = spec.cities[i % spec.cities.length];
      const role = spec.roles[i % spec.roles.length];
      const fnClean = fn.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

      let verificationStatus: Lead['verificationStatus'] = 'valid';
      if (suppressedAdded < 5 && i === spec.count - 1) {
        verificationStatus = 'suppressed';
        suppressedAdded++;
      } else if (nonValidAdded < 6 && i % 19 === 4) {
        verificationStatus = nonValidAdded % 2 === 0 ? 'role-based' : 'catch-all';
        nonValidAdded++;
      }

      const emailPrefix = verificationStatus === 'role-based' ? 'contacto' : `${fnClean}.${ln.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}`;

      result.push({
        id: `lead-${idx}`,
        company,
        domain,
        firstName: fn,
        lastName: ln,
        role,
        email: `${emailPrefix}@${domain}`,
        verificationStatus,
        niche: spec.niche,
        avatar: i % 3 === 2 && spec.niche === 'Inmobiliarias' ? 'Desarrolladora con proyectos' : spec.avatar,
        city,
        country,
        listIds: i < 4 ? ['list-1'] : [],
      });
      idx++;
    }
  }

  return result;
}

const ALL_LEADS: Lead[] = [...INITIAL_HIGHLIGHT_LEADS, ...buildGeneratedLeads()];

const INITIAL_LEAD_LISTS: LeadList[] = [
  {
    id: 'list-1',
    name: 'Prioridad Q1 — Web + WhatsApp',
    description: 'Empresas seleccionadas manualmente en Monterrey, Bogotá y Córdoba.',
    createdAt: '2026-12-01',
  },
  {
    id: 'list-2',
    name: 'Clínicas con agenda manual',
    description: 'Consultorios con alta carga administrativa en citas.',
    createdAt: '2026-12-05',
  },
];

const INITIAL_NICHES: Niche[] = [
  {
    id: 'niche-1',
    name: 'Inmobiliarias',
    status: 'Activo',
    region: 'México, Colombia · Ciudades principales',
    hypothesis: 'Catálogo lento o captura manual de leads',
    servicesLabel: 'Página web + Asistente WhatsApp',
    description: 'Agencias y desarrolladoras inmobiliarias que gestionan propiedades y consultas comerciales.',
    summaryAvatarText: 'Avatar: Agencias medianas que necesitan catálogo web y captación automatizada por WhatsApp.',
    leadsCount: 42,
    avatars: [
      {
        id: 'av-1',
        name: 'Agencia mediana (5–20 asesores)',
        leadsCount: 31,
        needs: 'Necesidades potenciales: portal de propiedades rápido, formulario de cotización y filtro inicial en WhatsApp.',
        offerLabel: 'Oferta: Web 180 USD',
      },
      {
        id: 'av-2',
        name: 'Desarrolladora con proyectos',
        leadsCount: 11,
        needs: 'Necesidades potenciales: panel de seguimiento de interesados y automatización de citas.',
        offerLabel: 'Oferta: Sistema a medida',
      },
    ],
  },
  {
    id: 'niche-2',
    name: 'Clínicas privadas',
    status: 'Activo',
    region: 'Latam · Bogotá, CDMX, Lima, Santiago',
    hypothesis: 'Confirmación manual de citas y ausentismo de pacientes',
    servicesLabel: 'Automatizaciones y WhatsApp',
    description: 'Clínicas y centros médicos con agenda manual que requieren gestión de citas y recordatorios.',
    summaryAvatarText: 'Avatar: Consultorios con agenda manual que requieren gestión de citas y recordatorios.',
    leadsCount: 38,
    avatars: [
      {
        id: 'av-3',
        name: 'Agenda manual (1–6 consultorios)',
        leadsCount: 38,
        needs: 'Necesidades potenciales: recordatorios automáticos por WhatsApp y panel de reservas para recepción.',
        offerLabel: 'Oferta: Automatizaciones',
      },
    ],
  },
  {
    id: 'niche-3',
    name: 'Constructoras',
    status: 'Activo',
    region: 'Argentina y México · Córdoba, Monterrey',
    hypothesis: 'Falta de portafolio digital claro para captar licitaciones o clientes privados',
    servicesLabel: 'Página web profesional (180 USD ref.)',
    description: 'Constructoras y estudios de arquitectura que requieren portafolio profesional y solicitudes de presupuesto.',
    summaryAvatarText: 'Avatar: Estudios que requieren portafolio profesional y solicitudes de presupuesto.',
    leadsCount: 41,
    avatars: [
      {
        id: 'av-4',
        name: 'Estudio residencial y comercial',
        leadsCount: 28,
        needs: 'Necesidades potenciales: web profesional con galería de obras y formulario de presupuesto.',
        offerLabel: 'Oferta: Web 180 USD',
      },
      {
        id: 'av-5',
        name: 'Constructora de obra civil',
        leadsCount: 13,
        needs: 'Necesidades potenciales: portal corporativo y control interno de subcontratistas.',
        offerLabel: 'Oferta: Sistema a medida',
      },
    ],
  },
  {
    id: 'niche-4',
    name: 'Servicios industriales',
    status: 'Activo',
    region: 'Chile y México · Santiago, Monterrey',
    hypothesis: 'Operación en planillas dispersas sin trazabilidad de órdenes',
    servicesLabel: 'Sistemas personalizados',
    description: 'Operadores de flota, mantenimiento y servicios industriales interesados en paneles internos.',
    summaryAvatarText: 'Avatar: Operadores con alta carga operativa interesados en paneles internos.',
    leadsCount: 27,
    avatars: [
      {
        id: 'av-6',
        name: 'Flota y rutas / Operación técnica',
        leadsCount: 27,
        needs: 'Necesidades potenciales: tablero interno de órdenes de servicio, clientes y facturación.',
        offerLabel: 'Oferta: Sistema a medida',
      },
    ],
  },
];

const INITIAL_SERVICES: ServiceOffer[] = [
  {
    id: 'srv-1',
    codeLabel: 'Oferta 1',
    title: 'Página web profesional',
    priceLabel: '180 USD ref.',
    bullets: [
      'Dominio propio y hosting durante 1 año',
      'Certificado SSL y redacción SEO inicial',
      'Formulario de solicitud de cotización',
      'Botón de WhatsApp y diseño móvil',
      'Prototipo objetivo en 3 días (según alcance)',
      'Código propiedad del cliente · Garantía 30 días',
    ],
  },
  {
    id: 'srv-2',
    codeLabel: 'Oferta 2',
    title: 'Sistemas personalizados',
    priceLabel: 'Según diagnóstico',
    bullets: [
      'Paneles de clientes y administración',
      'Gestión de pagos y reservas / citas',
      'Plataformas web y portales internos',
      'Automatización de procesos operativos',
      'Arquitectura a medida por empresa',
    ],
  },
  {
    id: 'srv-3',
    codeLabel: 'Oferta 3',
    title: 'Automatizaciones y WhatsApp',
    priceLabel: 'Diagnóstico 30 min',
    bullets: [
      'Asistentes automatizados de WhatsApp',
      'Recordatorios y notificaciones automáticas',
      'Flujos de trabajo conectados a CRM',
      'Diagnóstico inicial de 30 min sin compromiso',
    ],
  },
];

const INITIAL_STEPS: SequenceStep[] = [
  {
    id: 'step-1',
    stepNumber: 1,
    dayOffset: 0,
    label: 'Email 1 · Día 0 · Primer contacto',
    subject: 'Propuesta web para {{companyName}} en {{city}}',
    body: 'Hola {{firstName}},\n\nVimos el sitio actual de {{companyName}} en {{city}}. En Cacique desarrollamos portales para {{niche}} con formulario de cotización y filtro por WhatsApp.\n\n¿Te gustaría recibir una propuesta breve esta semana?',
    active: true,
  },
  {
    id: 'step-2',
    stepNumber: 2,
    dayOffset: 3,
    label: 'Email 2 · Día 3 · Seguimiento',
    subject: 'Re: Propuesta web para {{companyName}}',
    body: 'Hola {{firstName}},\n\nTe escribo por si se te pasó mi correo anterior. Podemos armar un prototipo inicial para {{companyName}} en 3 días sin compromiso.\n\n¿Tiene sentido que te envíe 2 referencias de {{niche}}?',
    active: true,
  },
  {
    id: 'step-3',
    stepNumber: 3,
    dayOffset: 7,
    label: 'Email 3 · Día 7 · Cierre breve',
    subject: '¿Cerramos el diagnóstico para {{companyName}}?',
    body: 'Hola {{firstName}},\n\nSi ahora no es prioridad para {{companyName}}, no te molesto más. Si en algún momento revisan su captación en {{city}}, aquí quedo a disposición.\n\nSaludos.',
    active: true,
  },
];

const INITIAL_CAMPAIGNS: Campaign[] = [
  {
    id: 'camp-1',
    name: 'Inmobiliarias Latam · Web + WhatsApp Q1',
    status: 'Borrador',
    nicheId: 'niche-1',
    nicheName: 'Inmobiliarias',
    avatarName: 'Agencias medianas',
    serviceId: 'srv-1',
    serviceName: 'Página web profesional (180 USD ref.)',
    mailboxIds: ['mb-1', 'mb-2'],
    recipientIds: ALL_LEADS.slice(0, 25).map((l) => l.id),
    steps: INITIAL_STEPS,
    schedule: {
      days: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'],
      startTime: '09:00',
      endTime: '17:00',
      timezone: 'America/Mexico_City',
      dailyLimit: 50,
      intervalMinutes: 8,
    },
    sentToday: 0,
    totalSent: 0,
    repliesCount: 0,
    bouncesCount: 0,
    createdAt: '2026-12-10',
  },
  {
    id: 'camp-2',
    name: 'Clínicas Privadas · Agenda y Recordatorios',
    status: 'Borrador',
    nicheId: 'niche-2',
    nicheName: 'Clínicas privadas',
    avatarName: 'Agenda manual (1–6 consultorios)',
    serviceId: 'srv-3',
    serviceName: 'Automatizaciones y WhatsApp (Diagnóstico 30 min)',
    mailboxIds: ['mb-1', 'mb-2'],
    recipientIds: ALL_LEADS.filter((l) => l.niche === 'Clínicas privadas').slice(0, 18).map((l) => l.id),
    steps: [
      {
        ...INITIAL_STEPS[0],
        id: 'c2-s1',
        subject: 'Recordatorios de citas para {{companyName}}',
        body: 'Hola {{firstName}},\n\nAyudamos a clínicas en {{city}} a reducir ausencias con recordatorios automáticos por WhatsApp.\n\n¿Conversamos 15 minutos esta semana?',
      },
      {
        ...INITIAL_STEPS[1],
        id: 'c2-s2',
        subject: 'Re: Recordatorios de citas para {{companyName}}',
      },
    ],
    schedule: {
      days: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'],
      startTime: '09:00',
      endTime: '17:00',
      timezone: 'America/Bogota',
      dailyLimit: 40,
      intervalMinutes: 10,
    },
    sentToday: 0,
    totalSent: 0,
    repliesCount: 0,
    bouncesCount: 0,
    createdAt: '2026-12-12',
  },
];

const INITIAL_SEQUENCES: SequenceTemplate[] = [
  {
    id: 'seq-1',
    name: 'Web + WhatsApp · 3 pasos (7 días)',
    nicheName: 'Inmobiliarias',
    description: 'Secuencia directa orientada a agencias con portal desactualizado o atención manual.',
    steps: INITIAL_STEPS,
  },
  {
    id: 'seq-2',
    name: 'Diagnóstico Sistemas · 2 pasos',
    nicheName: 'Servicios industriales',
    description: 'Secuencia consultiva para ofrecer paneles internos y automatización operativa.',
    steps: INITIAL_STEPS.slice(0, 2),
  },
];

const INITIAL_TEMPLATES: EmailTemplate[] = [
  {
    id: 'tpl-1',
    name: 'Primer contacto — Web 180 USD',
    category: 'Primer contacto',
    subject: 'Propuesta web para {{companyName}} en {{city}}',
    body: 'Hola {{firstName}}, vimos el sitio actual de {{companyName}} en {{city}}. En Cacique desarrollamos portales para {{niche}} con formulario de cotización y filtro por WhatsApp. ¿Te gustaría recibir una propuesta?',
  },
  {
    id: 'tpl-2',
    name: 'Seguimiento breve — Prototipo 3 días',
    category: 'Seguimiento',
    subject: 'Re: Propuesta web para {{companyName}}',
    body: 'Hola {{firstName}}, te comparto que podemos preparar un prototipo inicial en 3 días para {{companyName}}. Avísame si te interesa revisarlo.',
  },
  {
    id: 'tpl-3',
    name: 'Diagnóstico de automatización WhatsApp',
    category: 'Automatización',
    subject: 'Filtro de consultas por WhatsApp para {{companyName}}',
    body: 'Hola {{firstName}}, trabajamos con equipos de {{niche}} para automatizar respuestas iniciales y agendar reuniones sin carga manual. ¿Coordinamos un diagnóstico de 30 min?',
  },
];

const INITIAL_INBOX_THREADS: InboxThread[] = [
  {
    id: 'thread-1',
    leadId: 'lead-1',
    company: 'Horizonte Propiedades',
    contactName: 'Valeria Mendoza',
    contactEmail: 'valeria@horizontebienes.example',
    nicheName: 'Inmobiliarias',
    category: 'Solicita precio',
    unread: true,
    sequenceStopped: true,
    messages: [
      {
        id: 'msg-1',
        sender: 'Cacique Outreach (Email 1)',
        isOutbound: true,
        label: 'Demostración',
        body: 'Hola Valeria, vimos el sitio actual de Horizonte Propiedades en Monterrey. En Cacique desarrollamos portales inmobiliarios con formulario de cotización y filtro por WhatsApp. ¿Te gustaría recibir una propuesta?',
        timestamp: 'Ayer · 10:14',
      },
      {
        id: 'msg-2',
        sender: 'Valeria Mendoza',
        isOutbound: false,
        label: 'Respuesta recibida',
        body: 'Hola, sí nos interesa renovar el portal web y ver cómo funciona el asistente de WhatsApp. ¿Cuál es la inversión aproximada y los tiempos?',
        timestamp: 'Hoy · 09:42',
      },
    ],
  },
  {
    id: 'thread-2',
    leadId: 'lead-3',
    company: 'Estudio Norte Arquitectura',
    contactName: 'Martín Salgado',
    contactEmail: 'msalgado@estudionorte.example',
    nicheName: 'Constructoras',
    category: 'Quiere una demo',
    unread: true,
    sequenceStopped: true,
    messages: [
      {
        id: 'msg-3',
        sender: 'Cacique Outreach (Email 1)',
        isOutbound: true,
        label: 'Demostración',
        body: 'Hola Martín, en Cacique ayudamos a estudios de arquitectura en Córdoba a mostrar su portafolio de obras con solicitud directa de presupuesto. ¿Te gustaría ver un ejemplo?',
        timestamp: 'Hace 2 días · 15:20',
      },
      {
        id: 'msg-4',
        sender: 'Martín Salgado',
        isOutbound: false,
        label: 'Respuesta recibida',
        body: '¿Podemos agendar una llamada de 15 minutos el jueves?',
        timestamp: 'Hoy · 11:05',
      },
    ],
  },
  {
    id: 'thread-3',
    leadId: 'lead-5',
    company: 'Logística Austral',
    contactName: 'Camila Rojas',
    contactEmail: 'crojas@logisticaaustral.example',
    nicheName: 'Servicios',
    category: 'Solicita baja',
    unread: true,
    sequenceStopped: true,
    messages: [
      {
        id: 'msg-5',
        sender: 'Cacique Outreach (Email 1)',
        isOutbound: true,
        label: 'Demostración',
        body: 'Hola Camila, ayudamos a operadores logísticos en Santiago a centralizar rutas y órdenes en paneles internos. ¿Conversamos?',
        timestamp: 'Hace 3 días · 09:30',
      },
      {
        id: 'msg-6',
        sender: 'Camila Rojas',
        isOutbound: false,
        label: 'Respuesta recibida',
        body: 'Por favor remover de la lista, gracias.',
        timestamp: 'Hoy · 08:19',
      },
    ],
  },
];

const INITIAL_CRM_DEALS: CrmDeal[] = [
  {
    id: 'deal-1',
    leadId: 'lead-4',
    company: 'Pulso Creativo',
    contactName: 'Andrés Navarro · Agencias',
    nicheName: 'Agencias',
    stage: 'Lead nuevo',
    interestOrAction: 'Interés: Sistema a medida',
    valueUsd: 950,
    notes: 'Requiere portal para clientes de su agencia sin equipo técnico interno.',
  },
  {
    id: 'deal-2',
    leadId: 'lead-1',
    company: 'Horizonte Propiedades',
    contactName: 'Valeria Mendoza · Inmobiliarias',
    nicheName: 'Inmobiliarias',
    stage: 'Respondió',
    interestOrAction: 'Interés: Web + WhatsApp',
    valueUsd: 420,
    notes: 'Pidió inversión aproximada y tiempos de implementación.',
  },
  {
    id: 'deal-3',
    leadId: 'lead-3',
    company: 'Estudio Norte',
    contactName: 'Martín Salgado · Constructoras',
    nicheName: 'Constructoras',
    stage: 'Demo solicitada',
    interestOrAction: 'Próxima acción: Llamada jue',
    valueUsd: 180,
    notes: 'Interesado en web profesional con portafolio de obras.',
  },
];

const INITIAL_MAILBOXES: Mailbox[] = [
  {
    id: 'mb-1',
    email: 'hola@cacique.example',
    provider: 'Instantly',
    status: 'Sin conectar',
    dailyLimit: 25,
    sentToday: 0,
    spf: 'Sin verificar',
    dkim: 'Sin verificar',
    dmarc: 'Sin verificar',
    bounceRate: 0.0,
    note: 'Instantly · Sin conectar',
  },
  {
    id: 'mb-2',
    email: 'comercial@cacique.example',
    provider: 'Google Workspace',
    status: 'Sin conectar',
    dailyLimit: 25,
    sentToday: 0,
    spf: 'Sin verificar',
    dkim: 'Sin verificar',
    dmarc: 'Sin verificar',
    bounceRate: 0.0,
    note: 'Google Workspace · Sin conectar',
  },
];

const INITIAL_SUPPRESSION: SuppressionEntry[] = [
  {
    id: 'sup-1',
    email: 'crojas@logisticaaustral.example',
    reason: 'Solicita baja',
    origin: 'Bandeja de entrada (demo)',
    addedAt: '2026-12-17',
  },
  {
    id: 'sup-2',
    email: 'info@constructoraantigua.example',
    reason: 'Rebote duro',
    origin: 'Validación MX (demo)',
    addedAt: '2026-12-11',
  },
  {
    id: 'sup-3',
    email: 'recepcion@clinicavieja.example',
    reason: 'Solicita baja',
    origin: 'Importación previa (demo)',
    addedAt: '2026-12-09',
  },
  {
    id: 'sup-4',
    email: 'gerencia@inmobiliariasur.example',
    reason: 'Manual',
    origin: 'Exclusión manual (demo)',
    addedAt: '2026-12-08',
  },
  {
    id: 'sup-5',
    email: 'ventas@serviciosnorte.example',
    reason: 'Rebote duro',
    origin: 'Validación MX (demo)',
    addedAt: '2026-12-06',
  },
  {
    id: 'sup-6',
    email: 'contacto@agenciaalfa.example',
    reason: 'Manual',
    origin: 'Cliente actual (demo)',
    addedAt: '2026-12-04',
  },
];

export const INITIAL_OUTREACH_STATE: OutreachState = {
  leads: ALL_LEADS,
  leadLists: INITIAL_LEAD_LISTS,
  niches: INITIAL_NICHES,
  services: INITIAL_SERVICES,
  campaigns: INITIAL_CAMPAIGNS,
  activeCampaignId: 'camp-1',
  sequences: INITIAL_SEQUENCES,
  templates: INITIAL_TEMPLATES,
  inboxThreads: INITIAL_INBOX_THREADS,
  crmDeals: INITIAL_CRM_DEALS,
  mailboxes: INITIAL_MAILBOXES,
  suppressionList: INITIAL_SUPPRESSION,
  integrations: {
    smtpConfigured: false,
    smtpProvider: 'Gmail OAuth 2.0',
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    smtpUser: '',
    instantlyConnected: false,
    instantlyApiKeyMasked: '',
    googleWorkspaceConnected: false,
    googleWorkspaceEmail: '',
    autoPauseBounceThreshold: 5,
    workspaceName: 'Cacique Software',
    workspaceSubtitle: 'Operación comercial',
  },
};
