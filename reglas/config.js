// Todos los números del juego. Cambiar un valor aquí cambia el comportamiento
// sin tocar ningún otro archivo. Las probabilidades van en porcentaje y suman 100.
// Lo que la etapa 1 retira de la vista (true = apagado). Nada se borra: los datos siguen
// guardados y cambiar un valor a false vuelve a encender esa pieza.
const APAGADO = {
  botin: true, // También críticos y combo.
  cofre: true,
  tickets: true,
  tentaciones: true,
  titulos: true, // También los fragmentos.
  escudos: true,
  probabilidades: true,
  xp: true, // XP y niveles siguen calculándose por dentro.
  jefes: true, // Sus pasos pendientes aparecen como tareas normales.
  ruleta: true, // Se entra a lo que pide el orden del día.
  hardcore: true, // Mientras esté apagado, sus interruptores no cuentan.
  regreso: true, // Pantallas aparte al volver; ahora se vuelve por la misma puerta.
};

export const encendido = (pieza) => !CONFIG.apagado[pieza];

export const CONFIG = {
  apagado: APAGADO,

  dia: {
    hora_cambio: 4, // Lo que se hace antes de esta hora cuenta para el día anterior.
    dias_para_evitada: 2,
  },

  xp: {
    inicio: 30,
    sesion: { 10: 16, 25: 40, 50: 80 }, // Minutos del temporizador: XP.
    mision: { facil: 15, media: 30, dura: 60 },
    factor_golpe: 2.5, // XP de un golpe = XP de su dificultad × este factor.
    rescate: 10,
    primer_golpe: 20,
    primer_golpe_hasta: 11, // Hora límite del primer golpe del día.
    bienvenida: 100,
  },

  mazmorra: {
    segundos_busqueda: 3,
    minutos_libres: 5, // Salir antes no cuenta; al cumplirlos se gana el día.
    minutos_por_defecto: 25, // Debe ser uno de los tiempos de xp.sesion.
  },

  // La luz del recibidor según la hora: madrugada suave, día claro, noche cálida.
  ambiente: {
    madrugada_desde: 4, // Hora en que empieza la madrugada (antes es noche).
    dia_desde: 7,
    noche_desde: 19, // Si el cierre de la noche es antes, la noche empieza con él.
  },

  // El musgo de la puerta: crece con lo pendiente del negocio y cada inicio de hoy lo limpia.
  musgo: {
    minimo: 0.06, // Algo de musgo siempre queda: es una casa vieja.
    por_tarea: 0.08, // Cada tarea pendiente del negocio.
    por_semana_esperando: 0.04, // Más si lleva días esperando (por cada 7 días, hasta 2 semanas).
    maximo: 0.85,
    limpia_por_inicio: 0.35, // Cada inicio de hoy quita esta parte del musgo que queda.
  },

  // El zorro nota cuando una tarea se queda siempre en el mínimo.
  encogimiento: {
    dias: 3, // Días seguidos con sesiones cortas en la misma tarea.
    minutos_max: 6, // Una sesión de hasta estos minutos cuenta como corta.
  },

  // El taller con cronómetro: cuenta hacia arriba, sin meta a la vista.
  taller: {
    minutos_base: 10, // Por dentro, un cronómetro paga la sesión como la de 10 minutos al pasarlos.
    preguntar_si_sigue: 90, // Minutos sin tocar nada antes de preguntar «¿Sigues?».
    espera_respuesta: 10, // Sin respuesta, la sesión se cierra en el último toque.
  },

  tickets: {
    inicio_evitada: 1,
    golpe: 1,
  },

  multiplicadores: {
    evitacion_por_dia: 0.1,
    evitacion_tope: 3,
    combo: [1, 1.1, 1.2, 1.3], // 1.er inicio, 2.º, 3.º, 4.º en adelante.
    racha_por_dia: 0.02,
    racha_tope: 0.3,
    racha_tope_hardcore: 0.5,
    hardcore: 1.15,
    enfurecido: 1.5,
    regreso: 2,
    critico: 2,
  },

  // Por atributo y por día. Después del último tramo se aplica `resto`.
  decrecientes: {
    tramos: [
      { xp: 150, cuenta: 1 },
      { xp: 150, cuenta: 0.5 },
    ],
    resto: 0.2,
  },

  niveles: {
    general: { base: 150, exponente: 1.7 },
    atributo: { base: 100, exponente: 1.6 },
    regalo: 0.1, // Parte de la barra que llega llena al subir de nivel.
  },

  racha: {
    dias_por_escudo: 7,
    escudos_maximo: 2,
    factor_sin_escudo: 0.5,
    dias_para_regreso: 2,
  },

  botin: [
    { tipo: 'xp', cantidad: 10, probabilidad: 60 },
    { tipo: 'xp', cantidad: 25, probabilidad: 25 },
    { tipo: 'ticket', cantidad: 1, probabilidad: 10 },
    { tipo: 'critico', cantidad: 1, probabilidad: 4 },
    { tipo: 'fragmento', cantidad: 1, probabilidad: 1 },
  ],

  cofre: {
    hora_por_defecto: '21:00',
    // Del más raro al más común: el legendario ocupa las tiradas más bajas y el común,
    // lo que queda hasta 100. Si cambias una probabilidad, ajusta también la del común.
    rarezas: [
      { rareza: 'legendario', probabilidad: 1, xp: 800, tickets: 3, fragmentos: 0, titulos: 1 },
      { rareza: 'epico', probabilidad: 7, xp: 300, tickets: 2, fragmentos: 1, titulos: 0 },
      { rareza: 'raro', probabilidad: 22, xp: 120, tickets: 1, fragmentos: 0, titulos: 0 },
      { rareza: 'comun', probabilidad: 70, xp: 50, tickets: 0, fragmentos: 0, titulos: 0 },
    ],
    piedad: 60, // El cofre número 60 sin legendario lo garantiza.
    margen_casi: 1, // Distancia al legendario para anunciar «Casi legendario».
    fragmentos_por_titulo: 3,
  },

  // Cuánto hay que llegar a tener para cada título. Los nombres están en titulos.js.
  titulos: {
    inicios: [1, 25, 100], // Inicios de tareas evitadas, en total.
    dias_ganados: [7, 30, 100],
    jefes: [1, 5, 10],
    nivel: [10, 20, 30],
  },

  tentaciones: {
    maximo: 3,
    precio_sugerido: 1,
    precio_maximo: 99,
  },

  jefes: {
    pospuesta_para_proponer: 3,
    dias_para_proponer_dura: 5,
    golpes_minimo: 3,
    golpes_maximo: 6,
    vida: 100,
    tamanos: { corto: 1, normal: 2, largo: 3 }, // Cuánta vida quita cada golpe frente a los otros.
    dias_enfurecido: 7,
    pago_apuesta: 3,
  },

  // Valores de prototipo. Qué aparece en cada nivel está en datos/personaje.json.
  personaje: {
    etapas: 5,
    niveles_por_etapa: 5, // Cambia de etapa en los niveles 5, 10, 15 y 20 de cada atributo.
    dias_sin_inicio_atributo: 3, // Días completos sin empezar nada que abren la conversación.
    dias_sin_inicio_total: 2,
    semanas_de_razones: 8,
    minutos_para_saludar: 30, // Fuera de la app al menos esto y, al volver, te saluda.
    // En qué orden pide las cosas: clientes, después la habitación y después el cuerpo.
    prioridad: ['negocio', 'calma', 'cuerpo', 'vinculos', 'mente', 'creacion'],
  },

  seleccion: {
    candidatas: 5,
    dificultad: { facil: 1, media: 1.5, dura: 2.5 },
    golpe: 2,
    foco: 1.2,
  },
};
