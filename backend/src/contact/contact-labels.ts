// Approved R4 question labels shared by admin presentation and email.
// Keep in sync with frontend/src/components/contact-r4/flow.ts.
export const R4_LABELS = {
  categories: {
    online_store: {
      es: 'Una tienda online.',
      en: 'An online store.',
    },
    integration_automation: {
      es: 'Una integración o automatización.',
      en: 'An integration or automation.',
    },
    custom_software: {
      es: 'Software a medida.',
      en: 'Custom software.',
    },
    audit_modernization: {
      es: 'Revisar un sistema existente.',
      en: 'A review of an existing system.',
    },
    other_need: {
      es: 'Otra necesidad.',
      en: 'Something else.',
    },
  },
  questions: {
    store_goal: {
      label: {
        es: '¿Qué quieres hacer con tu tienda?',
        en: 'What would you like to do with your store?',
      },
      options: {
        create: {
          es: 'Crear una tienda desde cero.',
          en: 'Build a store from scratch.',
        },
        improve: {
          es: 'Mejorar una tienda existente.',
          en: 'Improve an existing store.',
        },
        migrate: {
          es: 'Migrar a otra plataforma.',
          en: 'Move to another platform.',
        },
        guidance: {
          es: 'Necesito orientación.',
          en: 'I need guidance.',
        },
      },
    },
    store_current_sales: {
      label: {
        es: '¿Cómo vendes actualmente?',
        en: 'How do you currently sell?',
      },
      options: {
        not_selling: {
          es: 'Todavía no vendo.',
          en: "I'm not selling yet.",
        },
        social: {
          es: 'Por redes sociales o WhatsApp.',
          en: 'Through social media or WhatsApp.',
        },
        online_store: {
          es: 'Tengo una tienda online.',
          en: 'I have an online store.',
        },
        multichannel: {
          es: 'Vendo por varios canales.',
          en: 'I sell through several channels.',
        },
      },
    },
    store_features: {
      label: {
        es: '¿Qué necesitas que tenga tu tienda?',
        en: 'What features does your store need?',
      },
      options: {
        payments: {
          es: 'Pagos online.',
          en: 'Online payments.',
        },
        inventory_erp: {
          es: 'Gestión de inventario o ERP.',
          en: 'Inventory management or ERP.',
        },
        shipping: {
          es: 'Despachos y logística.',
          en: 'Shipping and logistics.',
        },
        marketplaces: {
          es: 'Integración con marketplaces.',
          en: 'Marketplace integration.',
        },
        multicurrency_languages: {
          es: 'Multimoneda o varios idiomas.',
          en: 'Multiple currencies or languages.',
        },
        advice: {
          es: 'Necesito asesoría.',
          en: 'I need advice.',
        },
      },
    },
    store_platform: {
      label: {
        es: '¿Ya utilizas alguna plataforma?',
        en: 'Do you currently use a platform?',
      },
      options: {
        shopify: {
          es: 'Shopify.',
          en: 'Shopify.',
        },
        woocommerce: {
          es: 'WooCommerce.',
          en: 'WooCommerce.',
        },
        magento: {
          es: 'Magento.',
          en: 'Magento.',
        },
        jumpseller: {
          es: 'Jumpseller.',
          en: 'Jumpseller.',
        },
        other: {
          es: 'Otra.',
          en: 'Another platform.',
        },
        none: {
          es: 'No utilizo ninguna.',
          en: "I don't use one.",
        },
        unsure: {
          es: 'No estoy seguro.',
          en: "I'm not sure.",
        },
      },
    },
    integration_goal: {
      label: {
        es: '¿Qué necesitas resolver?',
        en: 'What do you need to address?',
      },
      options: {
        connect_systems: {
          es: 'Conectar dos o más sistemas.',
          en: 'Connect two or more systems.',
        },
        automate_tasks: {
          es: 'Automatizar tareas manuales.',
          en: 'Automate manual tasks.',
        },
        sync_operations: {
          es: 'Sincronizar productos, stock o pedidos.',
          en: 'Sync products, stock, or orders.',
        },
        external_services: {
          es: 'Integrar pagos o servicios externos.',
          en: 'Integrate payments or external services.',
        },
        other: {
          es: 'Otra integración.',
          en: 'Another integration.',
        },
      },
    },
    integration_systems: {
      label: {
        es: '¿Qué sistemas intervienen?',
        en: 'Which systems are involved?',
      },
      options: {
        erp_billing: {
          es: 'ERP o facturación.',
          en: 'ERP or billing.',
        },
        ecommerce: {
          es: 'E-commerce.',
          en: 'E-commerce.',
        },
        crm: {
          es: 'CRM.',
          en: 'CRM.',
        },
        marketplace: {
          es: 'Marketplace.',
          en: 'Marketplace.',
        },
        external_api: {
          es: 'API externa.',
          en: 'External API.',
        },
        files_spreadsheets: {
          es: 'Archivos o planillas.',
          en: 'Files or spreadsheets.',
        },
        unsure: {
          es: 'No estoy seguro.',
          en: "I'm not sure.",
        },
      },
    },
    integration_current: {
      label: {
        es: '¿Cómo funciona actualmente?',
        en: 'How does it work today?',
      },
      options: {
        manual: {
          es: 'Todo se hace manualmente.',
          en: 'Everything is done manually.',
        },
        broken: {
          es: 'Existe una integración con problemas.',
          en: 'An existing integration has issues.',
        },
        partial: {
          es: 'Hay una solución parcial.',
          en: 'There is a partial solution.',
        },
        new: {
          es: 'Es un proceso nuevo.',
          en: 'It is a new process.',
        },
      },
    },
    integration_outcomes: {
      label: {
        es: '¿Qué resultado buscas?',
        en: 'What outcome are you looking for?',
      },
      options: {
        save_time: {
          es: 'Ahorrar tiempo.',
          en: 'Save time.',
        },
        reduce_errors: {
          es: 'Reducir errores.',
          en: 'Reduce errors.',
        },
        sync_information: {
          es: 'Sincronizar información.',
          en: 'Keep information in sync.',
        },
        scale: {
          es: 'Escalar operaciones.',
          en: 'Scale operations.',
        },
        other: {
          es: 'Otro objetivo.',
          en: 'Another goal.',
        },
      },
    },
    software_type: {
      label: {
        es: '¿Qué tipo de solución imaginas?',
        en: 'What kind of solution do you have in mind?',
      },
      options: {
        web_saas: {
          es: 'Aplicación web o SaaS.',
          en: 'Web application or SaaS.',
        },
        internal: {
          es: 'Sistema interno de gestión.',
          en: 'Internal management system.',
        },
        admin: {
          es: 'Panel administrativo.',
          en: 'Admin dashboard.',
        },
        client_portal: {
          es: 'Portal para clientes.',
          en: 'Client portal.',
        },
        mvp: {
          es: 'MVP para validar una idea.',
          en: 'MVP to validate an idea.',
        },
        undefined: {
          es: 'Todavía no lo tengo definido.',
          en: "I haven't defined it yet.",
        },
      },
    },
    software_stage: {
      label: {
        es: '¿En qué etapa está el proyecto?',
        en: 'What stage is the project at?',
      },
      options: {
        idea: {
          es: 'Solo tengo la idea.',
          en: 'I only have the idea.',
        },
        requirements: {
          es: 'Tengo requisitos o diseños.',
          en: 'I have requirements or designs.',
        },
        prototype: {
          es: 'Existe un prototipo.',
          en: 'There is a prototype.',
        },
        running: {
          es: 'Ya hay software funcionando.',
          en: 'Software is already running.',
        },
      },
    },
    software_users: {
      label: {
        es: '¿Quién utilizará el sistema?',
        en: 'Who will use the system?',
      },
      options: {
        team: {
          es: 'Mi equipo.',
          en: 'My team.',
        },
        customers: {
          es: 'Mis clientes.',
          en: 'My customers.',
        },
        businesses: {
          es: 'Otras empresas.',
          en: 'Other businesses.',
        },
        public: {
          es: 'Público general.',
          en: 'The general public.',
        },
        mixed: {
          es: 'Varios tipos de usuarios.',
          en: 'Several types of users.',
        },
      },
    },
    software_needs: {
      label: {
        es: '¿Qué necesitas principalmente?',
        en: 'What do you mainly need?',
      },
      options: {
        full_build: {
          es: 'Diseño y desarrollo completo.',
          en: 'Full design and development.',
        },
        features: {
          es: 'Desarrollo de funcionalidades.',
          en: 'Feature development.',
        },
        integrations: {
          es: 'Integraciones con otros sistemas.',
          en: 'Integrations with other systems.',
        },
        architecture: {
          es: 'Arquitectura y asesoría técnica.',
          en: 'Architecture and technical advice.',
        },
        scope: {
          es: 'Ayuda para definir el alcance.',
          en: 'Help defining the scope.',
        },
      },
    },
    audit_concerns: {
      label: {
        es: '¿Qué te preocupa de tu sistema?',
        en: 'What concerns you about your system?',
      },
      options: {
        errors: {
          es: 'Errores o inestabilidad.',
          en: 'Errors or instability.',
        },
        performance: {
          es: 'Rendimiento lento.',
          en: 'Slow performance.',
        },
        security: {
          es: 'Seguridad.',
          en: 'Security.',
        },
        maintainability: {
          es: 'Código difícil de mantener.',
          en: 'Code that is hard to maintain.',
        },
        modernize: {
          es: 'Necesito modernizarlo.',
          en: 'I need to modernize it.',
        },
        unknown: {
          es: 'No sé cuál es el problema.',
          en: "I don't know what the problem is.",
        },
      },
    },
    audit_technology: {
      label: {
        es: '¿Qué tecnología utiliza?',
        en: 'What technology does it use?',
      },
      options: {
        wordpress: {
          es: 'WordPress / WooCommerce.',
          en: 'WordPress / WooCommerce.',
        },
        magento: {
          es: 'Magento.',
          en: 'Magento.',
        },
        react_next: {
          es: 'React / Next.js.',
          en: 'React / Next.js.',
        },
        node_php: {
          es: 'Node.js / PHP.',
          en: 'Node.js / PHP.',
        },
        other: {
          es: 'Otra tecnología.',
          en: 'Another technology.',
        },
        unknown: {
          es: 'No lo sé.',
          en: "I don't know.",
        },
      },
    },
    audit_urgency: {
      label: {
        es: '¿Qué tan urgente es el problema?',
        en: 'How urgent is the problem?',
      },
      options: {
        down: {
          es: 'El sistema está caído.',
          en: 'The system is down.',
        },
        daily: {
          es: 'Afecta la operación diaria.',
          en: 'It affects daily operations.',
        },
        preventive: {
          es: 'Quiero prevenir problemas.',
          en: 'I want to prevent problems.',
        },
        planned: {
          es: 'Estoy planificando mejoras.',
          en: "I'm planning improvements.",
        },
      },
    },
    audit_outcomes: {
      label: {
        es: '¿Qué esperas recibir?',
        en: 'What would you like to receive?',
      },
      options: {
        diagnosis: {
          es: 'Diagnóstico técnico.',
          en: 'Technical assessment.',
        },
        plan: {
          es: 'Plan de mejoras.',
          en: 'Improvement plan.',
        },
        fixes: {
          es: 'Corrección de problemas.',
          en: 'Fixes for the issues.',
        },
        modernization: {
          es: 'Modernización o migración.',
          en: 'Modernization or migration.',
        },
        guidance: {
          es: 'Orientación inicial.',
          en: 'Initial guidance.',
        },
      },
    },
    other_topic: {
      label: {
        es: '¿Con qué se relaciona tu necesidad?',
        en: 'What is your need related to?',
      },
      options: {
        consulting: {
          es: 'Asesoría tecnológica.',
          en: 'Technology consulting.',
        },
        support: {
          es: 'Soporte o mantenimiento.',
          en: 'Support or maintenance.',
        },
        team: {
          es: 'Colaboración con mi equipo.',
          en: 'Collaboration with my team.',
        },
        web: {
          es: 'Desarrollo web.',
          en: 'Web development.',
        },
        none: {
          es: 'No encaja en estas categorías.',
          en: 'It does not fit these categories.',
        },
      },
    },
    other_help: {
      label: {
        es: '¿Qué tipo de ayuda buscas?',
        en: 'What kind of help are you looking for?',
      },
      options: {
        specific: {
          es: 'Resolver un problema puntual.',
          en: 'Solve a specific problem.',
        },
        project: {
          es: 'Trabajar juntos en un proyecto.',
          en: 'Work together on a project.',
        },
        period: {
          es: 'Colaboración por un período.',
          en: 'Collaborate for an agreed period.',
        },
        explore: {
          es: 'Explorar alternativas.',
          en: 'Explore options.',
        },
      },
    },
    other_stage: {
      label: {
        es: '¿En qué etapa estás?',
        en: 'What stage are you at?',
      },
      options: {
        exploring: {
          es: 'Estoy explorando opciones.',
          en: "I'm exploring options.",
        },
        requirements: {
          es: 'Ya tengo requisitos.',
          en: 'I already have requirements.',
        },
        soon: {
          es: 'Necesito comenzar pronto.',
          en: 'I need to start soon.',
        },
        ongoing: {
          es: 'Tengo un problema en curso.',
          en: 'I have an ongoing issue.',
        },
      },
    },
    description: {
      label: {
        es: 'Para terminar de entenderlo, ¿puedes contarme un poco más sobre lo que necesitas?',
        en: 'To help me understand, could you tell me a little more about what you need?',
      },
      options: {},
    },
    timeframe: {
      label: {
        es: '¿Cuándo te gustaría comenzar o tener una solución?',
        en: 'When would you like to start or have a solution in place?',
      },
      options: {
        asap: {
          es: 'Lo antes posible.',
          en: 'As soon as possible.',
        },
        month: {
          es: 'Durante el próximo mes.',
          en: 'Within the next month.',
        },
        three_months: {
          es: 'En los próximos tres meses.',
          en: 'Within the next three months.',
        },
        unspecified: {
          es: 'No tengo una fecha definida.',
          en: "I don't have a set date.",
        },
      },
    },
    budget: {
      label: {
        es: '¿Tienes un presupuesto estimado para este proyecto? Es opcional y solo nos ayuda a evaluar alternativas.',
        en: "Do you have an estimated budget for this project? It's optional and only helps us consider suitable options.",
      },
      options: {},
    },
    contact: {
      label: {
        es: '¿Cómo puedo contactarte para conversar sobre tu proyecto?',
        en: 'How can I reach you to discuss your project?',
      },
      options: {},
    },
  },
} as const;
