// Plantillas para anotar sin pensar: cada una trae su atributo, su dificultad y un primer
// paso de 2 minutos. Las que terminan en «:» esperan el nombre del cliente o de la obra.
// El orden de los grupos sigue la prioridad: clientes, después la habitación y el cuerpo.
export const PLANTILLAS = [
  {
    grupo: 'Clientes',
    atributo: 'negocio',
    lista: [
      { titulo: 'Revisar el CRM 5 minutos', dificultad: 'facil', primer_paso: 'Abre el CRM y mira solo lo que vence esta semana.' },
      { titulo: 'Responder a:', dificultad: 'facil', primer_paso: 'Abre el chat y escribe solo la primera frase.' },
      { titulo: 'Confirmar fecha de instalación con:', dificultad: 'facil', primer_paso: 'Escribe la fecha que sí puedes cumplir, con un día de margen.' },
      { titulo: 'Avisar un retraso a:', dificultad: 'facil', primer_paso: 'Escribe «Te cuento cómo va tu pedido» y la nueva fecha. Nada más.' },
      { titulo: 'Enviar cotización a:', dificultad: 'media', primer_paso: 'Abre una cotización parecida y cámbiale el nombre.' },
      { titulo: 'Hacer el plano de:', dificultad: 'media', primer_paso: 'Abre el archivo y pon solo las medidas generales.' },
      { titulo: 'Cobrar el saldo a:', dificultad: 'facil', primer_paso: 'Busca el valor pendiente y escribe el mensaje de cobro.' },
    ],
  },
  {
    grupo: 'Proveedor y obra',
    atributo: 'negocio',
    lista: [
      { titulo: 'Pedir material al proveedor para:', dificultad: 'facil', primer_paso: 'Haz la lista de lo que falta, sin precios.' },
      { titulo: 'Recoger material un día antes de instalar:', dificultad: 'facil', primer_paso: 'Escríbele al proveedor para confirmar que está listo.' },
      { titulo: 'Alistar herramienta para la obra de:', dificultad: 'facil', primer_paso: 'Pon la caja de herramientas junto a la puerta.' },
    ],
  },
  {
    grupo: 'Habitación',
    atributo: 'calma',
    lista: [
      { titulo: 'Recoger la ropa del piso', dificultad: 'facil', primer_paso: 'Levanta solo la primera prenda.' },
      { titulo: 'Despejar el escritorio', dificultad: 'facil', primer_paso: 'Quita una sola cosa que no va ahí.' },
      { titulo: 'Sacar la basura del cuarto', dificultad: 'facil', primer_paso: 'Trae la bolsa.' },
    ],
  },
  {
    grupo: 'Cuerpo',
    atributo: 'cuerpo',
    lista: [
      { titulo: 'Caminar 10 minutos', dificultad: 'facil', primer_paso: 'Ponte los zapatos.' },
      { titulo: 'Estirar 5 minutos', dificultad: 'facil', primer_paso: 'Párate y estira los brazos hacia arriba.' },
    ],
  },
];

const sinTildes = (texto) => texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[:.]/g, '').trim();

const TODAS = PLANTILLAS.flatMap(({ atributo, lista }) => lista.map((p) => ({ ...p, atributo, clave: sinTildes(p.titulo) })))
  .toSorted((a, b) => b.clave.length - a.clave.length); // La más larga primero: es la más específica.

export const grupoDe = (atributo) => PLANTILLAS.filter((g) => g.atributo === atributo);

// Si el título empieza como una plantilla, toma su atributo, su dificultad y su primer paso.
export function conPlantilla(mision) {
  const titulo = sinTildes(mision.titulo);
  const plantilla = TODAS.find((p) => titulo.startsWith(p.clave));
  if (!plantilla) return mision;
  return {
    ...mision,
    atributo: plantilla.atributo,
    dificultad: plantilla.dificultad,
    primer_paso: mision.primer_paso || plantilla.primer_paso,
  };
}
