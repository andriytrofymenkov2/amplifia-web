/* =========================================================================
   Diagnóstico Grupo Amplifia 360 — Banco de preguntas y reglas
   -------------------------------------------------------------------------
   Para editar preguntas no hace falta tocar app.js.
   - Preguntas tipo "escala": 5 opciones ordenadas de PEOR (0 pts) a MEJOR (4 pts).
     Siempre se ofrece además "No sé", que puntúa 0 y queda registrado.
   - "solo": limita la pregunta a ciertos rubros base: industria | comercio | servicios.
   - Tipo "multi": selección múltiple; el puntaje sale de "puntajeMulti".
   ========================================================================= */

window.AMPLIFIA = window.AMPLIFIA || {};

AMPLIFIA.pilares = {
  procesos: { nombre: 'Procesos', color: '#43590a' },
  ia:       { nombre: 'IA y datos', color: '#7a3ff2' },
  personas: { nombre: 'Personas', color: '#e0701a' },
};

AMPLIFIA.niveles = [
  { hasta: 20,  nombre: 'Inicial',       desc: 'Todo depende de las personas y de la urgencia del día.' },
  { hasta: 40,  nombre: 'Básico',        desc: 'Hay prácticas, pero informales y poco sostenidas.' },
  { hasta: 60,  nombre: 'En desarrollo', desc: 'Hay orden en lo principal; falta medir y sistematizar.' },
  { hasta: 80,  nombre: 'Gestionado',    desc: 'Se trabaja con método, responsables e indicadores.' },
  { hasta: 101, nombre: 'Optimizado',    desc: 'Mejora continua instalada y decisiones con datos.' },
];

/* ---------------- Perfil de la empresa (no puntúa) ---------------- */
AMPLIFIA.perfil = [
  { id: 'rubro', texto: '¿A qué se dedica principalmente tu empresa?', opciones: [
    { v: 'Industria / manufactura', base: 'industria' },
    { v: 'Construcción', base: 'industria' },
    { v: 'Comercio (mayorista o minorista)', base: 'comercio' },
    { v: 'Gastronomía, hotelería o turismo', base: 'servicios' },
    { v: 'Servicios profesionales o técnicos', base: 'servicios' },
    { v: 'Salud, educación u otros servicios', base: 'servicios' },
    { v: 'Agro / agroindustria', base: 'industria' },
  ]},
  { id: 'empleados', texto: '¿Cuántas personas trabajan en la empresa?', opciones: ['1 a 5', '6 a 15', '16 a 50', '51 a 200', 'Más de 200'] },
  { id: 'antiguedad', texto: '¿Hace cuánto que está en el mercado?', opciones: ['Menos de 2 años', '2 a 5 años', '6 a 15 años', 'Más de 15 años'] },
  { id: 'familiar', texto: '¿Es una empresa familiar?', opciones: ['Sí, primera generación', 'Sí, segunda generación o más', 'No'] },
  { id: 'sedes', texto: '¿Cuántas sedes, sucursales o plantas tiene?', opciones: ['Una', '2 a 3', '4 o más'] },
  { id: 'rol', texto: '¿Cuál es tu rol en la empresa?', opciones: ['Dueño/a o socio/a', 'Gerente general', 'Gerente o jefe de área', 'Responsable administrativo', 'Otro'] },
];

