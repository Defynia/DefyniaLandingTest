// Datos del sitio. Un producto se da de alta una sola vez con su fabricante y su solución,
// y aparece solo en la solución, en el fabricante y en el buscador (Paso 6 del documento de requerimientos).
// REVISIÓN: las descripciones cortas las redactó el equipo web; las validan los ingenieros de DEFYNIA (sesión 3).

export const SOLUTIONS = [
  {
    id: 'ciber', need: 'Proteger mi empresa de ataques', name: 'Ciberseguridad',
    problem: 'La mayoría de los ataques llega por internet o por el correo. Un solo incidente puede detener su operación y exponer su información.',
    subs: ['Seguridad perimetral', 'Protección de equipos', 'Correo electrónico', 'Identidades', 'Análisis de eventos'],
  },
  {
    id: 'redes', need: 'Conectar oficinas y sucursales', name: 'Redes y conectividad',
    problem: 'Sus oficinas, sucursales y personal necesitan una red rápida y estable, administrada con las mismas reglas en todos lados.',
    subs: ['Switching y routing', 'Redes inalámbricas', 'SD-WAN y sucursales'],
  },
  {
    id: 'infra', need: 'Modernizar servidores y almacenamiento', name: 'Infraestructura y Data Center',
    problem: 'Servidores que llegan al final de su vida útil y almacenamiento que ya no alcanza frenan las aplicaciones de su empresa.',
    subs: ['Servidores', 'Almacenamiento', 'Virtualización e hiperconvergencia'],
  },
  {
    id: 'respaldo', need: 'Proteger y recuperar mi información', name: 'Respaldo y continuidad operativa',
    problem: 'Una falla, un error o un ataque pueden borrar su información. Con respaldo y un plan de recuperación, su empresa vuelve a operar.',
    subs: ['Respaldo de información', 'Respaldo de Microsoft 365', 'Recuperación ante desastres'],
  },
  {
    id: 'productividad', need: 'Colaborar mejor y renovar licencias', name: 'Productividad y licenciamiento',
    problem: 'Licencias en orden y herramientas de colaboración para que su equipo trabaje desde cualquier lugar.',
    subs: ['Microsoft 365', 'Licenciamiento empresarial'],
  },
];

