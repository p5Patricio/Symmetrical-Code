export interface PracticalSolution {
  titleEs: string;
  titleEn: string;
  descriptionEs: string;
  descriptionEn: string;
  iconType: 'database' | 'whatsapp' | 'shield' | 'zap' | 'chart' | 'code' | 'mobile' | 'ai' | 'design' | 'cloud';
}

export interface TechItem {
  name: string;
  category: string;
  icon?: string;
  highlight?: string;
}

export interface ServiceFAQ {
  questionEs: string;
  questionEn: string;
  answerEs: string;
  answerEn: string;
}

export interface ServiceDetail {
  slug: string;
  titleEs: string;
  titleEn: string;
  heroBadgeEs: string;
  heroBadgeEn: string;
  taglineEs: string;
  taglineEn: string;
  shortDescEs: string;
  shortDescEn: string;
  longDescEs: string;
  longDescEn: string;
  accentColor: string;
  accentColorLight: string;
  /** Ilustración isométrica del hero (fondo transparente). Opcional mientras
   * se genera una por servicio — sin ella el hero cae a una sola columna. */
  glowColor: string;
  practicalSolutions: PracticalSolution[];
  whoIsItForEs: string[];
  whoIsItForEn: string[];
  deliverablesEs: string[];
  deliverablesEn: string[];
  techStack: TechItem[];
  faqs: ServiceFAQ[];
}

