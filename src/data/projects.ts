export type ProjectCategory = 'web' | 'mobile' | 'system' | 'ai' | 'game';

export interface Project {
  title: string;
  titleEs: string;
  titleEn: string;
  /** One sentence for lists. */
  summaryEs: string;
  summaryEn: string;
  descriptionEs: string;
  descriptionEn: string;
  tags: string[];
  category: ProjectCategory;
  /** Empty when the repository is not public. */
  githubUrl: string;
  /** Illustrated banner. */
  ogImageUrl: string;
  /** Best real screenshot. Projects without one only have the illustration. */
  cover?: string;
  galleryImages?: string[];
  demoUrl?: string;
  backendUrl?: string;
  frontendUrl?: string;
}

export const projects: Project[] = [
  {
    title: 'Rey Asesino',
    titleEs: 'Rey Asesino',
    titleEn: 'Rey Asesino',
    summaryEs: 'Tienda de playeras con catálogo por colecciones, tallas disponibles y pedidos por WhatsApp.',
    summaryEn: 'A T-shirt store with a catalog by collection, available sizes and orders over WhatsApp.',
    descriptionEs:
      'Tienda de una marca mexicana de playeras estampadas. El catálogo se recorre por colecciones, se busca por diseño y se filtra por talla; cada playera tiene su página con precio y tallas disponibles. El pedido se cierra por WhatsApp, y el sitio explica entregas, envíos y cambios.',
    descriptionEn:
      'The store of a Mexican printed T-shirt brand. Shoppers browse the catalog by collection, search for a design and filter by size, and every shirt has its own page with its price and available sizes. Orders are placed over WhatsApp, and the site explains deliveries, shipping and exchanges.',
    tags: ['Next.js', 'React', 'TypeScript', 'Node.js'],
    category: 'web',
    githubUrl: '',
    ogImageUrl: '/proyectos/Patricio/Rey Asesino/banner.webp',
    cover: '/proyectos/Patricio/Rey Asesino/coleccion.webp',
    demoUrl: 'https://reyasesino.com/',
    galleryImages: [
      '/proyectos/Patricio/Rey Asesino/coleccion.webp',
      '/proyectos/Patricio/Rey Asesino/colecciones.webp',
      '/proyectos/Patricio/Rey Asesino/catalogo.webp',
      '/proyectos/Patricio/Rey Asesino/playera.webp',
      '/proyectos/Patricio/Rey Asesino/comprar.webp',
    ],
  },
  {
    title: 'WhispeRRust',
    titleEs: 'WhispeRRust',
    titleEn: 'WhispeRRust',
    summaryEs: 'Dictado por voz para Windows: mantienes una tecla, hablas y el texto aparece donde está tu cursor.',
    summaryEn: 'Voice dictation for Windows: hold a key, speak, and the text appears where your cursor is.',
    descriptionEs:
      'Aplicación de escritorio para Windows, escrita en Rust. Mantienes una tecla, hablas, y al soltarla el texto se pega en la app que estés usando. Whisper corre en tu propio equipo, con una GPU NVIDIA o solo con el procesador, así que tu voz no sale de tu computadora. Reconoce español, inglés y la mezcla de ambos, y guarda un historial donde puedes buscar tus dictados. Es de código abierto.',
    descriptionEn:
      'A desktop app for Windows, written in Rust. Hold a key, speak, and when you let go the text is pasted into whatever app you are using. Whisper runs on your own machine, with an NVIDIA GPU or just the processor, so your voice never leaves your computer. It handles Spanish, English and a mix of both, and keeps a searchable history of your dictations. It is open source.',
    tags: ['Rust', 'Tauri', 'Whisper', 'React', 'TypeScript'],
    category: 'ai',
    githubUrl: 'https://github.com/p5Patricio/WhispeRRust',
    ogImageUrl: '/proyectos/Patricio/WhispeRRust/banner.webp',
    cover: '/proyectos/Patricio/WhispeRRust/dictado.webp',
    demoUrl: 'https://whisperkey.symmetricalcode.com/',
    galleryImages: [
      '/proyectos/Patricio/WhispeRRust/dictado.webp',
      '/proyectos/Patricio/WhispeRRust/historial.webp',
      '/proyectos/Patricio/WhispeRRust/modelo.webp',
    ],
  },
  {
    title: 'TravelApp',
    titleEs: 'TravelApp',
    titleEn: 'TravelApp',
    summaryEs: "App móvil para descubrir destinos, con mapas, búsqueda y fichas de cada lugar.",
    summaryEn: "Mobile app for discovering destinations, with maps, search and a page for every place.",
    cover: '/proyectos/Lalo/TravelApp/img1.webp',
    descriptionEs:
      'App móvil para planear viajes. Buscas una ciudad y ves su historia, sus hoteles, restaurantes y cosas que hacer. Cada lugar tiene su ficha con calificación, dirección, teléfono y mapa.',
    descriptionEn:
      'A mobile app for planning trips. Search for a city to see its history, hotels, restaurants and things to do. Every place has its own page with a rating, address, phone number and map.',
    tags: ['Flutter', 'Dart', 'Firebase'],
    category: 'mobile',
    githubUrl: '',
    ogImageUrl: '/proyectos/Lalo/TravelApp/banner.webp',
    galleryImages: ['/proyectos/Lalo/TravelApp/img0.webp', '/proyectos/Lalo/TravelApp/img1.webp', '/proyectos/Lalo/TravelApp/img2.webp'],
  },
  {
    title: 'Eventos SMA',
    titleEs: 'Eventos SMA',
    titleEn: 'SMA Events',
    summaryEs: "La agenda cultural de San Miguel de Allende: consulta, publicación y administración de eventos.",
    summaryEn: "The cultural calendar of San Miguel de Allende: browse, publish and manage events.",
    cover: '/proyectos/Mario/EventosSMA/eventos1.webp',
    descriptionEs:
      'Esta plataforma web está enfocada en la visualización y gestión de eventos culturales y sociales en San Miguel de Allende. Su objetivo principal es ofrecer a los usuarios un espacio donde puedan consultar información actualizada sobre actividades, festividades y eventos relevantes de la ciudad. La aplicación permite mostrar eventos de forma dinámica, utilizando una arquitectura moderna que combina frontend y backend. Además, integra una base de datos para almacenar y gestionar la información de los eventos, lo que facilita su actualización y escalabilidad. El proyecto también destaca por el uso de despliegues en la nube, utilizando diferentes plataformas para frontend y backend, lo que refleja buenas prácticas de desarrollo moderno y separación de responsabilidades.',
    descriptionEn:
      'This web platform focuses on the visualization and management of cultural and social events in San Miguel de Allende. Its main objective is to offer users a space where they can access updated information about activities, festivities, and relevant events in the city. The application allows dynamic display of events using a modern architecture that combines frontend and backend. It also integrates a database to store and manage event information, facilitating updates and scalability. The project also stands out for its cloud deployments, using different platforms for frontend and backend, reflecting modern development best practices and separation of concerns.',
    tags: ['TypeScript', 'JavaScript', 'HTML5', 'CSS3', 'MongoDB', 'GitHub', 'Netlify', 'Render'],
    category: 'web',
    githubUrl: 'https://github.com/mariodelgadoh/eventos-san-miguel-de-allende.git',
    ogImageUrl: '/proyectos/Mario/EventosSMA/EventosSMA.webp',
    demoUrl: 'https://sma-eventos.netlify.app/',
    galleryImages: ['/proyectos/Mario/EventosSMA/EventosSMA.webp', '/proyectos/Mario/EventosSMA/eventos1.webp', '/proyectos/Mario/EventosSMA/eventos2.webp'
      , '/proyectos/Mario/EventosSMA/eventos3.webp', '/proyectos/Mario/EventosSMA/eventos4.webp', '/proyectos/Mario/EventosSMA/eventos5.webp'
      , '/proyectos/Mario/EventosSMA/eventos6.webp', '/proyectos/Mario/EventosSMA/eventos7.webp', '/proyectos/Mario/EventosSMA/eventos8.webp'
      , '/proyectos/Mario/EventosSMA/eventos9.webp', '/proyectos/Mario/EventosSMA/eventos10.webp'
    ], 
  },
  {
    title: 'Trámites Burócratas MX',
    titleEs: 'Trámites Burócratas MX',
    titleEn: 'Bureaucratic Procedures MX',
    summaryEs: "Requisitos y pasos de trámites de gobierno en un solo lugar, con panel para mantenerlos al día.",
    summaryEn: "Requirements and steps for government paperwork in one place, with a panel to keep them current.",
    cover: '/proyectos/Mario/Tramites/tramites5.webp',
    descriptionEs:
      'Trámites Burócratas MX es una plataforma web diseñada para facilitar el acceso a información sobre trámites gubernamentales en México. El sistema permite a los usuarios consultar requisitos, procesos y detalles relacionados con distintos trámites burocráticos de manera rápida y organizada. El objetivo principal del proyecto es reducir la dificultad que enfrentan muchas personas al buscar información dispersa o confusa sobre procedimientos administrativos, ofreciendo una interfaz intuitiva y accesible desde cualquier dispositivo. La aplicación utiliza una base de datos en la nube para gestionar la información de los trámites y está desplegada en una plataforma de hosting para garantizar disponibilidad en línea.',
    descriptionEn:
      "Bureaucratic Procedures MX is a web platform that makes information about government paperwork in Mexico easier to reach. People can look up requirements, steps and details for different procedures quickly and in order. The goal is to spare them from searching through scattered or confusing information, with a clear interface that works on any device. Procedures are stored in a cloud database and the site is hosted online.",
    tags: ['Vue.js', 'JavaScript', 'HTML5', 'CSS3', 'MongoDB', 'GitHub', 'Supabase', 'Netlify'],
    category: 'web',
    githubUrl: 'https://github.com/mariodelgadoh/Tramites-Burocratas-MX.git',
    ogImageUrl: '/proyectos/Mario/Tramites/Tramites.webp',
    demoUrl: 'https://tramites-burocratas.netlify.app/',
    galleryImages: ['/proyectos/Mario/Tramites/Tramites.webp', '/proyectos/Mario/Tramites/tramites1.webp', '/proyectos/Mario/Tramites/tramites2.webp',
      '/proyectos/Mario/Tramites/tramites3.webp','/proyectos/Mario/Tramites/tramites4.webp','/proyectos/Mario/Tramites/tramites5.webp',
      '/proyectos/Mario/Tramites/tramites6.webp','/proyectos/Mario/Tramites/tramites7.webp','/proyectos/Mario/Tramites/tramites8.webp',
      '/proyectos/Mario/Tramites/tramites9.webp','/proyectos/Mario/Tramites/tramites10.webp',
    ],
  },
  {
    title: 'Banderas del Mundo - Aplicación Web Interactiva',
    titleEs: 'Banderas del Mundo - Aplicación Web Interactiva',
    titleEn: 'World Flags - Interactive Web Application',
    summaryEs: "Juego para adivinar países por su bandera, con vidas y puntaje.",
    summaryEn: "A game about guessing countries by their flag, with lives and a score.",
    cover: '/proyectos/Mario/Banderas/banderas4.webp',
    descriptionEs:
      'Esta aplicación web interactiva permite explorar y visualizar banderas de distintos países del mundo. La aplicación consume una API externa (REST Countries API) para obtener información actualizada sobre los países, incluyendo sus banderas, capitales, poblaciones, idiomas y otras características relevantes. El objetivo principal del proyecto es ofrecer una experiencia visual atractiva y dinámica, donde el usuario pueda interactuar con los datos en tiempo real. Sirve como práctica para el consumo de APIs, manipulación del DOM y desarrollo de interfaces modernas en el frontend.',
    descriptionEn:
      'This interactive web application allows you to explore and view flags from different countries around the world. The application consumes an external API (REST Countries API) to obtain up-to-date information about countries, including their flags, capitals, populations, languages, and other relevant characteristics. The main objective of the project is to offer an attractive and dynamic visual experience, where the user can interact with data in real time. It serves as practice for API consumption, DOM manipulation, and modern frontend interface development.',
    tags: ['HTML5', 'CSS3', 'JavaScript', 'API REST', 'Vercel', 'GitHub'],
    category: 'game',
    githubUrl: 'https://github.com/mariodelgadoh/banderas.git',
    ogImageUrl: '/proyectos/Mario/Banderas/banderas.webp',
    demoUrl: 'https://banderamaestra.vercel.app/',
    galleryImages: ['/proyectos/Mario/Banderas/banderas.webp','/proyectos/Mario/Banderas/banderas1.webp', '/proyectos/Mario/Banderas/banderas2.webp', '/proyectos/Mario/Banderas/banderas3.webp',
      '/proyectos/Mario/Banderas/banderas4.webp', '/proyectos/Mario/Banderas/banderas5.webp', '/proyectos/Mario/Banderas/banderas6.webp', '/proyectos/Mario/Banderas/banderas7.webp',
      '/proyectos/Mario/Banderas/banderas8.webp', '/proyectos/Mario/Banderas/banderas9.webp', '/proyectos/Mario/Banderas/banderas10.webp'
    ],
  },
  {
    title: 'Pokédex Web App',
    titleEs: 'Pokédex Web App',
    titleEn: 'Pokédex Web App',
    summaryEs: "Buscador de Pokémon con ficha de cada uno, más un memorama y un juego de adivinanzas.",
    summaryEn: "A Pokémon finder with a page for each one, plus a memory game and a guessing game.",
    cover: '/proyectos/Mario/Pokedex/pokedex-list.webp',
    descriptionEs:
      'Este proyecto es una aplicación web interactiva tipo Pokédex, que permite consultar información detallada de distintos Pokémon de manera dinámica. La aplicación consume datos desde una API externa (PokéAPI) para mostrar información como nombre, imagen, habilidades, tipos y otras características relevantes de cada Pokémon. El objetivo principal del proyecto es demostrar habilidades en desarrollo frontend, manejo de datos asíncronos y diseño de interfaces amigables para el usuario.',
    descriptionEn:
      'This project is an interactive Pokédex-style web application that allows querying detailed information about different Pokémon dynamically. The application consumes data from an external API (PokéAPI) to display information such as name, image, abilities, types, and other relevant characteristics of each Pokémon. The main objective of the project is to demonstrate skills in frontend development, asynchronous data handling, and user-friendly interface design.',
    tags: ['HTML5', 'CSS3', 'JavaScript', 'Fetch API', 'PokéAPI', 'Vercel', 'GitHub', 'React'],
    category: 'game',
    githubUrl: 'https://github.com/mariodelgadoh/pokedex.git',
    ogImageUrl: '/proyectos/Mario/Pokedex/pokedex.webp',
    galleryImages: ['/proyectos/Mario/Pokedex/pokedex.webp', '/proyectos/Mario/Pokedex/pokedex-details.webp', '/proyectos/Mario/Pokedex/pokedex-end-game.webp', '/proyectos/Mario/Pokedex/pokedex-generation.webp',
      '/proyectos/Mario/Pokedex/pokedex-list.webp', '/proyectos/Mario/Pokedex/pokedex-main.webp', '/proyectos/Mario/Pokedex/pokedex-Memory-Game.webp', '/proyectos/Mario/Pokedex/pokedex-menu-games.webp',
      '/proyectos/Mario/Pokedex/pokedex-results.webp', '/proyectos/Mario/Pokedex/pokedex-search.webp'
     ],
  },
  {
    title: 'ERP Enlaces Terrestres Nacionales (ETN)',
    titleEs: 'ERP Enlaces Terrestres Nacionales (ETN)',
    titleEn: 'ERP Enlaces Terrestres Nacionales (ETN)',
    summaryEs: "Siete departamentos en un sistema: personal, finanzas, inventario, compras, proveedores, ventas y logística.",
    summaryEn: "Seven departments in one system: staff, finance, inventory, purchasing, suppliers, sales and logistics.",
    cover: '/proyectos/Mario/ERP-ETN/reporte.webp',
    descriptionEs:
      'Sistema ERP desarrollado para la empresa de transporte Enlaces Terrestres Nacionales (ETN) que integra y gestiona eficientemente las operaciones internas a través de siete departamentos principales: Recursos Humanos, Finanzas, Inventarios, Compras, Proveedores, Ventas y Logística. El sistema cuenta con un usuario Admin con acceso total, así como usuarios generales y responsables para cada área.',
    descriptionEn:
      'ERP system developed for the transportation company Enlaces Terrestres Nacionales (ETN) that integrates and efficiently manages internal operations through seven main departments: Human Resources, Finance, Inventory, Purchasing, Suppliers, Sales, and Logistics. The system has an Admin user with full access, as well as general users and managers for each area.',
    tags: ['Python', 'Tkinter', 'SQLite', 'Matplotlib', 'Hashlib'],
    category: 'system',
    githubUrl: 'https://github.com/mariodelgadoh/erp-etn-mario-delgado.git',
    ogImageUrl: '/proyectos/Mario/ERP-ETN/etn.webp',
    galleryImages: ['/proyectos/Mario/ERP-ETN/etn.webp', '/proyectos/Mario/ERP-ETN/admin.webp', '/proyectos/Mario/ERP-ETN/compras.webp', '/proyectos/Mario/ERP-ETN/erp-login.webp',
      '/proyectos/Mario/ERP-ETN/finanzas.webp', '/proyectos/Mario/ERP-ETN/inventario.webp', '/proyectos/Mario/ERP-ETN/logistica.webp', '/proyectos/Mario/ERP-ETN/proveedores.webp',
      '/proyectos/Mario/ERP-ETN/rh.webp', '/proyectos/Mario/ERP-ETN/venta.webp', '/proyectos/Mario/ERP-ETN/reporte.webp'
    ],
  },
  {
    title: 'Infinite Tic-Tac-Toe',
    titleEs: 'Gato Infinito',
    titleEn: 'Infinite Tic-Tac-Toe',
    summaryEs: "El gato de siempre, pero la partida nunca termina en empate.",
    summaryEn: "The classic game, except a match never ends in a draw.",
    descriptionEs:
      'Juego de gato infinito con mecánicas innovadoras. Desarrollado con TypeScript para una experiencia interactiva y adictiva.',
    descriptionEn:
      'Infinite tic-tac-toe game with innovative mechanics. Built with TypeScript for an interactive and addictive experience.',
    tags: ['TypeScript', 'JavaScript', 'Game'],
    category: 'game',
    githubUrl: 'https://github.com/p5Patricio/infinite-tic-tac-toe',
    ogImageUrl: '/proyectos/Patricio/Infinite Tic-Tac-Toe/banner.webp',
    galleryImages: ['/proyectos/Patricio/Infinite Tic-Tac-Toe/banner.webp'],
  },
  {
    title: 'Simulador de Órbitas Planetarias',
    titleEs: 'Simulador de Órbitas Planetarias',
    titleEn: 'Planetary Orbits Simulator',
    summaryEs: "Calcula y dibuja las órbitas del sistema solar con métodos numéricos.",
    summaryEn: "Calculates and draws the orbits of the solar system with numerical methods.",
    cover: '/proyectos/Mario/Orbitas/orbitas-planetas.webp',
    descriptionEs:
      'Programa de Simulación de Órbitas Planetarias y Cálculo del Error Cuadrático Medio. En el ámbito de la astronomía y la exploración espacial, la comprensión precisa de las órbitas planetarias es crucial para diversas aplicaciones, que van desde la investigación científica hasta el diseño de misiones espaciales. Este proyecto se enfoca en el desarrollo de un programa, accesible a través de una página web, que permite simular las órbitas planetarias dentro del sistema solar. La evaluación de la exactitud de las simulaciones se realiza mediante el uso del error cuadrático medio (ECM). El programa emplea métodos numéricos avanzados, como el método de Newton-Raphson, para el cálculo de la anomalía excéntrica y la minimización del error cuadrático.',
    descriptionEn:
      'Planetary Orbits Simulation Program and Mean Squared Error Calculation. In the field of astronomy and space exploration, precise understanding of planetary orbits is crucial for various applications, ranging from scientific research to space mission design. This project focuses on developing a program, accessible through a web page, that allows simulating planetary orbits within the solar system. The accuracy of the simulations is evaluated using the mean squared error (MSE). The program employs advanced numerical methods, such as the Newton-Raphson method, for calculating eccentric anomaly and minimizing quadratic error.',
    tags: ['JavaScript', 'HTML5', 'CSS3', 'Metodos Numéricos', 'Newton-Raphson', 'GitHub'],
    category: 'web',
    githubUrl: 'https://github.com/mariodelgadoh/orbitasplanetarias.git',
    ogImageUrl: '/proyectos/Mario/Orbitas/sistemasolar.webp',
    galleryImages: ['/proyectos/Mario/Orbitas/sistemasolar.webp', '/proyectos/Mario/Orbitas/orbitas-inicio.webp', '/proyectos/Mario/Orbitas/orbitas-anomalia.webp', '/proyectos/Mario/Orbitas/orbitas-excentricidad.webp',
      '/proyectos/Mario/Orbitas/orbitas-info.webp', '/proyectos/Mario/Orbitas/orbitas-operaciones.webp', '/proyectos/Mario/Orbitas/orbitas-planetas.webp', '/proyectos/Mario/Orbitas/orbitas-resultados.webp',
      '/proyectos/Mario/Orbitas/orbitas-sistemasolar.webp', '/proyectos/Mario/Orbitas/orbitas-tabla.webp', '/proyectos/Mario/Orbitas/orbitas-visualizacion.webp'
    ],
  },
  {
    title: 'Art Classifier',
    titleEs: 'Clasificador de Arte',
    titleEn: 'Art Classifier',
    summaryEs: "Red neuronal que reconoce a qué categoría pertenece una obra de arte.",
    summaryEn: "A neural network that recognises which category a work of art belongs to.",
    descriptionEs:
      'Clasificador de obras de arte usando inteligencia artificial. Identifica estilos, artistas y movimientos artísticos automáticamente.',
    descriptionEn:
      'Artwork classifier using artificial intelligence. Automatically identifies styles, artists and art movements.',
    tags: ['Python', 'AI', 'Computer Vision'],
    category: 'ai',
    githubUrl: 'https://github.com/p5Patricio/Art_Classifier',
    ogImageUrl: '/proyectos/Patricio/Art Classifier/banner.webp',
    galleryImages: ['/proyectos/Patricio/Art Classifier/banner.webp'],
  },
  {
    title: 'Fitodex',
    titleEs: 'Fitodex',
    titleEn: 'Fitodex',
    summaryEs: "Buscador de pesticidas y fertilizantes por nombre comercial o ingrediente activo, para gente del campo.",
    summaryEn: "A search tool for pesticides and fertilizers by trade name or active ingredient, for people who farm.",
    cover: '/proyectos/Mario/Fitodex/inicio.webp',
    descriptionEs:
      "Fitodex ha sido desarrollada para facilitar el acceso a información técnica sobre pesticidas y fertilizantes, dirigida a productores agrícolas, técnicos y profesionales del sector agropecuario. Su función principal es permitir una búsqueda ágil y precisa de productos mediante el nombre comercial o el ingrediente activo, brindando apoyo en la toma de decisiones relacionadas con el manejo fitosanitario de los cultivos.",
    descriptionEn:
      "Fitodex makes technical information about pesticides and fertilizers easier to reach for growers, technicians and farming professionals. Its main job is a fast, precise search by trade name or active ingredient, to support decisions about protecting crops.",
    tags: ['Vue.js', 'JavaScript', 'Node.js', 'MongoDB', 'Docker', 'HTML5', 'CSS3', 'GitHub'],
    category: 'web',
    githubUrl: 'https://github.com/mariodelgadoh/frontend-fitodex.git',
    ogImageUrl: '/proyectos/Mario/Fitodex/fito.webp',
    demoUrl: 'https://frontend-fitodex.fly.dev/',
    galleryImages: ['/proyectos/Mario/Fitodex/fito.webp', '/proyectos/Mario/Fitodex/inicio.webp', '/proyectos/Mario/Fitodex/cultivos.webp', '/proyectos/Mario/Fitodex/insecticidas.webp',
      '/proyectos/Mario/Fitodex/ug.webp', '/proyectos/Mario/Fitodex/busqueda.webp', '/proyectos/Mario/Fitodex/detalles.webp', '/proyectos/Mario/Fitodex/ubicacion.webp',
      '/proyectos/Mario/Fitodex/editar.webp', '/proyectos/Mario/Fitodex/usuarios.webp', '/proyectos/Mario/Fitodex/login.webp'
     ],
    backendUrl: 'https://github.com/mariodelgadoh/backend-fitodex',
  },
];