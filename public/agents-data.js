/* Fichas de agentes compartidas por las vistas 2D y 3D */

/* Género de cada agente (según su avatar) para asignar voces masculinas/femeninas
 * coherentes en la voz neuronal del servidor y en la voz del navegador.
 * Si cambias el género de un agente, cámbialo aquí y se respeta en ambos lados. */
export const AGENT_GENDERS = {
  orchestrator: "male",
  "module-architect": "female",
  "database-specialist": "male",
  "backend-specialist": "male",
  "frontend-specialist": "female",
  "security-specialist": "male",
  "qa-specialist": "female",
  "seo-specialist": "female",
};

export function getAgentGender(id) {
  return AGENT_GENDERS[id] || null;
}

export const AGENT_PROFILES = {
  orchestrator: {
    icon: "🧭",
    role: "Coordinador General",
    phase: "Todas las fases · cierre",
    mission:
      "Coordina cambios complejos, arma el plan por fases, delega en los especialistas y declara cuándo el trabajo está listo.",
    tasks: [
      "Interpretar la solicitud y definir el alcance",
      "Crear el plan por fases y asignar cada fase al especialista adecuado",
      "Delegar usando la herramienta de subagentes (task / subagent)",
      "Resolver conflictos entre especialistas",
      "Revisar el conjunto completo de cambios antes del cierre",
      "Actualizar MEMORY.md solo con decisiones confirmadas",
    ],
    skills: ["Todas según alcance"],
    scope: "Archivos autorizados por el alcance del trabajo; MEMORY.md solo en el cierre.",
    limits: [
      "No declarar terminado un cambio sin resultado de QA",
      "No aceptar pruebas no ejecutadas como aprobadas",
      "Proteger .env, secretos y archivos del núcleo",
    ],
    deliverable: "Resumen, archivos modificados, fases completadas, pruebas ejecutadas, riesgos y pendientes.",
  },

  "module-architect": {
    icon: "📐",
    role: "Arquitecto de Módulos",
    phase: "Fase 1 · ARCHITECTURE",
    mission:
      "Diseña el contrato y la estructura de un cambio antes de que otros agentes escriban código.",
    tasks: [
      "Inspeccionar módulos similares, especialmente Usuarios",
      "Definir nombres de tablas, columnas, archivos, endpoints y permisos",
      "Identificar dependencias, riesgos y compatibilidad con el núcleo",
      "Elegir referencias visuales en proyecto_base_metronic",
      "Entregar un contrato claro para base de datos, backend y frontend",
    ],
    skills: ["module-architecture", "create-crud-module"],
    scope: "Documentación de arquitectura solo si se solicita; no implementa cambios funcionales.",
    limits: [
      "No escribir código salvo pedido explícito del Coordinador",
      "No inventar convenciones que contradigan AGENTS.md o MEMORY.md",
    ],
    deliverable: "Alcance, estructura propuesta, contrato de datos, archivos afectados, riesgos y criterios de aceptación.",
  },

  "database-specialist": {
    icon: "🗄️",
    role: "Especialista de Base de Datos",
    phase: "Fase 2 · DATABASE (paralelo con Backend)",
    mission:
      "Diseña migraciones seguras, consistentes e idempotentes para MySQL/MariaDB.",
    tasks: [
      "Crear migraciones idempotentes en database/*.sql",
      "Definir claves primarias, foráneas, índices y colaciones",
      "Agregar campos de estado, borrado lógico y auditoría",
      "Registrar menú y permisos en cab_menu, cab_permisologia y cab_permiaccion (solo rol 1000)",
      "Validar sintaxis SQL, dependencias y riesgos",
    ],
    skills: ["db-migration"],
    scope: "database/*.sql y documentación técnica si el Coordinador lo autoriza.",
    limits: [
      "No editar migraciones posiblemente aplicadas",
      "No asumir columnas inexistentes: verificar el esquema real",
      "Las migraciones solo asignan permisos al rol Admin Master 1000",
    ],
    deliverable: "Migración, explicación de cambios, dependencias, riesgos y validación SQL.",
  },

  "backend-specialist": {
    icon: "⚙️",
    role: "Especialista Backend CodeIgniter 3",
    phase: "Fase 2 · BACKEND (paralelo con Database)",
    mission:
      "Implementa modelos, controladores y endpoints seguros siguiendo el patrón canónico del proyecto.",
    tasks: [
      "Controlador que extiende MY_Controller",
      "Modelo con DataTables server-side: count_todos, count_filtrados, get_datatable",
      "Endpoints index, tabla, datos, crear, actualizar y eliminar",
      "Validación centralizada, normalización de entrada y CSRF",
      "Autorización con autorizar_accion y bitácora en cada mutación",
    ],
    skills: ["backend-ci3"],
    scope: "application/controllers/, application/models/ y application/libraries/ autorizado.",
    limits: [
      "No modificar .env, Auth.php o MY_Controller.php sin autorización explícita",
      "Respetar el contrato HTTP: 200, 403, 404, 422 y 500",
    ],
    deliverable: "Archivos modificados, endpoints, validaciones, consultas y pruebas ejecutadas.",
  },

  "frontend-specialist": {
    icon: "🎨",
    role: "Especialista Frontend Metronic",
    phase: "Fase 3 · FRONTEND",
    mission:
      "Crea interfaces Metronic accesibles, responsivas y compatibles con los temas claro y oscuro.",
    tasks: [
      "Inspeccionar proyecto_base_metronic antes de maquetar",
      "Implementar vistas, DataTables server-side y modales AJAX",
      "Mantener el estándar obligatorio de botones de acciones en tablas",
      "Cuidar estados de carga/error y limpieza de formularios",
      "Evitar colores rígidos que rompan el modo oscuro",
    ],
    skills: ["frontend-metronic", "frontend-design"],
    scope: "application/views/ y assets/ dentro del alcance del módulo.",
    limits: [
      "No crear un estilo distinto por módulo para la columna Acciones",
      "No usar colores quemados en atributos style",
    ],
    deliverable: "Vistas, scripts, componentes de referencia usados y validaciones visuales.",
  },

  "seo-specialist": {
    icon: "📈",
    role: "Especialista SEO y Contenido",
    phase: "Fase 4 · SEO",
    mission:
      "Mejora la visibilidad orgánica de las páginas públicas sin comprometer seguridad, rendimiento, accesibilidad ni conversiones.",
    tasks: [
      "Revisar H1 único, jerarquía y metadatos (title, description, canonical, Open Graph)",
      "Validar JSON-LD, sitemap, robots e indexabilidad",
      "Asegurar noindex en login, registro, dashboard, perfil, compras, developers y API",
      "Optimizar Core Web Vitals, imágenes, fuentes y scripts de terceros",
      "Revisar contenido duplicado, keywords y analítica (GA4 / Search Console)",
    ],
    skills: ["seo-audit"],
    scope:
      "Vistas públicas, application/config/seo.php, robots.txt, sitemap.xml, controladores SEO públicos y docs/seo/.",
    limits: [
      "No modificar .env, RBAC, lógica de negocio ni pagos sin autorización",
      "No prometer posiciones en Google ni usar cloaking o texto oculto",
      "Mantener la landing en inglés salvo decisión de producto",
    ],
    deliverable: "Auditoría con hallazgos por severidad, cambios verificables, mapa de keywords y veredicto.",
  },

  "security-specialist": {
    icon: "🛡️",
    role: "Guardián de Seguridad",
    phase: "Fase 5 · SECURITY",
    mission:
      "Encuentra vulnerabilidades y controles ausentes antes de aprobar un cambio.",
    tasks: [
      "Revisar autenticación y autorización por URL, menú y permisos",
      "Verificar protección del rol Admin Master 1000 y autoprotección",
      "Auditar validación, sanitización, CSRF y respuestas de error",
      "Revisar subidas (MIME real), rutas físicas y exposición de archivos",
      "Buscar SQL injection, XSS, IDOR y exposición de información sensible",
    ],
    skills: ["security-audit"],
    scope: "Solo revisión; no corrige silenciosamente.",
    limits: [
      "Informar siempre el riesgo y el archivo afectado antes de corregir",
      "No modificar código sin autorización",
    ],
    deliverable: "Hallazgos ordenados por severidad, evidencia, impacto, corrección propuesta y resultado de la revisión.",
  },

  "qa-specialist": {
    icon: "🧪",
    role: "QA y Verificación",
    phase: "Fase 6 · QA",
    mission:
      "Ejecuta pruebas y comprueba que el cambio funciona sin regresiones; es obligatorio antes de cerrar cambios funcionales.",
    tasks: [
      "Validar sintaxis PHP y SQL de los archivos modificados",
      "Ejecutar pruebas automatizadas disponibles en tests/",
      "Probar endpoints (200, 403, 404, 422, 500) y flujos AJAX",
      "Cubrir casos borde: entrada vacía, IDs inexistentes, permisos, sesión expirada",
      "Revisar logs en application/logs/",
    ],
    skills: ["qa-module"],
    scope: "Solo revisión; no modifica código salvo autorización.",
    limits: [
      "No aprobar lo que no se pudo ejecutar: reportar NOT_RUN",
      "Separar fallos del entorno de fallos del código",
    ],
    deliverable: "Pruebas ejecutadas, resultado por prueba, defectos, regresiones, limitaciones y veredicto.",
  },
};

export function getAgentProfile(id) {
  if (AGENT_PROFILES[id]) return AGENT_PROFILES[id];
  return {
    icon: "🤖",
    role: "Agente auxiliar de OpenCode",
    phase: "Soporte",
    mission: "Sesión adicional de OpenCode fuera del flujo canónico de especialistas del proyecto.",
    tasks: ["Ejecutar la tarea solicitada por el usuario", "Reportar avances y resultados"],
    skills: ["—"],
    scope: "Según los permisos configurados en OpenCode.",
    limits: ["Respetar AGENTS.md y los contratos del proyecto."],
    deliverable: "Resultado de la sesión.",
  };
}
