export type CurriculumLocale = "es" | "en";

export type CurriculumContent = {
  pageTitle: string;
  headline: string;
  downloadEs: string;
  downloadEn: string;
  labels: { profile: string; skills: string; experience: string; earlier: string; education: string; languages: string };
  profile: string;
  skills: { label: string; detail: string }[];
  experience: { company: string; role: string; period: string; points: string[]; note?: string }[];
  earlier: { title: string; detail: string }[];
  education: string;
  educationItems?: { institution: string; qualification: string; period: string; description: string }[];
  languages: string;
};

export const contact = {
  name: "Arturo Vásquez",
  location: "Santiago, Chile",
  phone: "+56 9 2014 5138",
  phoneHref: "tel:+56920145138",
  email: "hola@arturodev.info",
  emailHref: "mailto:hola@arturodev.info",
  github: "github.com/Arturado",
  githubHref: "https://github.com/Arturado",
  website: "arturodev.info",
  websiteHref: "https://www.arturodev.info",
  linkedin: "linkedin.com/in/arturovasquez",
  linkedinHref: "https://www.linkedin.com/in/arturovasquez",
} as const;

export const curriculumContent: Record<CurriculumLocale, CurriculumContent> = {
  es: {
    pageTitle: "Currículum",
    headline: "Desarrollador Full-Stack Senior | E-commerce e integraciones",
    downloadEs: "Descargar PDF en español",
    downloadEn: "Descargar PDF en inglés",
    labels: { profile: "Perfil profesional", skills: "Competencias técnicas", experience: "Experiencia profesional", earlier: "Experiencia anterior", education: "Educación", languages: "Idiomas" },
    profile: "Desarrollador con más de 10 años de experiencia en desarrollo web y especialización posterior en arquitectura Full-Stack. He construido plataformas de e-commerce, APIs e integraciones para retail y productos SaaS. Combino desarrollo con operación de sistemas en producción, levantamiento de requerimientos comerciales y coordinación técnica de equipos.",
    skills: [
      { label: "Frontend", detail: "React, Next.js, JavaScript, TypeScript, HTML/CSS; Magento 2 (plantillas y personalizaciones)." },
      { label: "Backend e integraciones", detail: "Node.js, NestJS, PHP, Python/FastAPI; APIs REST, OpenAPI, ERP, pagos y marketplaces." },
      { label: "Datos y procesos", detail: "PostgreSQL, pgvector, MySQL, Redis, Celery; sincronización de inventario y órdenes." },
      { label: "Operación e infraestructura", detail: "Docker, CI/CD, AWS EC2, Azure, Nginx, New Relic, Jira, Confluence; trabajo conjunto con infraestructura." },
      { label: "Comercio e IA aplicada", detail: "Magento Cloud, WooCommerce, PrestaShop, Shopify, RAG y búsqueda semántica." },
    ],
    experience: [
      {
        company: "Independiente / VentaTalk",
        role: "Software Engineer & Founder",
        period: "Sep 2024 – Presente",
        points: [
          "Diseñé y desarrollé VentaTalk, SaaS B2B para ventas por WhatsApp, con frontend Next.js, API FastAPI, PostgreSQL/pgvector y procesamiento asíncrono con Celery/Redis.",
          "Implementé búsqueda semántica y RAG sobre catálogos, junto con integraciones de comercio electrónico.",
          "Puse en producción tres pilotos con clientes reales durante el desarrollo; sus pruebas y comentarios impulsaron mejoras. Integraciones con WooCommerce, Jumpseller y un minimarket mediante CSV.",
          "Realicé consultoría en integraciones y soluciones web para clientes empresariales.",
        ],
      },
      {
        company: "Acid Labs",
        role: "Analista de Sistemas → Software Engineer",
        period: "Ene 2021 – Jul 2024",
        points: [
          "Ingresé al equipo de Soporte de Operaciones; atendí incidentes de e-commerce en producción, guardias nocturnas y comunicación directa con clientes, desarrollo, infraestructura y proyectos.",
          "Fui designado oficialmente para coordinar a seis integrantes de soporte: asignación y priorización de tickets, rotación de responsabilidades, documentación en Confluence y continuidad del servicio.",
          "Mejoré la dinámica de reuniones y el seguimiento en Jira; definí cuándo resolver incidentes en soporte o escalarlos a desarrollo evolutivo para estimación de esfuerzo y costos.",
          "Diagnostiqué fallas de carritos, servicios, órdenes, middleware y payloads con New Relic y coordiné casos con Magento Cloud.",
          "Evolucioné al cargo de Software Engineer, con desarrollo Full-Stack, análisis funcional e integraciones Magento/WooCommerce para retail.",
          "Desarrollé Enex.cl junto con otro integrante, participando en estimaciones, interlocución con el cliente y asesoría interna sobre despliegues y configuraciones WAF.",
        ],
        note: "Marcas: Everlast, Casaideas, Enex, Cannon, Fashionpark y Komax.",
      },
      {
        company: "Touchsmart Electronics",
        role: "Front-End Developer | E-commerce y coordinación técnica",
        period: "Mar 2019 – Jun 2020",
        points: [
          "Desarrollé un e-commerce en PrestaShop y preparé su infraestructura en AWS EC2; monitoreé tiendas de Touchsmart, Marley Coffee, Jam Audio y HoMedics.",
          "Evalué la operación y recomendé Magento Cloud por seguridad y soporte. Linets ejecutó la migración; participé como referente técnico del cliente.",
          "Desarrollé la plantilla frontend Magento y coordiné con el partner módulos comerciales, trade-in y personalizaciones de Amasty.",
          "Mejoré carga de productos y reportes de ventas y quiebres de stock con RetailPro; coordiné sincronización de inventario entre tiendas, web, bodegas y marketplaces.",
        ],
      },
      {
        company: "Chilexplora",
        role: "Desarrollador Web",
        period: "Dic 2017 – Mar 2019",
        points: ["Administración de servidores web, integraciones de pago, WordPress/PrestaShop y plugins a medida."],
      },
    ],
    earlier: [
      { title: "Desarrollo web y frontend", detail: "Inmobilia, Strapp International y H3 Marketing Digital (2014–2017): sitios web, e-commerce, SEO y analítica." },
      { title: "Jefe de Logística y Procesos", detail: "General Motors South America, Venezuela (2011–2015): automatización de procesos, reportería y SAP." },
    ],
    education: "Universidad de Carabobo — Informática, comunicaciones y servicios de asistencia (2006–2011).",
    languages: "Español nativo; italiano intermedio; inglés básico (en práctica activa).",
  },
  en: {
    pageTitle: "Resume",
    headline: "Senior Full-Stack Developer | E-commerce & Integrations",
    downloadEs: "Download Spanish PDF",
    downloadEn: "Download English PDF",
    labels: { profile: "Professional summary", skills: "Technical skills", experience: "Professional experience", earlier: "Earlier experience", education: "Education", languages: "Languages" },
    profile: "Developer with 10+ years of web development experience and a later specialization in full-stack architecture. I have built e-commerce platforms, APIs and retail integrations, as well as SaaS products. I combine hands-on engineering with production operations, translating business requirements into technical solutions, and team coordination.",
    skills: [
      { label: "Frontend", detail: "React, Next.js, JavaScript, TypeScript, HTML/CSS; Magento 2 themes and customizations." },
      { label: "Backend & integrations", detail: "Node.js, NestJS, PHP, Python/FastAPI; REST APIs, OpenAPI, ERP, payments and marketplaces." },
      { label: "Data & workflows", detail: "PostgreSQL, pgvector, MySQL, Redis, Celery; inventory and order synchronization." },
      { label: "Operations & infrastructure", detail: "Docker, CI/CD, AWS EC2, Azure, Nginx, New Relic, Jira, Confluence; collaboration with infrastructure teams." },
      { label: "Commerce & applied AI", detail: "Magento Cloud, WooCommerce, PrestaShop, Shopify, RAG and semantic search." },
    ],
    experience: [
      {
        company: "Independent / VentaTalk",
        role: "Software Engineer & Founder",
        period: "Sep 2024 – Present",
        points: [
          "Designed and built VentaTalk, a B2B WhatsApp sales SaaS using Next.js, FastAPI, PostgreSQL/pgvector and Celery/Redis background processing.",
          "Implemented semantic search and RAG over product catalogs, alongside e-commerce integrations.",
          "Ran three live production pilots with real customers during development; their testing and feedback informed improvements. Integrations included WooCommerce, Jumpseller and a minimarket via CSV.",
          "Delivered consulting work on integrations and web solutions for business clients.",
        ],
      },
      {
        company: "Acid Labs",
        role: "Systems Analyst → Software Engineer",
        period: "Jan 2021 – Jul 2024",
        points: [
          "Joined the Operations Support team; handled production e-commerce incidents, overnight on-call shifts and direct coordination with clients, development, infrastructure and project teams.",
          "Officially appointed to coordinate six support team members: assigned and prioritized tickets, rotated responsibilities, documented processes in Confluence and maintained service continuity.",
          "Improved team check-in routines and tracking in Jira; assessed whether issues belonged in support or required escalation to development for effort and cost estimates.",
          "Investigated cart, service, order, middleware and payload issues with New Relic and coordinated escalations with Magento Cloud.",
          "Transitioned to the Software Engineer role, contributing to full-stack development, functional analysis and Magento/WooCommerce retail integrations.",
          "Co-developed Enex.cl with one teammate, contributing to technical estimates, client communication and guidance on deployments and WAF configuration.",
        ],
        note: "Brands: Everlast, Casaideas, Enex, Cannon, Fashionpark and Komax.",
      },
      {
        company: "Touchsmart Electronics",
        role: "Front-End Developer | E-commerce & Technical Coordination",
        period: "Mar 2019 – Jun 2020",
        points: [
          "Built a PrestaShop e-commerce site and set up AWS EC2 infrastructure; monitored Touchsmart, Marley Coffee, Jam Audio and HoMedics online stores.",
          "Evaluated the operation and recommended Magento Cloud for security and support. Linets executed the migration; I represented the client as technical counterpart.",
          "Built the Magento frontend theme and coordinated commercial modules, trade-in features and Amasty customizations with the partner.",
          "Improved product uploads and RetailPro-based sales and stockout reporting; coordinated inventory synchronization across stores, web, warehouses and marketplaces.",
        ],
      },
      {
        company: "Chilexplora",
        role: "Web Developer",
        period: "Dec 2017 – Mar 2019",
        points: ["Web server administration, payment integrations, WordPress/PrestaShop and custom plugins."],
      },
    ],
    earlier: [
      { title: "Web and frontend development", detail: "Inmobilia, Strapp International and H3 Marketing Digital (2014–2017): websites, e-commerce, SEO and analytics." },
      { title: "Logistics and Process Lead", detail: "General Motors South America, Venezuela (2011–2015): process automation, reporting and SAP." },
    ],
    education: "Universidad de Carabobo — Computing, communications and support services (2006–2011).",
    languages: "Spanish native; Italian intermediate; English basic (actively improving).",
  },
};