/* ---------------- Áreas (12) ---------------- */
AMPLIFIA.areas = [
/* ======================= PILAR PROCESOS ======================= */
{
  id: 'est', pilar: 'procesos', nombre: 'Estrategia y dirección', corto: 'Estrategia',
  intro: 'Hacia dónde va la empresa y cómo se conduce.',
  fortaleza: 'Rumbo claro: objetivos definidos y una dirección que planifica.',
  debilidad: 'Se gestiona el día a día sin un rumbo escrito ni metas compartidas.',
  oportunidad: 'Bajar la visión a un plan anual con metas por área y reuniones de seguimiento.',
  preguntas: [
    { id: 'est1', texto: '¿La empresa tiene una visión y objetivos a mediano plazo (2-3 años)?', opciones: [
      'No, trabajamos el día a día', 'Están en la cabeza del dueño', 'Están definidos, pero no escritos ni comunicados', 'Están escritos y el equipo los conoce', 'Están escritos, comunicados y se revisan con indicadores'] },
    { id: 'est2', texto: '¿Cómo se planifica el año?', opciones: [
      'No se planifica', 'Se piensa algo informalmente', 'Hay un plan con metas generales', 'Plan anual con metas por área y responsables', 'Plan con metas, responsables y seguimiento mensual'] },
    { id: 'est3', texto: '¿Hay reuniones de gestión periódicas entre quienes dirigen?', opciones: [
      'No', 'Solo cuando hay un problema', 'Son periódicas, pero sin agenda ni registro', 'Periódicas, con agenda', 'Periódicas, con agenda, compromisos y seguimiento'] },
    { id: 'est4', texto: '¿Tienen claro qué los diferencia de la competencia?', opciones: [
      'No lo pensamos', 'Tenemos una idea vaga', 'Lo tenemos claro los directivos', 'Está definido y lo usamos para vender', 'Está definido, lo medimos y guía nuestras decisiones'] },
    { id: 'est5', texto: 'Si el dueño o gerente se ausenta dos semanas, ¿qué pasa?', opciones: [
      'La empresa prácticamente se frena', 'Se acumulan muchas decisiones pendientes', 'Funciona, con bastantes llamados y consultas', 'Funciona bien; solo se consultan temas puntuales', 'Funciona normalmente; hay responsables con autonomía'] },
  ],
},
{
  id: 'pro', pilar: 'procesos', nombre: 'Procesos y operaciones', corto: 'Procesos',
  intro: 'Cómo se hace el trabajo de todos los días.',
  fortaleza: 'Procesos ordenados, documentados y con responsables claros.',
  debilidad: 'El trabajo depende de "cómo lo hace cada uno": poco estándar y cuellos de botella.',
  oportunidad: 'Mapear y estandarizar los procesos clave para ganar productividad sin sumar gente.',
  preguntas: [
    { id: 'pro1', texto: '¿Cómo están documentados los procesos clave de la empresa?', opciones: [
      'No están escritos, los sabe "la gente de siempre"', 'Algunos están escritos, pero desactualizados', 'Los principales están escritos y se usan', 'Documentados, actualizados y el personal se capacita con ellos', 'Además se revisan y mejoran periódicamente'] },
    { id: 'pro2', texto: '¿Está claro quién es responsable de cada tarea o proceso?', opciones: [
      'No, hace el que puede', 'Más o menos; hay superposiciones', 'En lo principal sí', 'Sí, cada proceso tiene un responsable', 'Sí, con responsables, reemplazos y objetivos por proceso'] },
    { id: 'pro3', texto: '¿Cómo se organiza el trabajo diario (producción, turnos, entregas, agenda)?', opciones: [
      'Sobre la marcha, apagando incendios', 'Con algo de planificación de palabra', 'Con una planificación semanal sencilla', 'Con planificación y prioridades claras para el equipo', 'Planificado, visible para todos y medido contra lo real'] },
    { id: 'pro4', texto: '¿Cómo están el orden y la limpieza de los lugares de trabajo?', opciones: [
      'Desordenados, se pierde tiempo buscando cosas', 'Se ordena de vez en cuando', 'Razonablemente ordenados', 'Cada cosa tiene su lugar y se mantiene', 'Hay un método (tipo 5S) con controles periódicos'] },
    { id: 'pro5', texto: '¿Tienen identificados los cuellos de botella (dónde se traba el trabajo)?', opciones: [
      'No', 'Los intuimos, pero no hicimos nada', 'Los conocemos y a veces actuamos', 'Los conocemos y tenemos acciones en marcha', 'Los medimos y los atacamos de forma sistemática'] },
    { id: 'pro6', solo: ['industria'], texto: '¿Cómo es el mantenimiento de máquinas y equipos?', opciones: [
      'Solo cuando se rompen', 'Mayormente correctivo, algo de preventivo', 'Hay un preventivo básico', 'Plan de mantenimiento preventivo con registros', 'Preventivo y predictivo, con indicadores de paradas'] },
    { id: 'pro7', solo: ['industria'], texto: '¿Cómo es el flujo de materiales y la distribución de la planta (layout)?', opciones: [
      'Hay muchos traslados, cruces y esperas', 'Funciona, pero sabemos que se puede mejorar', 'Es razonable, con algunos puntos de mejora', 'Está pensado para el flujo del proceso', 'Optimizado y revisado cuando cambia la producción'] },
    { id: 'pro8', solo: ['comercio'], texto: '¿Cómo son la atención, el cobro y la reposición en el local o depósito?', opciones: [
      'Cada uno lo hace a su manera', 'Hay pautas de palabra', 'Hay procedimientos básicos', 'Procedimientos claros que todo el equipo aplica', 'Procedimientos medidos (tiempos, errores) y mejorados'] },
    { id: 'pro9', solo: ['servicios'], texto: '¿Tienen estándares de servicio (tiempos de respuesta, protocolos de atención)?', opciones: [
      'No', 'Depende de cada persona', 'Algunos estándares básicos', 'Estándares definidos y conocidos por todos', 'Estándares definidos, medidos y mejorados'] },
  ],
},
{
  id: 'cal', pilar: 'procesos', nombre: 'Calidad y mejora continua', corto: 'Calidad',
  intro: 'Cómo aseguran lo que entregan y cómo aprenden de los errores.',
  fortaleza: 'Calidad controlada y una cultura que aprende de los errores.',
  debilidad: 'Los errores y reclamos se resuelven, pero no se analizan ni se evitan.',
  oportunidad: 'Medir errores y reclamos y atacar sus causas raíz con mejora continua.',
  preguntas: [
    { id: 'cal1', texto: '¿Cómo controlan la calidad de lo que entregan (producto o servicio)?', opciones: [
      'No hay control, nos enteramos por el cliente', 'Control informal, "a ojo"', 'Controles en algunos puntos', 'Controles definidos en todo el proceso', 'Controles definidos, con registros e indicadores'] },
    { id: 'cal2', texto: 'Cuando hay un reclamo de un cliente, ¿qué pasa?', opciones: [
      'Se resuelve como se puede', 'Se resuelve, pero no se registra', 'Se registra', 'Se registra y se busca la causa', 'Se registra, se analiza la causa y se toman acciones para que no se repita'] },
    { id: 'cal3', texto: '¿Miden errores, retrabajos, devoluciones o desperdicios?', opciones: [
      'No', 'Tenemos una idea aproximada', 'Medimos algunos, a veces', 'Los medimos de forma periódica', 'Los medimos, tenemos metas y los reducimos'] },
    { id: 'cal4', texto: '¿Existen espacios para proponer mejoras (sugerencias, reuniones de mejora)?', opciones: [
      'No', 'Las ideas surgen, pero no se canalizan', 'A veces se escuchan propuestas', 'Hay espacios definidos y algunas se implementan', 'Hay un sistema de mejora continua con seguimiento'] },
    { id: 'cal5', texto: '¿Trabajan con alguna norma o certificación (ISO, BPM, protocolos del sector)?', opciones: [
      'No y no lo evaluamos', 'Nos interesa, pero no empezamos', 'Aplicamos algunas prácticas', 'Estamos en proceso o certificados parcialmente', 'Certificados y la mantenemos activa'] },
  ],
},
{
  id: 'com', pilar: 'procesos', nombre: 'Comercial y clientes', corto: 'Comercial',
  intro: 'Cómo venden, cómo siguen a sus clientes y cómo los fidelizan.',
  fortaleza: 'Proceso comercial ordenado, con metas y seguimiento de clientes.',
  debilidad: 'La venta depende del esfuerzo individual, sin proceso ni seguimiento.',
  oportunidad: 'Ordenar el embudo comercial con un CRM simple y metas claras.',
  preguntas: [
    { id: 'com1', texto: '¿Tienen un proceso de venta definido (etapas, desde el contacto hasta el cierre)?', opciones: [
      'No, cada uno vende a su manera', 'Hay una forma de hacerlo, pero no está definida', 'Las etapas están definidas', 'Definidas y el equipo las aplica', 'Definidas, aplicadas y medidas (conversión por etapa)'] },
    { id: 'com2', texto: '¿Dónde registran a sus clientes y posibles clientes?', opciones: [
      'En ningún lado / en la memoria', 'En el WhatsApp o cuadernos', 'En planillas', 'En un sistema o CRM', 'En un CRM con seguimiento y recordatorios'] },
    { id: 'com3', texto: '¿Tienen metas comerciales y las siguen?', opciones: [
      'No', 'Metas generales, sin seguimiento', 'Metas con seguimiento ocasional', 'Metas por vendedor o canal, con seguimiento mensual', 'Metas, seguimiento semanal y acciones correctivas'] },
    { id: 'com4', texto: '¿Saben qué piensan sus clientes de ustedes (satisfacción)?', opciones: [
      'No lo sabemos', 'Por comentarios sueltos', 'Preguntamos de vez en cuando', 'Lo medimos con encuestas periódicas', 'Lo medimos y tomamos acciones con los resultados'] },
    { id: 'com5', texto: '¿Cómo trabajan la comunicación y el marketing (redes, web, publicidad)?', opciones: [
      'No hacemos', 'Publicamos de vez en cuando', 'Tenemos presencia, sin plan', 'Hay un plan y alguien a cargo', 'Hay un plan, presupuesto y medimos resultados'] },
    { id: 'com6', texto: '¿Hacen seguimiento posventa o acciones para que el cliente vuelva?', opciones: [
      'No', 'Solo si el cliente se comunica', 'Algunas acciones ocasionales', 'Acciones definidas de posventa', 'Programa de fidelización medido'] },
  ],
},
{
  id: 'abs', pilar: 'procesos', nombre: 'Compras, proveedores y stock', corto: 'Compras y stock',
  intro: 'Cómo compran, a quién y cómo manejan el inventario.',
  fortaleza: 'Compras y stock bajo control, con proveedores evaluados.',
  debilidad: 'Stock "a ojo": faltantes, sobrantes y plata inmovilizada.',
  oportunidad: 'Implementar control de stock con mínimos y reposición planificada.',
  preguntas: [
    { id: 'abs1', texto: '¿Cómo controlan el stock (mercadería, insumos o materiales)?', opciones: [
      'No lo controlamos', 'A ojo', 'Con planillas', 'Con un sistema', 'Con un sistema, stock mínimo y reposición planificada'] },
    { id: 'abs2', texto: '¿Con qué frecuencia tienen faltantes que frenan el trabajo o la venta?', opciones: [
      'Muy seguido', 'Bastante seguido', 'A veces', 'Rara vez', 'Casi nunca, y lo medimos'] },
    { id: 'abs3', texto: '¿Cómo es el proceso de compras?', opciones: [
      'Compra quien puede, cuando hace falta', 'Compra siempre la misma persona, sin criterio definido', 'Se piden algunos presupuestos', 'Hay un proceso: quién pide, quién autoriza, cómo se compara', 'Proceso definido y planificado según la demanda'] },
    { id: 'abs4', texto: '¿Evalúan a sus proveedores (calidad, plazos, precio)?', opciones: [
      'No', 'Informalmente', 'A los principales, de vez en cuando', 'Sí, con criterios definidos', 'Sí, con registros, y desarrollamos alternativas'] },
    { id: 'abs5', texto: '¿Hacen inventarios físicos y comparan con lo registrado?', opciones: [
      'Nunca', 'Muy de vez en cuando', 'Una vez al año', 'Periódicamente', 'Periódicamente y analizamos las diferencias'] },
  ],
},
{
  id: 'fin', pilar: 'procesos', nombre: 'Administración y finanzas', corto: 'Finanzas',
  intro: 'Cómo gestionan la plata (no te vamos a pedir ningún número).',
  fortaleza: 'Finanzas ordenadas: presupuesto, costos conocidos y caja proyectada.',
  debilidad: 'Se decide sin conocer costos reales ni proyectar la caja.',
  oportunidad: 'Armar un tablero financiero simple: costos, precios y flujo de caja.',
  preguntas: [
    { id: 'fin1', texto: '¿Arman un presupuesto anual (ingresos y gastos esperados)?', opciones: [
      'No', 'Una idea general', 'Un presupuesto que no se sigue', 'Presupuesto y control de vez en cuando', 'Presupuesto con control mensual de desvíos'] },
    { id: 'fin2', texto: '¿Proyectan el flujo de caja (lo que va a entrar y salir)?', opciones: [
      'No, miramos el saldo del banco', 'Solo cuando hay apuro', 'Proyección de corto plazo (semanas)', 'Proyección mensual a varios meses', 'Proyección actualizada que guía las decisiones'] },
    { id: 'fin3', texto: '¿Conocen el costo real de cada producto o servicio?', opciones: [
      'No', 'De forma aproximada', 'De los principales', 'De todos, con un método', 'De todos, actualizado y con márgenes por producto'] },
    { id: 'fin4', texto: '¿Cómo definen los precios?', opciones: [
      'Por intuición', 'Copiando a la competencia', 'Costo más un porcentaje', 'Costos y mercado', 'Costos, mercado y valor percibido, revisados periódicamente'] },
    { id: 'fin5', texto: '¿Están separadas las finanzas personales de las de la empresa?', opciones: [
      'No, se mezclan', 'Bastante mezcladas', 'Separadas en parte', 'Separadas, con algunas excepciones', 'Totalmente separadas, con retiros definidos'] },
    { id: 'fin6', texto: '¿Cada cuánto tienen información contable y financiera actualizada para decidir?', opciones: [
      'Solo cuando el contador cierra el balance', 'Cada tantos meses', 'Trimestral', 'Mensual', 'Semanal o en tiempo real'] },
  ],
},
{
  id: 'seg', pilar: 'procesos', nombre: 'Seguridad, higiene y ambiente', corto: 'Seguridad e higiene',
  intro: 'Cuidado de las personas, cumplimiento y ambiente.',
  fortaleza: 'Seguridad e higiene gestionadas, con prevención y registros.',
  debilidad: 'La seguridad se reduce a "tener ART": riesgo de accidentes y sanciones.',
  oportunidad: 'Implementar un programa preventivo de seguridad con capacitaciones y registros.',
  preguntas: [
    { id: 'seg1', texto: '¿Cómo gestionan la seguridad e higiene laboral?', opciones: [
      'No la gestionamos', 'Solo tenemos ART', 'ART y un asesor ocasional', 'Profesional de seguridad e higiene con visitas periódicas', 'Programa anual de seguridad con objetivos y seguimiento'] },
    { id: 'seg2', texto: '¿Tienen relevados los riesgos de cada puesto de trabajo?', opciones: [
      'No', 'Los conocemos de palabra', 'Relevamiento parcial', 'Relevamiento completo (matriz de riesgos)', 'Matriz actualizada con medidas de control'] },
    { id: 'seg3', texto: '¿Capacitan al personal en seguridad?', opciones: [
      'No', 'Solo al ingresar, de palabra', 'De vez en cuando', 'Plan de capacitación con registros firmados', 'Plan anual, con registros y evaluación'] },
    { id: 'seg4', texto: 'Cuando hay un accidente o casi accidente, ¿qué hacen?', opciones: [
      'Nada en particular', 'Se atiende y se sigue', 'Se registra', 'Se registra y se investiga la causa', 'Se registra, investiga y se toman acciones; medimos los índices'] },
    { id: 'seg5', texto: '¿Cuentan con elementos de protección, señalización y plan de emergencia?', opciones: [
      'No', 'Algunos elementos', 'Lo básico (matafuegos, botiquín)', 'Todo lo necesario y el plan de emergencia', 'Todo, con simulacros y controles periódicos'] },
    { id: 'seg6', texto: '¿Gestionan los residuos y el impacto ambiental?', opciones: [
      'No', 'Lo mínimo', 'Separamos algunos residuos', 'Hay una gestión definida y cumplimos la normativa', 'Gestión ambiental con objetivos de mejora'] },
  ],
},

/* ======================= PILAR IA Y DATOS ======================= */
{
  id: 'dat', pilar: 'ia', nombre: 'Datos e indicadores', corto: 'Datos e indicadores',
  intro: 'Qué miden y cómo usan la información para decidir.',
  fortaleza: 'Se decide con datos: indicadores claros y revisados.',
  debilidad: 'Se decide por intuición: hay pocos datos y están dispersos.',
  oportunidad: 'Definir 5-8 indicadores clave y verlos en un tablero automático.',
  preguntas: [
    { id: 'dat1', texto: '¿Dónde está la información de la empresa?', opciones: [
      'En papeles y en la cabeza de las personas', 'En planillas sueltas, cada uno la suya', 'En planillas con un formato estándar', 'En sistemas', 'En sistemas integrados, con tableros'] },
    { id: 'dat2', tipo: 'multi', texto: '¿Qué indicadores miden hoy? (marcá todos los que correspondan)', opciones: [
      'Ventas', 'Rentabilidad / márgenes', 'Productividad', 'Calidad / reclamos', 'Stock', 'Cobranzas / deudores', 'Ausentismo', 'Rotación de personal', 'Satisfacción de clientes', 'Accidentes', 'Cumplimiento de entregas o plazos'],
      ninguno: 'No medimos indicadores' },
    { id: 'dat3', texto: '¿Con qué frecuencia miran sus indicadores?', opciones: [
      'Nunca', 'Cuando hay un problema', 'De vez en cuando', 'Mensualmente', 'Semanalmente, en reuniones de gestión'] },
    { id: 'dat4', texto: '¿Las decisiones importantes se toman con datos o por intuición?', opciones: [
      'Por intuición', 'Mayormente por intuición', 'Mitad y mitad', 'Mayormente con datos', 'Con datos y análisis, siempre'] },
    { id: 'dat5', texto: '¿Qué tan confiables son sus datos (se cargan a tiempo y bien)?', opciones: [
      'No confiamos en ellos', 'Tienen muchos errores', 'Más o menos', 'Son confiables', 'Son confiables y se controlan'] },
  ],
},
{
  id: 'tec', pilar: 'ia', nombre: 'Sistemas, automatización e IA', corto: 'Sistemas e IA',
  intro: 'Herramientas digitales, automatización e inteligencia artificial.',
  fortaleza: 'Sistemas integrados y uso inteligente de automatización e IA.',
  debilidad: 'Mucho trabajo manual y sistemas que no conversan entre sí.',
  oportunidad: 'Automatizar tareas repetitivas e incorporar IA donde ahorra horas reales.',
  preguntas: [
    { id: 'tec1', texto: '¿Qué sistema de gestión usan?', opciones: [
      'Ninguno', 'Solo para facturar', 'Varios sistemas o planillas sueltos', 'Un sistema de gestión (ERP) para lo principal', 'ERP integrado con otras herramientas (CRM, web, banco)'] },
    { id: 'tec2', texto: '¿Cargan la misma información en más de un lugar?', opciones: [
      'Todo el tiempo', 'Seguido', 'A veces', 'Poco', 'No, los sistemas están conectados'] },
    { id: 'tec3', texto: '¿Cuánto tiempo se va en tareas manuales y repetitivas (copiar datos, armar reportes, mandar recordatorios)?', opciones: [
      'Muchísimo, es gran parte del día', 'Bastante', 'Algo', 'Poco', 'Muy poco, lo tenemos automatizado'] },
    { id: 'tec4', texto: '¿Usan inteligencia artificial (ChatGPT, Claude, Gemini, etc.) en la empresa?', opciones: [
      'No', 'Algunos por su cuenta, sin guía', 'Varios la usan para tareas puntuales', 'Hay usos definidos con objetivos', 'Integrada en procesos, con reglas de uso'] },
    { id: 'tec5', texto: '¿Tienen automatizaciones (avisos, reportes, mensajes o flujos automáticos)?', opciones: [
      'Ninguna', 'Alguna muy básica', 'Algunas', 'Varias, en procesos clave', 'Muchas, y las vamos ampliando'] },
    { id: 'tec6', texto: '¿Cómo cuidan la información (copias de seguridad, accesos, contraseñas)?', opciones: [
      'No lo pensamos', 'Lo mínimo', 'Algunas copias de seguridad', 'Copias periódicas y control de accesos', 'Política de seguridad informática definida y probada'] },
  ],
},

/* ======================= PILAR PERSONAS ======================= */
{
  id: 'lid', pilar: 'personas', nombre: 'Liderazgo', corto: 'Liderazgo',
  intro: 'Cómo conducen quienes tienen gente a cargo.',
  fortaleza: 'Liderazgo que delega, da feedback y desarrolla a su equipo.',
  debilidad: 'Líderes atrapados en lo operativo y decisiones concentradas.',
  oportunidad: 'Desarrollar a líderes y mandos medios para delegar y dar feedback.',
  preguntas: [
    { id: 'lid1', texto: '¿En qué se les va el tiempo a quienes dirigen?', opciones: [
      'Casi todo en apagar incendios', 'Mayormente en lo operativo', 'Mitad operativo, mitad gestión', 'Mayormente en gestión y personas', 'En estrategia, personas y mejora'] },
    { id: 'lid2', texto: '¿Cómo es la delegación?', opciones: [
      'No se delega, todo pasa por arriba', 'Se delegan tareas, pero se controla todo', 'Se delegan algunas responsabilidades', 'Se delegan responsabilidades con autonomía', 'Se delega, se acompaña y se desarrolla a las personas'] },
    { id: 'lid3', texto: '¿Los líderes dan feedback a sus colaboradores?', opciones: [
      'Solo cuando algo sale mal', 'Muy de vez en cuando', 'Informalmente', 'De forma periódica', 'Periódico, constructivo y con acuerdos de mejora'] },
    { id: 'lid4', texto: '¿Los mandos medios están preparados para liderar?', opciones: [
      'No hay mandos medios', 'Los hay, pero sin preparación como líderes', 'Algunos están preparados', 'La mayoría está preparada', 'Se los forma de manera continua'] },
    { id: 'lid5', texto: 'Cuando alguien comete un error, ¿cómo se maneja?', opciones: [
      'Se busca un culpable', 'Se reta y se sigue', 'Se corrige sin más', 'Se conversa y se corrige', 'Se analiza y se usa para aprender como equipo'] },
  ],
},
{
  id: 'equ', pilar: 'personas', nombre: 'Equipos, comunicación y clima', corto: 'Equipos y clima',
  intro: 'Cómo se comunican, colaboran y se sienten las personas.',
  fortaleza: 'Buen clima, comunicación fluida y equipos alineados.',
  debilidad: 'Comunicación entre áreas con fricciones y clima sin medir.',
  oportunidad: 'Mejorar la comunicación y el trabajo en equipo con acuerdos y rutinas.',
  preguntas: [
    { id: 'equ1', texto: '¿Cómo es la comunicación entre áreas o sectores?', opciones: [
      'Mala, con conflictos frecuentes', 'Hay fricciones seguido', 'Regular', 'Buena, con algunos roces', 'Fluida, con espacios de coordinación'] },
    { id: 'equ2', texto: '¿El equipo conoce los objetivos de la empresa y cómo aporta su trabajo?', opciones: [
      'No', 'Muy pocos', 'Algunos', 'La mayoría', 'Todos, y se los comunica de forma periódica'] },
    { id: 'equ3', texto: '¿Cómo se resuelven los conflictos entre personas?', opciones: [
      'No se resuelven, se acumulan', 'Interviene el dueño cuando explota', 'Se resuelven caso a caso', 'Se conversan con el líder a tiempo', 'Hay acuerdos y espacios para resolverlos'] },
    { id: 'equ4', texto: '¿Miden el clima laboral (cómo se siente la gente)?', opciones: [
      'No', 'Lo percibimos', 'Charlas informales', 'Encuestas de vez en cuando', 'Encuestas periódicas con planes de acción'] },
    { id: 'equ5', texto: '¿Hay reconocimiento a los buenos desempeños?', opciones: [
      'No', 'Muy rara vez', 'Informalmente', 'Sí, de forma habitual', 'Sí, con prácticas definidas'] },
    { id: 'equ6', texto: '¿Cómo son las reuniones de equipo?', opciones: [
      'No hay reuniones', 'Largas y sin conclusiones', 'Útiles a veces', 'Útiles, con temas claros', 'Breves, con agenda, acuerdos y seguimiento'] },
  ],
},
{
  id: 'tal', pilar: 'personas', nombre: 'Gestión del talento', corto: 'Talento',
  intro: 'Cómo incorporan, forman, evalúan y retienen a las personas.',
  fortaleza: 'Talento gestionado: roles claros, capacitación y evaluación.',
  debilidad: 'Sin roles claros ni plan de capacitación; rotación sin medir.',
  oportunidad: 'Armar roles, inducción y un plan de capacitación para retener talento.',
  preguntas: [
    { id: 'tal1', texto: '¿Están definidos los roles y responsabilidades de cada puesto?', opciones: [
      'No', 'De palabra', 'Algunos puestos', 'Todos los puestos, por escrito', 'Por escrito, actualizados y con competencias'] },
    { id: 'tal2', texto: '¿Cómo incorporan personal (selección)?', opciones: [
      'Por recomendación, sin proceso', 'Entrevista informal', 'Entrevistas con algún criterio', 'Proceso de selección definido', 'Proceso definido según el perfil del puesto'] },
    { id: 'tal3', texto: '¿Cómo es la inducción de una persona nueva?', opciones: [
      'Aprende sobre la marcha', 'Alguien le explica lo básico', 'Hay una inducción informal', 'Hay una inducción definida', 'Inducción definida, con materiales y seguimiento'] },
    { id: 'tal4', texto: '¿Tienen un plan de capacitación para el personal?', opciones: [
      'No capacitamos', 'Capacitaciones esporádicas', 'Capacitamos según lo que surge', 'Plan anual de capacitación', 'Plan anual según necesidades detectadas, medido'] },
    { id: 'tal5', texto: '¿Evalúan el desempeño de las personas?', opciones: [
      'No', 'Informalmente', 'A algunos', 'Sí, de forma periódica', 'Sí, con objetivos y planes de desarrollo'] },
    { id: 'tal6', texto: '¿Conocen la rotación y el ausentismo del personal?', opciones: [
      'No lo medimos', 'Tenemos una idea', 'Lo calculamos a veces', 'Lo medimos de forma periódica', 'Lo medimos, analizamos causas y actuamos'] },
    { id: 'tal7', texto: 'Si se va una persona clave, ¿qué pasa con su conocimiento?', opciones: [
      'Se pierde, nadie más sabe lo que hacía', 'Se pierde en buena parte', 'Otros saben algo', 'Hay reemplazos preparados para la mayoría de los puestos', 'Conocimiento documentado y reemplazos formados'] },
  ],
},
];

