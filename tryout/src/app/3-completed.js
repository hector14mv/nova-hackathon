import { b } from '../engine.js';

// Separate case studies, never applications to a live opening. Each clip follows the three lines below.
export const completedCases=[
  {
    key:'activation',role:'startup-labhouse-product-data',days:1,status:'reviewing',points:84,
    title:b('Más activaciones, ¿más clientes?','More activations, more customers?'),
    steps:[
      ['24% → 29%',b('En la primera semana, la nueva bienvenida consiguió cincuenta activaciones más por cada mil instalaciones.','In week one, the new onboarding flow gained fifty extra activations per thousand installs.')],
      ['38 → 36',b('Sin embargo, las suscripciones bajaron de treinta y ocho a treinta y seis. Activar la cuenta no garantiza que alguien pague.','But paid subscriptions fell from thirty-eight to thirty-six. Activating an account does not guarantee a purchase.')],
      ['65%',b('Una campaña nueva aportó el sesenta y cinco por ciento de la variante. Mantendría el control y repetiría la prueba por canal.','A new campaign drove sixty-five percent of the variant. I would keep the control and repeat the test by acquisition channel.')]
    ],
    titleFile:'activation.csv',
    content:b('grupo,instalaciones,activaciones,suscripciones\ncontrol,1000,240,38\nvariante,1000,290,36','group,installs,activations,subscriptions\ncontrol,1000,240,38\nvariant,1000,290,36'),
    lesson:b('Antes de recomendar un cambio, comparo la composición de los dos grupos.','Before recommending a change, I compare the make-up of the two groups.'),
    tip:b('Define cuántas suscripciones necesitarías por canal para tomar la decisión.','Set a subscription threshold for each acquisition channel before making a decision.')
  },
  {
    key:'compare',role:'startup-codeway-product-designer',days:3,status:'interview',points:90,
    title:b('Volver a la foto original con una mano','Back to the original with one hand'),
    steps:[
      ['18%',b('El dieciocho por ciento de los usuarios cancelaba después de ver la mejora automática. Quería averiguar qué les hacía dudar.','Eighteen percent of users cancelled after seeing the automatic edit. I wanted to find out what made them hesitate.')],
      [b('Antes / Después','Before / After'),b('Puse un botón de comparación al alcance del pulgar y un resumen de los cambios en luz, fondo y nitidez.','I put a comparison button within thumb reach, with a summary of the changes to lighting, background and sharpness.')],
      [b('Guardar copia','Save a copy'),b('Guardar crea una copia. En la prueba pediría a cinco personas que recuperasen el original usando texto grande y una sola mano.','Saving creates a copy. I would ask five people to restore the original using large text and just one hand.')]
    ],
    titleFile:'test-plan.md',
    content:b('Tarea 1. Compara dos versiones con la mano izquierda.\nTarea 2. Aumenta el tamaño del texto y recupera el original.\nTarea 3. Guarda una copia. Comprueba qué ha pasado con el original.\n\nRegistrar tiempo, errores y necesidad de ayuda en las cinco sesiones.','Task 1. Compare both versions with your left hand.\nTask 2. Increase the text size and recover the original.\nTask 3. Save a copy and check what happened to the original.\n\nRecord time, errors and requests for help in all five sessions.'),
    lesson:b('Poder deshacer el cambio era tan importante como ver la mejora.','Being able to undo the change mattered as much as seeing the edit.'),
    tip:b('La comparación se entiende. Añade un estado para cuando el guardado falle.','The comparison is clear. Add a recovery state for a failed save.')
  },
  {
    key:'versions',role:'startup-trebellar-senior-engineer',days:6,status:'reviewed',points:78,
    title:b('Una importación que conserva el histórico','An import that preserves history'),
    steps:[
      ['CSV × 2',b('Cada lunes llega un fichero de ocupación. El mismo archivo puede llegar dos veces, incluso con un nombre distinto.','An occupancy file arrives every Monday. The same file can arrive twice, even under a different name.')],
      [b('Una huella','One fingerprint'),b('Calculo una huella del contenido. Si ya existe, devuelvo el resultado anterior sin insertar filas.','I fingerprint the contents. If that fingerprint exists, I return the previous result without inserting rows.')],
      ['v1 → v2',b('Una corrección crea una versión nueva por edificio, planta y fecha. Así puedo reconstruir el informe que enviamos la semana anterior.','A correction creates a new version by building, floor and date. That lets me reconstruct the report we sent the previous week.')]
    ],
    titleFile:'test-cases.csv',
    content:b('paso,archivo,plazas,versiones_esperadas\n1,semana.csv,40,1\n2,reenviado.csv,40,1\n3,correccion.csv,42,2','step,file,seats,expected_versions\n1,week.csv,40,1\n2,resend.csv,40,1\n3,correction.csv,42,2'),
    lesson:b('Separar los reintentos de las correcciones simplifica la recuperación de datos.','Distinguishing retries from corrections makes data recovery simpler.'),
    tip:b('La prueba cubre reenvíos consecutivos. Falta demostrar qué pasa con dos importaciones simultáneas.','The test covers consecutive retries. Show what happens when two imports run concurrently.')
  },
  {
    key:'budget',role:'startup-pillar-performance-marketing',days:9,status:'closed',points:68,
    title:b('El anuncio con menos contactos vendió más','Fewer leads, more sales'),
    steps:[
      ['€900 × 3',b('Los tres anuncios tuvieron el mismo presupuesto. Decidí comparar ventas y demostraciones en lugar de quedarme en los contactos.','All three ads had the same budget. I compared sales and demos instead of stopping at leads.')],
      ['€180',b('El segundo anuncio consiguió cinco ventas por novecientos euros. Cada venta costó ciento ochenta euros, frente a cuatrocientos cincuenta en el primero.','The second ad earned five sales for nine hundred euros. Each sale cost one hundred and eighty euros, compared with four hundred and fifty for the first ad.')],
      ['€450 + €450',b('Pausaría el tercero. Probaría el mensaje ganador en un vídeo y una comparativa de costes, con la mitad del presupuesto para cada pieza.','I would pause the third ad. I would test the winning message in a video and a cost comparison, splitting the budget evenly.')]
    ],
    titleFile:'campaigns.csv',
    content:b('anuncio,gasto,contactos,demos,ventas\nA,900,180,9,2\nB,900,90,18,5\nC,900,220,4,0','ad,spend,leads,demos,sales\nA,900,180,9,2\nB,900,90,18,5\nC,900,220,4,0'),
    lesson:b('El coste por contacto ocultaba las diferencias en intención de compra.','Cost per lead masked differences in buying intent.'),
    tip:b('Faltó concretar el criterio para detener el experimento si no se cerraban ventas.','Set a stopping rule for the experiment if neither ad converts.')
  },
  {
    key:'discovery',role:'startup-lexroom-sales-graduate',days:12,status:'reviewed',points:82,
    title:b('De una consulta genérica a una prueba real','From an open question to a real trial'),
    steps:[
      [b('30 personas','30 people'),b('Una abogada de un despacho de treinta personas pidió comparar herramientas. Antes de enseñar el producto, necesitaba entender su trabajo.','A lawyer at a thirty-person firm wanted to compare tools. Before showing the product, I needed to understand the work.')],
      [b('Un caso','One case'),b('Le pedí una búsqueda reciente sin datos del cliente y le propuse reconstruir los pasos, desde la consulta hasta la revisión de las fuentes.','I asked for a recent search without client data and suggested tracing the steps from the initial question to source review.')],
      [b('15 minutos','15 minutes'),b('Cerraría una sesión breve con la abogada y quien revisa sus escritos. Mediríamos el tiempo y los errores de verificación.','I would book a short session with the lawyer and her reviewer. We would measure time spent and verification errors.')]
    ],
    titleFile:'call-plan.md',
    content:b('0–3 min · Acordar qué consulta revisar.\n3–8 min · Reconstruir fuentes y tiempo invertido.\n8–12 min · Preguntar quién revisa y decide la compra.\n12–15 min · Acordar una prueba y medir errores de verificación.','0–3 min · Pick one query.\n3–8 min · Map sources and time spent.\n8–12 min · Ask who reviews the work and who decides to buy.\n12–15 min · Agree on a trial and count verification errors.'),
    lesson:b('Una demostración útil empieza con una pregunta que el cliente ya se hizo.','A useful demo starts with a question the client has already asked.'),
    tip:b('Buena selección de participantes. Aclara quién aprueba el presupuesto.','Good choice of participants. Clarify who signs off on the budget.')
  }
];