export const PRODUCTS = [
  {
    id: 'fortigate', name: 'FortiGate', brand: 'Fortinet', sol: 'ciber', sub: 'Seguridad perimetral',
    keys: 'firewall ngfw vpn sd-wan ztna perimetral',
    what: 'FortiGate es el firewall de Fortinet: un equipo que se coloca entre la red de su empresa e internet para decidir qué entra y qué sale, detener ataques y conectar sus oficinas y a su personal remoto de forma segura.',
    // Ficha completa aprobada en el documento de requerimientos (Paso 7)
    full: {
      why: 'La mayoría de los ataques llega por internet: sitios falsos, archivos infectados e intentos de entrar a su red. Un solo incidente puede detener su operación.',
      use: 'Controlar el uso de internet, bloquear ataques y virus, conectar sucursales y personal remoto, y saber qué ocurre en su red.',
      needs: ['«Necesito proteger mi red.»', '«Quiero conectar mis sucursales de forma segura.»', '«Mi personal trabaja fuera de la oficina.»'],
      ideal: 'Empresas con una o varias oficinas, con personal remoto o que deben renovar un firewall que ya no recibe actualizaciones.',
      benefits: 'Menos riesgo de ataques, seguridad y conexión entre oficinas en un solo equipo, y administración desde un solo lugar.',
      caps: 'Firewall de nueva generación, prevención de intrusiones, antimalware, filtrado web, control de aplicaciones, VPN, acceso de confianza cero (ZTNA) y SD-WAN integrada.',
      deploy: 'Equipos físicos para sucursal, campus y centro de datos, o versiones virtuales para la nube. Se integra con FortiSwitch, FortiAP y FortiAnalyzer. Servicios de seguridad FortiGuard por suscripción.',
      faq: [
        ['¿Qué pasa si no renuevo las suscripciones?', 'El equipo sigue funcionando como firewall, pero deja de recibir actualizaciones de seguridad.'],
        ['¿Sustituye al antivirus de mis computadoras?', 'No; lo complementa.'],
      ],
      related: ['fortianalyzer', 'fortiswitch', 'fortiap', 's1-endpoint'],
    },
  },
  { id: 'fortimail', name: 'FortiMail', brand: 'Fortinet', sol: 'ciber', sub: 'Correo electrónico', keys: 'correo email phishing spam',
    what: 'Protege el correo de su empresa contra phishing, spam y archivos maliciosos antes de que lleguen a la bandeja de entrada.' },
  { id: 'fortianalyzer', name: 'FortiAnalyzer', brand: 'Fortinet', sol: 'ciber', sub: 'Análisis de eventos', keys: 'logs registros reportes siem',
    what: 'Reúne los registros de sus equipos Fortinet en un solo lugar para detectar incidentes y generar reportes.' },
  { id: 'fortiswitch', name: 'FortiSwitch', brand: 'Fortinet', sol: 'redes', sub: 'Switching y routing', keys: 'switch lan',
    what: 'Switches que se administran desde el FortiGate, para conectar los equipos de la oficina con la misma política de seguridad.' },
  { id: 'fortiap', name: 'FortiAP', brand: 'Fortinet', sol: 'redes', sub: 'Redes inalámbricas', keys: 'wifi wi-fi inalambrico access point',
    what: 'Puntos de acceso Wi-Fi administrados desde el FortiGate, con la misma seguridad que la red cableada.' },
  { id: 's1-endpoint', name: 'Singularity Endpoint', brand: 'SentinelOne', sol: 'ciber', sub: 'Protección de equipos', keys: 'antivirus edr xdr endpoint laptops',
    what: 'Protege computadoras y servidores: detecta y detiene amenazas en el propio equipo, incluso sin conexión a internet.' },
  { id: 's1-cloud', name: 'Singularity Cloud', brand: 'SentinelOne', sol: 'ciber', sub: 'Protección de equipos', keys: 'nube cloud contenedores servidores',
    what: 'Protege servidores y cargas de trabajo en la nube y en contenedores.' },
  { id: 's1-identity', name: 'Singularity Identity', brand: 'SentinelOne', sol: 'ciber', sub: 'Identidades', keys: 'active directory credenciales cuentas entra',
    what: 'Detecta ataques contra las cuentas y credenciales de su directorio, como Active Directory y Entra ID.' },
  { id: 's1-datalake', name: 'Singularity Data Lake', brand: 'SentinelOne', sol: 'ciber', sub: 'Análisis de eventos', keys: 'siem logs investigacion',
    what: 'Concentra los datos de seguridad de distintas fuentes para buscar e investigar incidentes.' },
  { id: 'ahv', name: 'Nutanix AHV', brand: 'Nutanix', sol: 'infra', sub: 'Virtualización e hiperconvergencia', keys: 'hipervisor virtualizacion hci',
    what: 'El hipervisor incluido en la plataforma Nutanix, para virtualizar sus servidores y administrarlos desde una sola consola.' },
  { id: 'ndb', name: 'Nutanix Database Service', brand: 'Nutanix', sol: 'infra', sub: 'Virtualización e hiperconvergencia', keys: 'bases de datos era sql',
    what: 'Automatiza la creación, el respaldo y la actualización de bases de datos sobre Nutanix.' },
  { id: 'lenovo-srv', name: 'Servidores Lenovo', brand: 'Lenovo', sol: 'infra', sub: 'Servidores', keys: 'thinksystem servidor rack',
    what: 'Servidores para las aplicaciones de su oficina, sucursal o centro de datos.' },
  { id: 'hpe-srv', name: 'Servidores HPE', brand: 'HPE', sol: 'infra', sub: 'Servidores', keys: 'proliant servidor rack',
    what: 'Servidores para aplicaciones, virtualización y almacenamiento.' },
  { id: 'aruba-dc', name: 'Switches para centro de datos', brand: 'HPE Aruba Networking', sol: 'redes', sub: 'Switching y routing', keys: 'switch data center aruba',
    what: 'Switches de alto rendimiento para conectar servidores y almacenamiento en el centro de datos.' },
  { id: 'instant-on', name: 'Switches y Wi-Fi Instant On', brand: 'HPE Networking Instant On', sol: 'redes', sub: 'Redes inalámbricas', keys: 'wifi switch pyme oficina pequeña',
    what: 'Switches y Wi-Fi para oficinas pequeñas y sucursales, que se configuran y administran desde una app.' },
  { id: 'm365', name: 'Microsoft 365', brand: 'Microsoft', sol: 'productividad', sub: 'Microsoft 365', keys: 'office teams outlook onedrive licencias correo',
    what: 'Correo, Teams, OneDrive y las aplicaciones de Office, con licencias para su empresa.' },
  { id: 'winserver', name: 'Windows Server', brand: 'Microsoft', sol: 'productividad', sub: 'Licenciamiento empresarial', keys: 'licencias servidor windows',
    what: 'Licencias del sistema operativo de servidor de Microsoft para su infraestructura local.' },
];

export const SERVICES = ['Diagnóstico tecnológico gratuito', 'Consultoría tecnológica', 'Diseño e implementación de soluciones de TI', 'Servicios administrados de TI', 'Soporte técnico especializado', 'Mantenimiento de infraestructura', 'Atención de emergencias 24/7'];