/* Puntaje de preguntas multi: cantidad de opciones marcadas -> 0..4 */
AMPLIFIA.puntajeMulti = n => (n === 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : 4);

/* ---------------- Contexto externo (Oportunidades / Amenazas del FODA) ---------------- */
AMPLIFIA.contexto = [
  { id: 'ctx1', texto: '¿Cómo ves la demanda de tu sector para los próximos 12 meses?', opciones: [
    { v: 'Creciendo', O: 'Demanda del sector en crecimiento: hay espacio para crecer si la operación acompaña.' },
    { v: 'Estable' },
    { v: 'Cayendo', A: 'Demanda del sector en baja: la eficiencia y la diferenciación se vuelven clave.' } ] },
  { id: 'ctx2', texto: '¿Cómo está la competencia?', opciones: [
    { v: 'Hay poca competencia', O: 'Poca competencia: oportunidad de consolidar la posición antes de que lleguen otros.' },
    { v: 'Normal' },
    { v: 'Cada vez más fuerte', A: 'Competencia en aumento: presión sobre precios y clientes.' } ] },
  { id: 'ctx3', texto: '¿Cuánto dependen de pocos clientes?', opciones: [
    { v: 'Clientes bien diversificados' },
    { v: 'Algunos clientes pesan bastante' },
    { v: 'Pocos clientes concentran la mayoría de las ventas', A: 'Alta dependencia de pocos clientes: perder uno impacta fuerte.' } ] },
  { id: 'ctx4', texto: '¿Cuánto dependen de pocos proveedores?', opciones: [
    { v: 'Tenemos alternativas' },
    { v: 'Algunos son difíciles de reemplazar' },
    { v: 'Dependemos de uno o dos proveedores críticos', A: 'Dependencia de proveedores críticos: riesgo de abastecimiento.' } ] },
  { id: 'ctx5', texto: '¿Es fácil conseguir personal calificado en tu zona?', opciones: [
    { v: 'Sí', O: 'Disponibilidad de personal calificado para crecer.' },
    { v: 'Más o menos' },
    { v: 'Es muy difícil', A: 'Escasez de personal calificado: retener y formar se vuelve crítico.' } ] },
  { id: 'ctx6', texto: 'En tecnología, ¿cómo está tu sector?', opciones: [
    { v: 'Bastante atrasado', O: 'Sector poco digitalizado: adoptar tecnología e IA puede ser un diferencial fuerte.' },
    { v: 'En el promedio', O: 'La IA todavía es nueva en el sector: quien la adopte primero gana ventaja.' },
    { v: 'La competencia ya está muy digitalizada', A: 'Competidores más digitalizados: riesgo de quedar atrás en costos y servicio.' } ] },
  { id: 'ctx7', texto: '¿Ves posibilidades de nuevos mercados o canales (otras ciudades, online, exportar)?', opciones: [
    { v: 'Sí, claramente', O: 'Nuevos mercados o canales disponibles para expandirse.' },
    { v: 'Quizás' },
    { v: 'No por ahora' } ] },
];