export const servicesData: ServiceDetail[] = [
  {
    slug: 'software-empresarial',
    titleEs: 'Software empresarial y modernización de sistemas',
    titleEn: 'Enterprise Software & Legacy Modernization',
    heroBadgeEs: 'Sistemas a Medida · ERPs · Modernización de Legado',
    heroBadgeEn: 'Custom Systems · ERPs · Legacy Modernization',
    taglineEs: "Desarrollamos sistemas a la medida de tu operación: ERPs, control de inventarios, compras y paneles administrativos que reemplazan las hojas de Excel dispersas. Si ya tienes un sistema viejo o sin soporte, lo revisamos y lo modernizamos migrando tu información por etapas. Tú decides qué ve y qué edita cada empleado, y entras desde cualquier dispositivo.",
    taglineEn: "We build systems tailored to how your business runs: ERPs, inventory control, purchasing and admin panels that replace scattered spreadsheets. If you already have an old or unsupported system, we review and modernize it, migrating your data in stages. You decide what each employee can see and edit, and you can sign in from any device.",
    shortDescEs: 'Digitalización de operaciones, ERPs y CRMs a medida, y modernización de sistemas viejos sin perder tus datos históricos.',
    shortDescEn: 'Custom operation digitization, ERPs and CRMs, plus legacy system modernization without losing your historical data.',
    longDescEs: 'Diseñamos plataformas que reemplazan hojas de Excel dispersas y centralizan tu operación en un solo lugar. Si ya tienes un sistema —incluso de un proveedor que ya no existe— lo auditamos, modernizamos o reemplazamos sin detener tu operación ni un solo día.',
    longDescEn: "We design platforms that replace scattered spreadsheets and centralize your operation in one place. If you already have a system — even one from a vendor that no longer exists — we audit, modernize, or replace it without stopping your operation for a single day.",
    accentColor: '#e9b44c',
    accentColorLight: '#8a5a00',
    glowColor: 'rgba(74, 222, 128, 0.25)',
    practicalSolutions: [
      {
        titleEs: 'Migración de Excel a sistema propio',
        titleEn: 'Excel Migration to Custom Software',
        descriptionEs: 'Pasamos tus hojas de cálculo desordenadas a una base de datos segura y centralizada. Todo tu equipo trabaja en tiempo real sin duplicar información ni perder registros.',
        descriptionEn: 'We migrate your messy spreadsheets into a secure, centralized database. Your entire team works in real time without data duplication or lost records.',
        iconType: 'database',
      },
      {
        titleEs: 'Control total de operaciones (ERP a medida)',
        titleEn: 'Total Operations Control (Custom ERP)',
        descriptionEs: 'Gestión integrada de inventarios, compras, cotizaciones, proveedores, facturación y finanzas en una sola pantalla adaptada a tus reglas de negocio.',
        descriptionEn: 'Integrated management of inventory, purchasing, quotes, suppliers, invoicing, and finance on a single screen adapted to your business rules.',
        iconType: 'chart',
      },
      {
        titleEs: 'Control de permisos y roles por empleado',
        titleEn: 'Role-Based Permissions & Employee Access',
        descriptionEs: 'Tú decides qué puede ver y editar cada usuario. El vendedor ve sus prospectos, el almacenista su stock y el contador las facturas, con registro de auditoría.',
        descriptionEn: 'You decide what each user can view and edit. Sales reps see leads, warehouse staff manage stock, and accountants access invoices with full audit logs.',
        iconType: 'shield',
      },
      {
        titleEs: 'Acceso en la nube desde celular y PC',
        titleEn: 'Cloud Access from Mobile and Desktop',
        descriptionEs: 'Entras a tu sistema de forma segura desde la oficina, la casa o la calle, con respaldos automáticos diarios.',
        descriptionEn: 'Sign in to your system securely from the office, home, or on the go, with daily automated backups.',
        iconType: 'cloud',
      },
      {
        titleEs: 'Modernización de sistemas heredados',
        titleEn: 'Legacy System Modernization',
        descriptionEs: 'Rescatamos y reconstruimos en tecnología actual el sistema que nadie se atreve a tocar, por etapas y con tus datos históricos.',
        descriptionEn: 'We rescue and rebuild on modern technology the system nobody dares touch, in stages and with your historical data.',
        iconType: 'code',
      },
    ],
    whoIsItForEs: [
      'Empresas que dependen de decenas de archivos de Excel que se desincronizan o se corrompen.',
      'Negocios que pagan licencias mensuales abusivas por software rígido que no se adapta a sus procesos.',
      'Equipos en crecimiento que necesitan control de stock, compras y facturación sin errores manuales.',
      'Directivos que necesitan reportes consolidados y métricas en tiempo real sin esperar cierres mensuales.',
      'Negocios con un sistema construido por un proveedor que ya no existe o que no da soporte.',
    ],
    whoIsItForEn: [
      'Companies relying on dozens of out-of-sync or corrupt-prone Excel files.',
      'Businesses paying excessive monthly fees for rigid software that does not fit their workflow.',
      'Growing teams that need accurate inventory, purchasing, and billing control without manual errors.',
      'Executives needing consolidated real-time reporting without waiting for end-of-month reviews.',
      'Businesses running software built by a vendor that no longer exists or offers no support.',
    ],
    deliverablesEs: [
      'Código fuente 100% de tu propiedad sin licencias recurrentes ocultas.',
      'Base de datos relacional optimizada con backups automáticos diarios.',
      'Panel administrativo web responsivo y de alta velocidad.',
      'Documentación técnica y capacitación para tu equipo de trabajo.',
      'Soporte técnico después del lanzamiento.',
      'Migración completa de catálogos y movimientos desde tu sistema anterior.',
    ],
    deliverablesEn: [
      '100% proprietary source code with zero hidden recurring license fees.',
      'Optimized relational database with automated daily backups.',
      'Responsive, high-speed web administration backoffice.',
      'Technical documentation and team training sessions.',
      'Technical support after launch.',
      'Full migration of catalogs and transaction history from your previous system.',
    ],
    techStack: [
      { name: 'Node.js / Express', category: 'Backend', highlight: 'APIs rápidas y concurrentes' },
      { name: 'Python / FastAPI', category: 'Backend', highlight: 'Procesamiento robusto' },
      { name: 'PostgreSQL', category: 'Base de Datos', highlight: 'Integridad transaccional SQL' },
      { name: 'MySQL / MariaDB', category: 'Base de Datos', highlight: 'Estructuras relacionales' },
      { name: 'MongoDB', category: 'Base de Datos', highlight: 'Documentos flexibles' },
      { name: 'Docker', category: 'Infraestructura', highlight: 'Contenedores portables' },
      { name: 'Redis', category: 'Rendimiento', highlight: 'Caché en memoria ultrarrápido' },
      { name: 'Supabase', category: 'Cloud Database', highlight: 'Auth y tiempo real' },
    ],
    faqs: [
      {
        questionEs: '¿Podemos migrar los datos que ya tenemos en Excel o en otro software viejo?',
        questionEn: 'Can we migrate the data we already have in Excel or legacy software?',
        answerEs: 'Sí, absolutamente. Realizamos un proceso de extracción, limpieza y migración completa de tus datos históricos para que no pierdas ningún registro de clientes, ventas o inventarios.',
        answerEn: 'Yes, absolutely. We perform a full extraction, cleanup, and migration of your historical data so you never lose customer, sales, or inventory records.',
      },
      {
        questionEs: '¿Quién es el dueño del software y la base de datos?',
        questionEn: 'Who owns the software and the database?',
        answerEs: 'El código, la base de datos y toda la infraestructura son 100% propiedad de tu empresa desde el primer día. No aplicamos ningún tipo de vendor lock-in ni cobramos licencias por usuario.',
        answerEn: 'The source code, database, and infrastructure are 100% owned by your company from day one. We never apply vendor lock-in or charge per-seat fees.',
      },
      {
        questionEs: '¿Cuánto tiempo tarda en implementarse un sistema empresarial?',
        questionEn: 'How long does it take to implement an enterprise system?',
        answerEs: 'Depende del alcance. Empezamos por un primer módulo que ya puedas usar y te mostramos avances para que los pruebes en tu operación.',
        answerEn: 'It depends on the scope. We start with a first module you can already use, and show you progress so you can try it in your operation.',
      },
    ],
  },
  {
    slug: 'inteligencia-artificial',
    titleEs: 'Implementación de IA a tu negocio',
    titleEn: 'AI Implementation for Business',
    heroBadgeEs: 'Modelos de Lenguaje · RAG · Automatización Cognitiva',
    heroBadgeEn: 'LLMs · RAG · Cognitive Automation',
    taglineEs: "Integramos modelos de lenguaje como GPT y Claude en tus procesos para que trabajen con la información de tu empresa: asistentes que responden con base en tus propios documentos, lectura automática de facturas y contratos, transcripción y resumen de llamadas, y visión por computadora. Diseñamos cada solución para tu caso y definimos contigo qué datos usa la IA y dónde se procesan.",
    taglineEn: "We integrate language models such as GPT and Claude into your processes so they work with your company's information: assistants that answer from your own documents, automatic reading of invoices and contracts, call transcription and summaries, and computer vision. We design each solution around your case and agree with you on which data the AI uses and where it is processed.",
    shortDescEs: 'Asistentes inteligentes, lectura automática de documentos y automatización con IA basada en tus datos reales.',
    shortDescEn: 'Intelligent assistants, automated document reading, and custom AI automation grounded in your actual data.',
    longDescEs: 'Integramos modelos de lenguaje de última generación (OpenAI, Claude, DeepSeek) y modelos privados entrenados con los manuales, catálogos y políticas de tu empresa. Respuestas precisas basadas en tus documentos, extracción automática de datos de facturas o contratos, y visión por computadora.',
    longDescEn: 'We integrate cutting-edge language models (OpenAI, Claude, DeepSeek) and private models grounded on your company manuals, catalogs, and policies. Accurate answers grounded in your documents, automated data extraction, and computer vision.',
    accentColor: '#de4fb6',
    accentColorLight: '#a3177f',
    glowColor: 'rgba(168, 85, 247, 0.25)',
    practicalSolutions: [
      {
        titleEs: 'Asistentes que atienden a tus clientes',
        titleEn: 'Assistants for Your Customers',
        descriptionEs: 'Asistentes que responden preguntas frecuentes, cotizan y guían a tus clientes a partir de la información oficial de tu empresa.',
        descriptionEn: 'Assistants that answer questions, provide quotes, and guide customers, based on your company\'s official information.',
        iconType: 'ai',
      },
      {
        titleEs: 'Lectura automática de facturas y documentos',
        titleEn: 'Automated Invoice & Document Extraction',
        descriptionEs: 'El sistema lee PDFs, contratos, tickets o facturas y extrae automáticamente montos, fechas, nombres e ítems para cargarlos a tu sistema sin tipeo manual.',
        descriptionEn: 'The system reads PDFs, contracts, receipts, or invoices, automatically extracting amounts, dates, names, and items into your system without manual typing.',
        iconType: 'zap',
      },
      {
        titleEs: 'Transcripción de audios y resúmenes de llamadas',
        titleEn: 'Audio Transcription & Call Summaries',
        descriptionEs: 'Procesamiento de notas de voz de clientes o grabaciones de reuniones para convertirlas en texto estructurado, acuerdos clave y tareas asignadas.',
        descriptionEn: 'Processing voice notes or meeting recordings into structured text, actionable takeaways, and assigned tasks.',
        iconType: 'code',
      },
      {
        titleEs: 'Visión por computadora y control visual',
        titleEn: 'Computer Vision & Visual Quality Control',
        descriptionEs: 'Análisis visual en tiempo real para detección de objetos, control de calidad en productos físicos o reconocimiento de patrones en imágenes y video.',
        descriptionEn: 'Real-time visual analysis for object detection, physical product quality control, or pattern recognition in images and video.',
        iconType: 'chart',
      },
    ],
    whoIsItForEs: [
      'Empresas con equipos saturados de responder las mismas preguntas de clientes todo el día.',
      'Equipos contables o administrativos que pierden horas tipeando datos de facturas y recibos.',
      'Negocios que quieren dar una primera respuesta inmediata por web o WhatsApp.',
      'Operaciones que necesitan procesar grandes volúmenes de texto, audio o imágenes con precisión.',
    ],
    whoIsItForEn: [
      'Companies with support teams overwhelmed by answering the same repetitive customer queries.',
      'Accounting or administrative teams spending hours manually typing invoice and receipt data.',
      'Businesses that want to give an immediate first reply on their website or WhatsApp.',
      'Operations requiring fast, accurate processing of large volumes of text, audio, or images.',
    ],
    deliverablesEs: [
      'Pipeline RAG configurado con tus documentos y base vectorial privada.',
      'Integración con tu WhatsApp, página web o software interno mediante API.',
      'Panel de control para monitorear conversaciones, costos y precisión de las respuestas.',
      'Modelos locales o en la nube, según la confidencialidad de tus datos.',
      'Calibración y ajustes después del lanzamiento.',
    ],
    deliverablesEn: [
      'Custom RAG pipeline configured with your documents and private vector database.',
      'Seamless API integration with WhatsApp, your website, or internal software.',
      'Monitoring dashboard to track conversations, token costs, and accuracy.',
      'Local or cloud models, chosen around your data confidentiality.',
      'Calibration and tuning after launch.',
    ],
    techStack: [
      { name: 'OpenAI API (GPT-4o / Whisper)', category: 'Modelos Fundacionales', highlight: 'LLM & Audio' },
      { name: 'Claude API (Anthropic)', category: 'Razonamiento', highlight: 'Análisis de documentos extensos' },
      { name: 'Python (LangChain / LlamaIndex)', category: 'Frameworks IA', highlight: 'Orquestación RAG' },
      { name: 'pgvector / Pinecone / ChromaDB', category: 'Bases Vectoriales', highlight: 'Búsqueda semántica' },
      { name: 'OpenCV', category: 'Computer Vision', highlight: 'Procesamiento de imágenes' },
      { name: 'Ollama / Llama 3', category: 'Modelos Locales', highlight: 'Privacidad on-premise' },
      { name: 'HuggingFace', category: 'Modelos Abiertos', highlight: 'Embeddings optimizados' },
    ],
    faqs: [
      {
        questionEs: '¿La IA puede inventar respuestas falsas (alucinar)?',
        questionEn: 'Can the AI invent false information (hallucinate)?',
        answerEs: 'Puede pasar con cualquier modelo, y por eso lo limitamos: responde a partir de tus documentos, indica la fuente y pasa la conversación a una persona cuando no tiene el dato.',
        answerEn: 'It can happen with any model, so we put limits on it: it answers from your documents, cites its source, and hands the conversation to a person when it doesn\'t have the information.',
      },
      {
        questionEs: '¿Mis datos confidenciales se comparten públicamente con OpenAI?',
        questionEn: 'Is my confidential business data shared publicly with OpenAI?',
        answerEs: 'No. Usamos conexiones empresariales cuyos términos excluyen entrenar modelos públicos con tus datos. Si tu política es estricta, podemos montar modelos locales en tu propio servidor.',
        answerEn: 'No. We configure enterprise endpoints where terms explicitly prevent your data from being used for public training. For strict compliance, we can deploy on-premise local models.',
      },
    ],
  },
  {
    slug: 'desarrollo-web-movil',
    titleEs: 'Desarrollo web, apps móviles y venta en línea',
    titleEn: 'Web, Mobile Apps & Online Selling',
    heroBadgeEs: 'Tiendas en Línea · Apps iOS / Android · SaaS',
    heroBadgeEn: 'Online Stores · iOS / Android Apps · SaaS',
    taglineEs: "Creamos sitios web, aplicaciones móviles para iOS y Android, tiendas en línea y plataformas con paneles para varios usuarios. Integramos cobros en línea con Stripe o Mercado Pago, optimizamos la velocidad de carga y aplicamos buenas prácticas de SEO para que tus clientes te encuentren y puedan comprarte desde cualquier dispositivo.",
    taglineEn: "We build websites, iOS and Android apps, online stores and multi-user platforms with admin panels. We integrate online payments with Stripe or Mercado Pago, optimize load speed and apply SEO best practices so your customers can find you and buy from any device.",
    shortDescEs: 'Sitios web de alto rendimiento, tiendas en línea, plataformas SaaS y aplicaciones móviles nativas o cross-platform en Flutter y React.',
    shortDescEn: 'High-performance websites, online stores, SaaS platforms, and native or cross-platform mobile apps in Flutter and React.',
    longDescEs: 'Construimos experiencias digitales modernas, desde landing pages que convierten visitantes en clientes hasta tiendas en línea completas, plataformas web complejas (SaaS) y aplicaciones móviles en iOS y Android con una sola base de código optimizada.',
    longDescEn: 'We build modern digital experiences, ranging from high-conversion landing pages to complete online stores, full SaaS platforms, and mobile apps on iOS and Android with single-codebase efficiency.',
    accentColor: '#f5b800',
    // #0284c7 (sky-600) measured 3.82:1 on --bg light (#F5F7FA) — below the
    // 4.5:1 floor for small text. #0369a1 (sky-700) gives 5.53:1.
    accentColorLight: '#8a6100',
    glowColor: 'rgba(0, 229, 255, 0.25)',
    practicalSolutions: [
      {
        titleEs: 'Páginas web rápidas y vendedoras',
        titleEn: 'Fast Business Websites',
        descriptionEs: 'Sitios corporativos optimizados para cargar rápido en celulares y computadoras, con diseño profesional que genera confianza y buenas prácticas de SEO para Google.',
        descriptionEn: 'Corporate websites optimized to load fast on phones and desktops, with a professional design that builds trust and SEO best practices for Google.',
        iconType: 'code',
      },
      {
        titleEs: 'Aplicaciones móviles (iOS y Android)',
        titleEn: 'Mobile Applications (iOS & Android)',
        descriptionEs: 'Apps para tus clientes o tu equipo en la calle con notificaciones push, funcionamiento offline, cámara, geolocalización y sincronización en tiempo real.',
        descriptionEn: 'Apps for your clients or on-the-field personnel with push notifications, offline support, camera integration, GPS, and real-time cloud sync.',
        iconType: 'mobile',
      },
      {
        titleEs: 'Cobros y pagos en línea integrados',
        titleEn: 'Integrated Online Payments & Checkouts',
        descriptionEs: 'Procesamiento seguro de cobros con tarjeta, Mercado Pago, Stripe o transferencias con emisión de comprobantes automáticos.',
        descriptionEn: 'Secure payment processing supporting cards, Mercado Pago, Stripe, or bank transfers with automatic receipt generation.',
        iconType: 'zap',
      },
      {
        titleEs: 'Plataformas SaaS y paneles multiusuario',
        titleEn: 'SaaS Platforms & Multi-Tenant Portals',
        descriptionEs: 'Sistemas con suscripciones recurrentes, login con Google/Apple, perfiles de usuario y paneles interactivos preparados para crecer con tu negocio.',
        descriptionEn: 'Subscription-based platforms with Google/Apple SSO, user profiles, and interactive dashboards built to grow with your business.',
        iconType: 'cloud',
      },
      {
        titleEs: 'Tienda en línea conectada a tu inventario',
        titleEn: 'A Complete Online Store',
        descriptionEs: 'Catálogo de productos, carrito de compras, envíos, cupones e inventario sincronizado en tiempo real, integrado con tu sistema administrativo para que una venta en línea se refleje al instante en tu stock y tu contabilidad.',
        descriptionEn: 'Product catalog, shopping cart, shipping, coupons, and real-time inventory sync, integrated with your back-office so an online sale instantly updates your stock and accounting.',
        iconType: 'chart',
      },
      {
        titleEs: 'Experiencias y visores 3D interactivos en web',
        titleEn: 'Interactive 3D Experiences & Web Viewers',
        descriptionEs: 'Integramos modelos 3D optimizados para web y visores interactivos de productos con Three.js y WebGL que responden al scroll o al cursor sin sacrificar la velocidad de carga.',
        descriptionEn: 'We build web-optimized 3D models and interactive product viewers with Three.js and WebGL that respond to scroll or cursor interaction without slowing down your site.',
        iconType: 'design',
      },
    ],
    whoIsItForEs: [
      'Empresas que quieren renovar una web vieja o lenta que no genera consultas ni ventas.',
      'Startups y emprendedores que necesitan lanzar una aplicación móvil en App Store y Play Store rápido y sin sobrecostos.',
      'Negocios que venden servicios o productos y necesitan cobrar en línea de forma confiable.',
      'Compañías que buscan crear una plataforma SaaS escalable para monetizar su conocimiento o servicio.',
      'Negocios que venden productos físicos y quieren un catálogo en línea propio, sin comisiones de marketplace.',
    ],
    whoIsItForEn: [
      'Businesses looking to overhaul a slow, outdated website that fails to convert leads.',
      'Startups needing a swift, cost-effective launch on both the iOS App Store and Google Play Store.',
      'Companies offering services or products that require seamless, dependable online billing.',
      'Teams building scalable SaaS platforms to monetize digital workflows.',
      'Businesses selling physical products that want their own online catalog, free of marketplace fees.',
    ],
    deliverablesEs: [
      'Código fuente frontend y mobile 100% transferido a tu repositorio.',
      'Diseño responsive adaptado a cualquier resolución de pantalla.',
      'Despliegue y configuración en Vercel, Netlify o servidores cloud con CDN.',
      'Publicación guiada en Google Play Store y Apple App Store (para apps móviles).',
      'Configuración de analítica y métricas de conversión desde el día 1.',
      'Tienda en línea con catálogo, carrito e inventario sincronizado.',
      'Escenas y modelos 3D optimizados para web (WebGL / Three.js) integrados con carga diferida y alternativa estática.',
    ],
    deliverablesEn: [
      '100% frontend and mobile repository ownership transferred to you.',
      'Fully responsive UI tested across all screen viewports.',
      'Deployment on Vercel, Netlify, or cloud edge CDNs.',
      'Guided publishing to Google Play Store and Apple App Store.',
      'Analytics and conversion tracking configured from day one.',
      'Online store with catalog, cart, and synchronized inventory.',
      'Web-optimized 3D models and scenes (WebGL / Three.js) integrated with lazy loading and a static fallback.',
    ],
    techStack: [
      { name: 'React / Next.js', category: 'Frontend Web', highlight: 'Renderizado veloz y SEO' },
      { name: 'TypeScript', category: 'Lenguaje', highlight: 'Código tipado y sin bugs' },
      { name: 'Flutter / Dart', category: 'Desarrollo Móvil', highlight: 'iOS y Android con 1 sola base' },
      { name: 'Tailwind CSS', category: 'Estilos', highlight: 'Diseño moderno y ligero' },
      { name: 'Firebase', category: 'Móvil & Auth', highlight: 'Push notifications y backend serverless' },
      { name: 'Vercel / Cloudflare', category: 'Hosting & CDN', highlight: 'Alta disponibilidad y CDN global' },
      { name: 'Three.js / WebGL', category: 'Gráficos 3D', highlight: 'Visores y modelos 3D optimizados para web' },
      { name: 'Stripe Checkout / Mercado Pago', category: 'E-commerce', highlight: 'Cobro directo en tu tienda' },
      { name: 'Catálogos y carritos a medida', category: 'E-commerce', highlight: 'Sin comisión por venta ni vendor lock-in' },
    ],
    faqs: [
      {
        questionEs: '¿Hacen apps nativas para iOS y Android por separado?',
        questionEn: 'Do you build native apps for iOS and Android separately?',
        answerEs: 'Utilizamos Flutter y React Native, lo que nos permite compilar a código nativo de alto rendimiento para iPhone y Android utilizando una sola base de código. Así no pagas dos desarrollos separados y las actualizaciones son más sencillas.',
        answerEn: 'We use Flutter and React Native, allowing us to compile high-performance native binaries for both iOS and Android from a single codebase, so you don\'t pay for two separate builds and updates stay simple.',
      },
      {
        questionEs: '¿La página web incluye optimización para Google (SEO)?',
        questionEn: 'Does the website include search engine optimization (SEO)?',
        answerEs: 'Sí, todas nuestras webs se construyen con buenas prácticas de SEO técnico: metadatos OpenGraph, sitemaps XML, etiquetas estructuradas Schema.org, optimización de velocidad de carga y accesibilidad.',
        answerEn: 'Yes, every site includes technical SEO best practices: OpenGraph metadata, XML sitemaps, Schema.org structured data, load-speed optimization, and WCAG accessibility.',
      },
      {
        questionEs: '¿Puedo vender en línea sin depender de un marketplace?',
        questionEn: 'Can I sell online without relying on a marketplace?',
        answerEs: 'Sí. Construimos tu catálogo y carrito de compras propios, conectados a pasarelas de pago directas, sin comisión por venta más allá del cobro normal de la pasarela.',
        answerEn: 'Yes. We build your own catalog and shopping cart, connected to direct payment gateways, with no per-sale commission beyond the gateway standard fee.',
      },
    ],
  },
  {
    slug: 'ciberseguridad',
    titleEs: 'Seguridad, infraestructura y soporte',
    titleEn: 'Security, Infrastructure & Support',
    heroBadgeEs: 'Auditoría · Nube · Soporte',
    heroBadgeEn: 'Auditing · Cloud · Support',
    taglineEs: "Revisamos y reforzamos la seguridad del software que ya tienes, protegemos los datos de tus clientes y configuramos tu infraestructura en la nube con respaldos, un plan de recuperación ante fallas y monitoreo con alertas automáticas. También te asesoramos antes de invertir en tecnología y damos soporte y mejoras continuas a tus sistemas.",
    taglineEn: "We review and strengthen the security of the software you already have, protect your customers' data and set up your cloud infrastructure with backups, a recovery plan for failures and monitoring with automated alerts. We also advise you before you invest in technology and provide ongoing support and improvements for your systems.",
    shortDescEs: 'Blindaje de software existente, auditorías de vulnerabilidades, infraestructura en la nube y un servicio de soporte que evoluciona tu sistema después del lanzamiento.',
    shortDescEn: 'Hardening for existing software, vulnerability auditing, cloud infrastructure, and an ongoing support service that keeps evolving your system after launch.',
    longDescEs: 'La seguridad digital no es un lujo: ayuda a que tu empresa no sufra hackeos, fugas de datos o multas por incumplimiento. Auditamos lo que ya tienes, blindamos tu infraestructura en la nube, y seguimos ahí después de la entrega con monitoreo con alertas automáticas y soporte continuo.',
    longDescEn: "Digital security isn't a luxury — it helps keep your business from suffering breaches, data leaks, or compliance fines. We audit what you already have, harden your cloud infrastructure, and stay on with automated-alert monitoring and ongoing support after delivery.",
    accentColor: '#f0435c',
    accentColorLight: '#b4142c',
    glowColor: 'rgba(250, 204, 21, 0.25)',
    practicalSolutions: [
      {
        titleEs: 'Blindaje para software que ya tienes',
        titleEn: 'Hardening for Existing Software',
        descriptionEs: 'Auditamos el software que ya tienes y tapamos los huecos antes de que alguien los encuentre.',
        descriptionEn: 'We audit your existing software and patch the gaps before someone else finds them.',
        iconType: 'shield',
      },
      {
        titleEs: 'Protección de datos de clientes y pagos',
        titleEn: 'Customer & Payment Data Protection',
        descriptionEs: 'Ciframos contraseñas, documentos y datos sensibles.',
        descriptionEn: 'We encrypt passwords, documents, and sensitive data.',
        iconType: 'database',
      },
      {
        titleEs: 'Copias de seguridad y recuperación de desastres',
        titleEn: 'Automated Backups & Disaster Recovery',
        descriptionEs: 'Respaldos automáticos e independientes, listos para restaurar cuando los necesites.',
        descriptionEn: 'Automated, independent backups, ready to restore when you need them.',
        iconType: 'cloud',
      },
      {
        titleEs: 'Asesoría técnica antes de invertir',
        titleEn: 'Pre-Investment Tech Consultation',
        descriptionEs: 'Evaluamos propuestas de terceros y te decimos, sin filtro, si te están cobrando de más.',
        descriptionEn: "We review third-party quotes and tell you straight if you're being overcharged.",
        iconType: 'zap',
      },
      {
        titleEs: 'Infraestructura en la nube y monitoreo con alertas',
        titleEn: 'Cloud Infrastructure & Automated-Alert Monitoring',
        descriptionEs: 'Servidores en la nube con monitoreo activo y alertas antes de que la caída te alcance a ti.',
        descriptionEn: 'Cloud servers with active monitoring and alerts before downtime reaches you.',
        iconType: 'cloud',
      },
      {
        titleEs: 'Soporte y evolución continua',
        titleEn: 'Ongoing Support & Evolution',
        descriptionEs: 'Seguimos siendo tu equipo técnico después de la entrega: correcciones, mejoras, crecimiento.',
        descriptionEn: 'We stay your technical team after delivery: fixes, improvements, growth.',
        iconType: 'code',
      },
    ],
    whoIsItForEs: [
      'Empresas con software en producción que nunca fue auditado por expertos en seguridad.',
      'Negocios que manejan datos sensibles de clientes, compras o finanzas y temen filtraciones.',
      'Compañías que han sufrido intentos de hackeo, spam masivo o inyecciones de código.',
      'Founders que necesitan un ojo técnico senior para validar decisiones de arquitectura complejas.',
      'Negocios que ya tienen un sistema en producción y no quieren que se quede congelado el día del lanzamiento.',
    ],
    whoIsItForEn: [
      'Companies running production software that has never undergone formal security audits.',
      'Businesses handling sensitive client or financial data concerned about compliance risks.',
      'Organizations that experienced unauthorized access attempts, spam abuse, or SQL injections.',
      'Founders needing senior technical guidance to validate major architectural decisions.',
      'Businesses that already have a production system and do not want it to freeze on launch day.',
    ],
    deliverablesEs: [
      'Reporte ejecutivo de vulnerabilidades encontradas con nivel de riesgo (Crítico, Alto, Medio).',
      'Plan de mitigación y código de parcheo listo para implementar.',
      'Configuración de firewall en la nube (Cloudflare WAF) y reglas anti-DDoS.',
      'Políticas de autenticación con 2FA (doble factor) y hashing seguro de credenciales.',
      'Reporte de buenas prácticas de seguridad.',
      'Monitoreo de servidores con alertas automáticas ante caídas.',
      'Contrato de soporte mensual con tiempos de respuesta acordados contigo.',
    ],
    deliverablesEn: [
      'Executive vulnerability report classified by severity (Critical, High, Medium).',
      'Step-by-step mitigation plan and production-ready patch code.',
      'Cloud WAF (Cloudflare) configuration and anti-DDoS rule enforcement.',
      '2FA policy deployment and hardened credential hashing implementation.',
      'Security best-practices report and validation sign-off.',
      'Server monitoring with automatic downtime alerts.',
      'Monthly support contract with response times agreed with you.',
    ],
    techStack: [
      { name: 'OWASP Top 10 Standards', category: 'Normativas', highlight: 'Estándar global de seguridad' },
      { name: 'Cloudflare WAF', category: 'Protección Edge', highlight: 'Anti-DDoS y filtrado de bots' },
      { name: 'JWT & OAuth2', category: 'Autenticación', highlight: 'Sesiones seguras y tokens' },
      { name: 'bcrypt / Argon2', category: 'Criptografía', highlight: 'Hashing irreversible de contraseñas' },
      { name: 'SonarQube / Snyk', category: 'Análisis Estático', highlight: 'Detección de fallos en código' },
      { name: 'SSL / TLS Strict', category: 'Tráfico Seguro', highlight: 'Cifrado en tránsito punto a punto' },
      { name: 'AWS / DigitalOcean / Hetzner', category: 'Infraestructura Cloud', highlight: 'Servidores dimensionados a tu operación' },
      { name: 'UptimeRobot / Grafana', category: 'Observabilidad', highlight: 'Alertas antes de que el cliente note la caída' },
    ],
    faqs: [
      {
        questionEs: '¿Pueden auditar un software que no fue programado por ustedes?',
        questionEn: 'Can you audit software that was not developed by your team?',
        answerEs: 'Sí. Realizamos auditorías de código, pruebas de penetración y revisión de servidores para software heredado o construido por otras agencias, entregando un reporte claro y la solución directa a cada falla.',
        answerEn: 'Yes. We conduct white-box and black-box audits, penetration tests, and server hardening on legacy code or systems built by other vendors, providing clear remediation roadmaps.',
      },
      {
        questionEs: '¿Qué pasa después de que el proyecto se entrega?',
        questionEn: 'What happens after the project is delivered?',
        answerEs: 'Ofrecemos un contrato de soporte mensual donde damos mantenimiento, corregimos errores y agregamos mejoras. Tu sistema no se congela el día de la entrega.',
        answerEn: 'We offer a monthly support contract that covers maintenance, bug fixes, and new improvements. Your system does not freeze on delivery day.',
      },
    ],
  },
  {
    slug: 'diseno-ui-ux',
    titleEs: 'Diseño de interfaces y experiencia de usuario (UI/UX)',
    titleEn: 'UI/UX Design & User Experience',
    heroBadgeEs: 'Figma · Prototipos Navegables · Design Systems',
    heroBadgeEn: 'Figma · Clickable Prototypes · Design Systems',
    taglineEs: "Diseñamos las pantallas de tu producto antes de programarlo: partimos de cómo lo usan tus clientes, creamos prototipos interactivos en Figma y los validamos contigo. El resultado son interfaces claras, accesibles y adaptadas al celular, respaldadas por un sistema de diseño reutilizable que mantiene tu producto consistente mientras crece.",
    taglineEn: "We design your product's screens before a single line of code: we start from how your customers use it, build interactive prototypes in Figma and validate them with you. The result is clear, accessible, mobile-ready interfaces backed by a reusable design system that keeps your product consistent as it grows.",
    shortDescEs: 'Diseño intuitivo, prototipos interactivos antes de programar y sistemas visuales modernos optimizados para celulares.',
    shortDescEn: 'Intuitive design, clickable interactive prototypes before coding, and modern visual systems optimized for mobile.',
    longDescEs: 'El buen diseño hace que un producto complejo se sienta simple. Prototipamos cada pantalla en Figma y la probamos con usuarios reales antes de escribir una sola línea de código.',
    longDescEn: 'Great design makes complex software feel effortless. We prototype every screen in Figma and test it with real users before a single line of code gets written.',
    accentColor: '#f7a3c6',
    accentColorLight: '#b8336f',
    glowColor: 'rgba(244, 63, 94, 0.25)',
    practicalSolutions: [
      {
        titleEs: 'Mira tu producto antes de programarlo',
        titleEn: 'Test Your Product Before Coding',
        descriptionEs: 'Prototipos totalmente interactivos para validar la idea con clientes reales antes de invertir en desarrollo.',
        descriptionEn: 'Fully interactive prototypes to validate your idea with real users before investing in development.',
        iconType: 'design',
      },
      {
        titleEs: 'Software fácil de usar',
        titleEn: 'Intuitive Software',
        descriptionEs: 'Flujos limpios: cualquier persona encuentra lo que busca sin perderse.',
        descriptionEn: 'Clean flows: anyone finds what they need without getting lost.',
        iconType: 'zap',
      },
      {
        titleEs: 'Adaptación perfecta al celular',
        titleEn: 'Flawless Mobile-First Experience',
        descriptionEs: 'Cada botón y menú pensado para usarse con una sola mano, en cualquier tamaño de pantalla.',
        descriptionEn: 'Every button and menu built for one-handed use, on any screen size.',
        iconType: 'mobile',
      },
      {
        titleEs: 'Sistemas de diseño reutilizables',
        titleEn: 'Reusable Design Systems',
        descriptionEs: 'Paleta, tipografías y componentes reutilizables para que tu marca se vea igual de bien en cada pantalla.',
        descriptionEn: 'Color palette, typography, and reusable components so your brand looks consistent on every screen.',
        iconType: 'code',
      },
    ],
    whoIsItForEs: [
      'Empresas con software funcional pero visualmente anticuado o difícil de entender para sus empleados.',
      'Startups que necesitan validar su interfaz con inversores o clientes antes de empezar a programar.',
      'Sitios web o tiendas con muchas visitas pero baja tasa de ventas debido a procesos confusos.',
      'Equipos de desarrollo que necesitan pantallas listas y componentes claros para programar sin dudas.',
    ],
    whoIsItForEn: [
      'Companies with functional yet visually dated or difficult-to-navigate internal tools.',
      'Startups needing polished interactive prototypes to pitch investors or validate product-market fit.',
      'Websites or stores with high traffic but poor conversion caused by cluttered checkouts.',
      'Engineering teams requiring structured, pixel-perfect design specs ready for implementation.',
    ],
    deliverablesEs: [
      'Archivo Figma editable con todos los flujos y pantallas del producto.',
      'Prototipo interactivo navegable para pruebas de usuario.',
      'Kit de componentes UI (Design System) con estados (hover, active, focus, disabled).',
      'Exportación de activos gráficos en SVG y WebP optimizados.',
      'Guía de especificaciones técnicas para el equipo de desarrollo.',
    ],
    deliverablesEn: [
      'Complete editable Figma file with all responsive screen flows.',
      'Clickable interactive prototype for user usability testing.',
      'Comprehensive UI component library covering all states (hover, active, disabled).',
      'Optimized SVG and WebP vector graphic assets.',
      'Developer handoff specs with typography, spacing tokens, and color styles.',
    ],
    techStack: [
      { name: 'Figma', category: 'Herramienta Principal', highlight: 'Prototipado interactivo y colaboración' },
      { name: 'Atomic Design System', category: 'Metodología', highlight: 'Componentes modulares' },
      { name: 'Tailwind CSS Tokens', category: 'Especificación', highlight: 'Tokens listos para código' },
      { name: 'WCAG 2.2 Guidelines', category: 'Accesibilidad', highlight: 'Contraste y legibilidad universal' },
      { name: 'Storybook Patterns', category: 'Documentación', highlight: 'Catálogo de componentes UI' },
    ],
    faqs: [
      {
        questionEs: '¿Por qué conviene diseñar antes de programar?',
        questionEn: 'Why is it better to design before coding?',
        answerEs: 'Cambiar un flujo o un botón en Figma toma minutos; cambiarlo cuando ya está programado puede tomar días y costar mucho más. Diseñar primero deja las correcciones caras fuera del desarrollo.',
        answerEn: 'Changing a flow or a button in Figma takes minutes; changing it once it\'s coded can take days and cost far more. Designing first keeps the expensive corrections out of development.',
      },
    ],
  },
  {
    slug: 'nube-aws',
    titleEs: 'Implementaciones en la nube de AWS',
    titleEn: 'AWS Cloud Implementations',
    heroBadgeEs: 'Reportes · Seguridad · IA · Automatización en AWS',
    heroBadgeEn: 'Reporting · Security · AI · Automation on AWS',
    taglineEs: "Diseñamos e implementamos tu infraestructura y servicios en Amazon Web Services para que tu operación escale con orden y control de costos. Desde reportes y tableros con QuickSight y Athena, seguridad con IAM, WAF y GuardDuty, hasta desarrollo y despliegue de IA con Bedrock o SageMaker y automatizaciones con Lambda, Step Functions y EventBridge — todo con infraestructura como código y migraciones planificadas.",
    taglineEn: "We design and implement your infrastructure and workloads on Amazon Web Services so your operation grows with clear structure and cost visibility. From dashboards and reporting with QuickSight and Athena, and security with IAM, WAF, and GuardDuty, to AI development and deployment with Bedrock or SageMaker and event-driven automation with Lambda, Step Functions, and EventBridge — built as infrastructure as code with planned migrations.",
    shortDescEs: 'Arquitectura, seguridad, reportes, desarrollo y despliegue de IA y automatizaciones en Amazon Web Services, con infraestructura como código y control de costos.',
    shortDescEn: 'Architecture, security, reporting, AI development and deployment, and automation on Amazon Web Services, built with infrastructure as code and cost-aware design.',
    longDescEs: 'En AWS puedes centralizar gran parte de tu operación técnica sin cargar con servidores físicos ni arquitecturas improvisadas. Te ayudamos a decidir qué conviene mover a la nube y hasta dónde llevarlo: desde migrar sistemas existentes y blindar accesos hasta montar tableros analíticos, flujos automáticos sin servidor o soluciones de inteligencia artificial listas para producción, siempre en tu propia cuenta de AWS.',
    longDescEn: 'On AWS you can centralize much of your technical operation without managing physical servers or improvised setups. We help you decide what makes sense to move to the cloud and how far to take it: from migrating existing workloads and hardening access to building analytics dashboards, serverless automation workflows, or production AI deployments — always inside your own AWS account.',
    accentColor: '#ee5f98',
    accentColorLight: '#c2185b',
    glowColor: 'rgba(249, 115, 22, 0.25)',
    practicalSolutions: [
      {
        titleEs: 'Reportes y tableros en AWS (QuickSight y Athena)',
        titleEn: 'Cloud Reporting & Dashboards (QuickSight & Athena)',
        descriptionEs: 'Centralizamos los datos de tus sistemas en S3 y bases de datos gestionadas para consultarlos con Athena y visualizar métricas de ventas, operación o finanzas en tableros interactivos de QuickSight.',
        descriptionEn: 'We centralize data from your systems in S3 and managed databases so you can query it with Athena and explore sales, operations, or finance metrics in interactive QuickSight dashboards.',
        iconType: 'chart',
      },
      {
        titleEs: 'Seguridad, permisos y protección perimetral',
        titleEn: 'Security, Access Control & Perimeter Protection',
        descriptionEs: 'Configuramos roles de mínimo privilegio con IAM, redes privadas (VPC), reglas de firewall con AWS WAF, cifrado de datos y detección continua de amenazas con GuardDuty.',
        descriptionEn: 'We configure least-privilege roles with IAM, private networks (VPC), firewall rules with AWS WAF, data encryption, and continuous threat detection with GuardDuty.',
        iconType: 'shield',
      },
      {
        titleEs: 'Desarrollo y despliegue de IA (Bedrock y SageMaker)',
        titleEn: 'AI Development & Deployment (Bedrock & SageMaker)',
        descriptionEs: 'Integramos modelos fundacionales mediante Amazon Bedrock o desplegamos modelos propios y pipelines de entrenamiento en SageMaker, manteniendo tus datos dentro de tu entorno de AWS.',
        descriptionEn: 'We integrate foundation models through Amazon Bedrock or build and deploy custom models and training pipelines on SageMaker while keeping your data inside your AWS environment.',
        iconType: 'ai',
      },
      {
        titleEs: 'Automatizaciones con Lambda, Step Functions y EventBridge',
        titleEn: 'Serverless Automation (Lambda, Step Functions & EventBridge)',
        descriptionEs: 'Conectamos procesos internos, procesamiento de archivos, alertas y sincronización entre servicios mediante funciones Lambda, flujos orquestados en Step Functions y eventos en EventBridge.',
        descriptionEn: 'We connect internal processes, file processing, alerts, and service integrations using Lambda functions, orchestrated Step Functions workflows, and EventBridge event routing.',
        iconType: 'zap',
      },
      {
        titleEs: 'Infraestructura como código y arquitectura consciente del gasto',
        titleEn: 'Infrastructure as Code & Cost-Aware Architecture',
        descriptionEs: 'Definimos tus entornos en código con CloudFormation o AWS CDK para replicarlos sin errores manuales, junto con presupuestos, etiquetas de gasto y alertas de consumo en CloudWatch.',
        descriptionEn: 'We define your environments in code with CloudFormation or AWS CDK so they can be reproduced without manual drift, paired with budgets, cost allocation tags, and CloudWatch spending alerts.',
        iconType: 'code',
      },
      {
        titleEs: 'Migración de aplicaciones y bases de datos a AWS',
        titleEn: 'Application & Database Migration to AWS',
        descriptionEs: 'Evaluamos tu infraestructura actual, diseñamos la arquitectura destino en tu propia cuenta de AWS y ejecutamos la migración por etapas para reducir riesgos e interrupciones.',
        descriptionEn: 'We review your current setup, design the target architecture inside your own AWS account, and run the migration in planned stages to reduce risk and disruption.',
        iconType: 'cloud',
      },
    ],
    whoIsItForEs: [
      'Empresas que quieren migrar servidores locales o infraestructura dispersa a una arquitectura ordenada en AWS.',
      'Equipos que necesitan reportes y tableros sobre grandes volúmenes de datos sin saturar sus bases operativas.',
      'Negocios que buscan desplegar funciones de inteligencia artificial manteniendo control sobre dónde viven sus datos.',
      'Operaciones que quieren automatizar tareas y conectar sistemas en la nube pagando solo por el uso real.',
      'Organizaciones que ya usan AWS pero quieren reforzar su seguridad, documentar su infraestructura o controlar su factura mensual.',
    ],
    whoIsItForEn: [
      'Companies looking to move local servers or scattered hosting into a well-structured AWS setup.',
      'Teams that need reporting and dashboards across growing datasets without slowing down production databases.',
      'Businesses planning to build or deploy AI capabilities while keeping control over where their data resides.',
      'Operations ready to automate tasks and connect cloud workloads while paying only for actual usage.',
      'Organizations already on AWS that want stronger security, reproducible infrastructure, or clearer monthly cost control.',
    ],
    deliverablesEs: [
      'Código e infraestructura como código (CloudFormation o AWS CDK) 100% de tu propiedad, desplegados en tu propia cuenta de AWS.',
      'Configuración base de seguridad: roles IAM de mínimo privilegio, VPC, WAF y alertas de GuardDuty.',
      'Flujos de automatización, tableros analíticos o despliegues de IA probados en entornos de desarrollo y producción.',
      'Paneles de observabilidad en CloudWatch junto con presupuestos y alertas de costo configurados.',
      'Plan y ejecución de migración de datos o aplicaciones con validación previa al cambio.',
      'Documentación de arquitectura, guía de operación y sesión de entrega para tu equipo.',
    ],
    deliverablesEn: [
      '100% of your code and infrastructure-as-code templates (CloudFormation or AWS CDK) owned by you, deployed in your own AWS account.',
      'Baseline security setup: least-privilege IAM roles, VPC networking, WAF rules, and GuardDuty findings.',
      'Automation workflows, analytics dashboards, or AI deployments verified across staging and production.',
      'CloudWatch observability dashboards paired with configured AWS Budgets and cost alerts.',
      'Planned application or data migration with validation prior to cutover.',
      'Architecture documentation, operational runbooks, and a handover session for your team.',
    ],
    techStack: [
      { name: 'Amazon QuickSight / Athena', category: 'Reportes y Datos', highlight: 'Tableros y consultas sobre S3' },
      { name: 'AWS IAM / WAF / GuardDuty', category: 'Seguridad', highlight: 'Permisos, firewall y detección' },
      { name: 'AWS Bedrock / SageMaker', category: 'Inteligencia Artificial', highlight: 'Desarrollo y despliegue de IA' },
      { name: 'AWS Lambda / Step Functions', category: 'Automatización', highlight: 'Flujos y procesos sin servidor' },
      { name: 'Amazon EventBridge', category: 'Automatización', highlight: 'Integración orientada a eventos' },
      { name: 'AWS CloudFormation / CDK', category: 'Infraestructura como Código', highlight: 'Entornos reproducibles y versionados' },
      { name: 'Amazon S3 / RDS', category: 'Almacenamiento y Datos', highlight: 'Datos duraderos y bases gestionadas' },
      { name: 'Amazon CloudWatch', category: 'Observabilidad y Costos', highlight: 'Métricas, alertas y control de gasto' },
    ],
    faqs: [
      {
        questionEs: '¿La cuenta de AWS queda a nombre de mi empresa?',
        questionEn: 'Is the AWS account registered under my company name?',
        answerEs: 'Sí. Toda la implementación se realiza en tu propia cuenta de AWS para que tú conserves el control de accesos, facturación, datos e infraestructura como código desde el primer día.',
        answerEn: 'Yes. Everything is deployed inside your own AWS account so you retain full ownership of access controls, billing, data, and infrastructure-as-code templates from day one.',
      },
      {
        questionEs: '¿Cómo evitan que la factura de AWS se salga de control?',
        questionEn: 'How do you keep the AWS bill from getting out of control?',
        answerEs: 'Dimensionamos cada servicio según tu carga real, preferimos opciones bajo demanda cuando conviene y configuramos etiquetas de costo y alertas de presupuesto antes de pasar a producción.',
        answerEn: 'We size each service to your actual workload, favor pay-per-use components where they fit, and configure cost tags and budget alerts before going to production.',
      },
      {
        questionEs: '¿Podemos empezar con un solo módulo en AWS y crecer después?',
        questionEn: 'Can we start with a single workload on AWS and expand later?',
        answerEs: 'Sí. Podemos comenzar por una necesidad concreta —como reportes en QuickSight, una automatización con Lambda o un despliegue de IA en Bedrock— dejando la base lista para sumar más servicios cuando tu negocio lo pida.',
        answerEn: 'Yes. We can start with one focused goal — such as QuickSight reporting, a Lambda automation workflow, or an AI deployment on Bedrock — while leaving a clean foundation to expand as your business grows.',
      },
    ],
  },
];