/* ---------------- Dolores (elegir hasta 3) ---------------- */
AMPLIFIA.dolores = [
  'Todo depende de mí / del dueño',
  'Procesos desordenados o que no escalan',
  'Errores, reclamos o retrabajos',
  'Ventas estancadas',
  'No sé si gano plata con cada producto o servicio',
  'Problemas de stock o compras',
  'Información dispersa, no tengo datos para decidir',
  'Mucho trabajo manual, no aprovechamos la tecnología o la IA',
  'Equipos desmotivados o mal clima',
  'Conflictos o mala comunicación entre áreas',
  'Rotación o dificultad para conseguir gente',
  'Mandos medios que no lideran',
  'Seguridad e higiene / cumplimiento legal',
];

/* ---------------- Contacto de Amplifia ---------------- */
AMPLIFIA.contacto = {
  whatsapp: '5491133278023',
  email: 'grupoamplifia@gmail.com',
  web: 'https://www.grupoamplifia.com',
};

/* ---------------- Primer paso sugerido por área (se muestra en "Tus 3 prioridades") ---------------- */
AMPLIFIA.primerPaso = {
  est: 'Escribir 3 objetivos para los próximos 12 meses, con un responsable cada uno, y revisarlos una vez por mes.',
  pro: 'Elegir el proceso que más problemas genera, dibujarlo paso a paso con quienes lo hacen y acordar una forma estándar de hacerlo.',
  cal: 'Empezar a registrar cada reclamo o error en una planilla simple y, una vez por mes, analizar las 3 causas más repetidas.',
  com: 'Cargar a todos los clientes y potenciales clientes en un solo lugar (un CRM simple) y definir las etapas de la venta.',
  abs: 'Definir un stock mínimo para los 20 artículos o insumos más críticos y revisarlo cada semana.',
  fin: 'Calcular el costo real de los 5 productos o servicios que más venden y armar un flujo de caja proyectado a 3 meses.',
  seg: 'Hacer un relevamiento de riesgos por puesto con un profesional de seguridad e higiene y registrar las capacitaciones.',
  dat: 'Elegir 5 indicadores clave, definir quién los carga y mirarlos juntos en una reunión mensual.',
  tec: 'Listar las tareas repetitivas que más horas consumen por semana y automatizar primero la más simple.',
  lid: 'Instalar una reunión semanal de 30 minutos de cada líder con su equipo, con acuerdos y seguimiento.',
  equ: 'Hacer una encuesta breve y anónima de clima, compartir los resultados con el equipo y acordar 2 acciones.',
  tal: 'Escribir la descripción de los puestos clave y armar un plan de capacitación anual sencillo.',
};

/* Áreas relacionadas con cada dolor (mismo orden que AMPLIFIA.dolores) */
AMPLIFIA.doloresArea = [
  ['est', 'lid'], ['pro'], ['cal'], ['com'], ['fin'], ['abs'], ['dat'], ['tec'], ['equ'], ['equ'], ['tal'], ['lid'], ['seg'],
];
