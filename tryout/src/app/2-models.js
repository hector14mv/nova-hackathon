// Model answers appear in the company UI only. Both demo views use the same client-side data.
// Scoring compares each submission with the model answer and checks which key points it covers.
// `keys` are short and specific (figures, names, decisions), so a reader or the offline estimate can tell if a submission hits them.
const MODELS={
bcn:{ok:1,answer:b(`Recomendación: el lunes amplío la voz solo a las citas de seguimiento. Las primeras visitas siguen con SMS.

Por qué: separando por tipo de visita, en seguimientos las ausencias bajan de 32 a 18 por cada 200 citas (del 16 % al 9 %). En primeras visitas suben de 24 a 26. La media global (del 14 % al 11 %) esconde ese empeoramiento.

Coste en recepción: con voz hay 42 derivaciones más (de 20 a 62). A 6 minutos cada una son 4,2 horas más de recepción en dos semanas, casi todas de primeras visitas.

Prueba: dos semanas, la mitad de los seguimientos asignados al azar a la voz. Métrica: ausencias por cita programada. Regla de parada: si las derivaciones superan la capacidad diaria de recepción, vuelvo al SMS ese día.

Límite: no se registró cómo se asignaron los grupos, así que el piloto no demuestra la causa. Dejo fuera la tasa de llamadas contestadas: puede subir sin que venga nadie más.`,`Recommendation: on Monday I expand voice to follow-up appointments only. First visits stay on SMS.

Why: split by visit type, follow-up missed visits fall from 32 to 18 per 200 appointments (16% to 9%). First visits rise from 24 to 26. The overall average (14% to 11%) hides that first visits got worse.

Front desk cost: voice adds 42 handoffs (from 20 to 62). At 6 minutes each that is 4.2 more front desk hours over two weeks, almost all from first visits.

Test: two weeks, a random half of follow-ups assigned to voice. Metric: missed visits per scheduled appointment. Stop rule: if handoffs exceed daily front desk capacity, switch back to SMS that day.

Limit: group assignment was not recorded, so the pilot does not prove cause. I leave out answer rate: it can rise without one more person showing up.`),
keys:[b('Separa por tipo de visita: en seguimientos las ausencias bajan de 32 a 18 (del 16 % al 9 %); en primeras visitas suben de 24 a 26 (del 12 % al 13 %)','Splits by visit type: follow-up missed visits fall from 32 to 18 (16% to 9%); first visits rise from 24 to 26 (12% to 13%)'),
 b('Calcula la carga de recepción: 42 derivaciones más (de 20 a 62) a 6 minutos, unas 4 horas (252 minutos)','Sizes the front desk load: 42 more handoffs (20 to 62) at 6 minutes, about 4 hours (252 minutes)'),
 b('Decide ampliar la voz solo en seguimientos y dejar las primeras visitas en el flujo actual','Decides to expand voice for follow-ups only and keep first visits on the current flow'),
 b('Propone una prueba acotada: mitad al azar, dos semanas y regla de parada por derivaciones','Proposes a bounded test: random half, two weeks and a stop rule on handoffs'),
 b('Dice el límite: no se registró cómo se asignaron los grupos','States the limit: group assignment was not recorded')]},
fellow:{ok:1,answer:b(`Hipótesis: pedir la fecha dos veces hace que la gente cuelgue. De los 12 casos con doble petición cuelgan 8 (67 %). De los otros 18 cuelgan 2 (11 %).

Pero eso es una correlación, no una causa. Puede que las llamadas difíciles (fechas relativas como «el martes que viene», ruido o cambios de especialista) provoquen a la vez la repetición y el cuelgue.

Antes de tocar el guion: escucharía las 12 grabaciones con doble petición y anotaría qué dijo la persona justo antes de la repetición. Si el reconocimiento falla siempre con fechas relativas, la causa es la lectura de la fecha, no el guion.

Prueba: corregir la lectura de fechas y, en vez de repetir la pregunta, confirmar lo entendido («¿el martes 14?»). Compararía la tasa de cuelgues en las siguientes 60 llamadas. Con 30 llamadas la muestra es pequeña: lo trato como una pista.`,`Hypothesis: asking for the date twice makes people hang up. Of the 12 calls with a repeat, 8 hang up (67%). Of the other 18, 2 hang up (11%).

But that is correlation, not cause. Hard calls (relative dates like "next Tuesday", noise, or a change of specialist) might cause both the repeat and the hang-up.

Before touching the script: I would listen to the 12 recordings with a repeat and note what the caller said right before it. If recognition always fails on relative dates, the cause is date parsing, not the script.

Test: fix date parsing and, instead of repeating the question, confirm what was heard ("Tuesday the 14th?"). Compare the hang-up rate over the next 60 calls. With 30 calls the sample is small: I treat this as a lead.`),
keys:[b('Compara tasas: 8 de 12 cuelgan con doble petición frente a 2 de 18 sin ella','Compares rates: 8 of 12 hang up after a repeat versus 2 of 18 without one'),
 b('Separa correlación de causa: las llamadas difíciles pueden causar la repetición y el cuelgue','Separates correlation from cause: hard calls may cause both the repeat and the hang-up'),
 b('Escucha primero las 12 grabaciones y anota qué pasó antes de la repetición','Listens to the 12 recordings first and notes what happened before the repeat'),
 b('Propone una prueba concreta: confirmar la fecha entendida y comparar cuelgues en más llamadas','Proposes a concrete test: confirm the heard date and compare hang-ups over more calls'),
 b('Avisa de que 30 llamadas es una muestra pequeña','Warns that 30 calls is a small sample')]},
karumi:{ok:1,answer:b(`Causa: síntesis tardía. Las tres frases del turno 4 se piden a los 0 ms. interrupt() vacía la cola a los 612 ms y sube turnId, pero no para la síntesis pendiente. La frase idx 2 termina a los 905 ms, su callback la mete en la cola vacía y suena a los 910 ms, antes de la respuesta del turno 6.

Arreglo: en interrupt() guardo «cancelado hasta el turno N» y descarto los resultados tardíos de esos turnos. Son tres líneas. Mantengo el orden por idx. Una respuesta empezada después de la interrupción sigue sonando entera y en orden; lo cubre un test nuevo.

En producción: mediría los milisegundos de audio de turnos cancelados que suenan después del evento de interrupción, con alerta si es mayor que cero. Añadiría una evaluación que repite la conversación con retrasos de síntesis de hasta 900 ms.

Riesgo: un «ajá» o un ruido tomado por interrupción cortaría una respuesta útil. Lo vería midiendo interrupciones falsas en las transcripciones.`,`Cause: late synthesis. All three sentences of turn 4 are requested at 0 ms. interrupt() clears the queue at 612 ms and bumps turnId, but does not stop pending synthesis. Sentence idx 2 finishes at 905 ms, its callback pushes it into the empty queue, and it plays at 910 ms, before the answer for turn 6.

Fix: interrupt() records "cancelled up to turn N" and late results for those turns are dropped. Three lines. Sorting by idx stays. A reply started after the interrupt still plays fully and in order; a new test covers it.

In production: track milliseconds of audio from cancelled turns played after the interrupt event, and alert on any value above zero. Add a replay eval with synthesis delays up to 900 ms.

Risk: a backchannel ("mm-hm") or noise treated as an interrupt would cut a useful answer. I would catch it by measuring false interrupts in transcripts.`),
keys:[b('Explica la causa con tiempos del registro: interrupt a los 612 ms, síntesis tardía a los 905 ms','Explains the cause with log times: interrupt at 612 ms, late synthesis at 905 ms'),
 b('Arreglo pequeño: marca los turnos cancelados en interrupt() y descarta los resultados tardíos','Small fix: marks cancelled turns in interrupt() and drops late results'),
 b('Comprueba que la respuesta nueva suena entera y en orden, con un test','Checks the new reply still plays fully and in order, with a test'),
 b('Métrica de producción: audio de turnos cancelados tras la interrupción, alerta por encima de cero','Production metric: audio from cancelled turns after the interrupt, alert above zero'),
 b('Nombra un riesgo real: un «ajá» o ruido tomado por interrupción','Names a real risk: a backchannel or noise treated as an interrupt')]},
shakers:{ok:1,answer:b(`Previsión: Norvia no va en commit. La pongo en best case, y pasa a fuera si no hay reunión con el CTO antes del día 20.

La cifra: en mis tratos cerrados, cuando nunca vimos al comprador técnico ganamos el 4 %; cuando lo vimos, el 43 %. Iker, el CTO, no ha venido a ninguna llamada y dice que está ampliando el equipo interno. La cifra se mantiene tras limpiar los datos: quité 7 filas repetidas, unifiqué 12 contactos en mayúsculas y dejé fuera 5 plazos extremos y 10 importes vacíos.

Descuento: no al 15 %. Supera el límite del 10 % que puedo dar sin mi responsable y no compra nada mientras no sepamos quién decide. Ofrecería un 5 % solo a cambio de una sesión técnica con Iker y de que Pablo confirme por escrito que firma.

Próximos pasos: lunes, pedir a Pablo que confirme quién firma por encima de 100.000 €. Martes, pedir a Marta que meta a Iker en una sesión técnica esta semana. Viernes, rehacer la propuesta con lo que salga de esa sesión.`,`Forecast: Norvia is not commit. I put it in best case, and it moves to out if there is no CTO meeting by the 20th.

The number: in my closed deals, when we never met the tech buyer we won 4%; when we met them, 43%. Iker, the CTO, has missed every call and says he is growing the in-house team. The gap holds after cleaning: I removed 7 repeated rows, merged 12 contacts in capitals, and left out 5 extreme days_to_close values and 10 empty deal values.

Discount: no to 15%. It is above the 10% I can give without my manager and buys nothing while we do not know who decides. I would offer 5% only in exchange for a scoping session with Iker and written confirmation that Pablo signs.

Next moves: Monday, ask Pablo to confirm who signs above €100,000. Tuesday, ask Marta to get Iker into a scoping call this week. Friday, re-scope the proposal from that call.`),
keys:[b('No pone Norvia en commit: best case como mucho, o fuera','Keeps Norvia out of commit: best case at most, or out'),
 b('Usa la cifra de los tratos: 4 % sin ver al comprador técnico frente a 43 % con él','Uses the deal figure: 4% won without meeting the tech buyer versus 43% with'),
 b('Dice no al descuento del 15 %, que supera el límite del 10 %','Says no to the 15% discount, above the 10% limit'),
 b('Pasos con fecha y nombre: Pablo confirma quién firma, Marta consigue la reunión con Iker','Dated moves with names: Pablo confirms who signs, Marta gets the meeting with Iker'),
 b('Limpia los datos: filas repetidas, contactos en mayúsculas, valores extremos y vacíos','Cleans the data: repeated rows, contacts in capitals, outliers and empty values')]},
prosper:{ok:1,answer:b(`Diagnóstico: el problema no son los cambios de cita. Es la gente cuyo seguro ha cambiado. Esas llamadas se resuelven el 26 % de las veces frente al 72 %, duran 407 segundos frente a 227 y tienen una satisfacción de 1,7 frente a 3,0. Las llamadas de cuidadores también se resuelven menos: 44 % frente a 67 %.

Antes de contar limpié el registro: 36 filas repetidas, 24 duraciones diez veces más altas, 72 nombres de sede en mayúsculas y 144 valoraciones vacías que no cuento como ceros.

Decisión: no pausar el agente, porque perderíamos las llamadas que funcionan. Tampoco reconstruir ahora el flujo de cambios: ataca la causa equivocada. Primero, derivar rápido a una persona las llamadas por cambio de seguro; después, el flujo de cuidadores.

Métrica a 30 días: llamadas por cambio de seguro resueltas o derivadas en menos de 60 segundos, del 26 % al 60 %.

Lo que el registro no dice: si la gente vuelve a llamar, cuánto tiempo gasta recepción, ni si «resuelta» significa que el paciente consiguió lo que quería.`,`Diagnosis: the problem is not reschedules. It is callers whose insurance changed. Those calls resolve 26% of the time versus 72%, take 407 seconds versus 227, and score CSAT 1.7 versus 3.0. Caregiver calls also resolve less: 44% versus 67%.

Before counting I cleaned the log: 36 repeated rows, 24 durations ten times too high, 72 site names in capitals, and 144 empty CSAT values that I do not count as zeros.

Decision: do not pause the agent, because we would lose the calls that work. Do not rebuild the reschedule flow now either: it targets the wrong cause. First, a fast handoff to staff for insurance-change calls; then the caregiver flow.

30-day metric: insurance-change calls resolved or handed off in under 60 seconds, from 26% to 60%.

What the log cannot show: whether people call back, how much staff time is spent, or whether "resolved" means the patient got what they wanted.`),
keys:[b('Encuentra la causa: cambios de seguro, 26 % resueltas frente a 72 %','Finds the driver: insurance changes, 26% resolved versus 72%'),
 b('Limpia el registro: filas repetidas, duraciones erróneas, sedes en mayúsculas y valoraciones vacías','Cleans the log: repeated rows, wrong durations, site names in capitals and empty CSAT'),
 b('No pausa el agente ni reconstruye el flujo de cambios de cita','Neither pauses the agent nor rebuilds the reschedule flow'),
 b('Prioriza derivar rápido las llamadas por cambio de seguro y después cuidadores','Prioritises a fast handoff for insurance-change calls, then caregivers'),
 b('Una métrica a 30 días con punto de partida y objetivo','One 30-day metric with a baseline and a target')]},
launch:{ok:1,answer:b(`Público: las tres startups con una vacante abierta. Tienen prisa por contratar y deciden rápido. Agencias y equipos internos esperan a la semana siguiente.

Canal: correo personal de la persona fundadora, seguido de un mensaje por LinkedIn al día siguiente. Mi compañero dedica sus dos horas diarias a preparar con cada startup un borrador de reto a partir de su oferta.

Mensaje: «Hola Ana, vi que buscáis backend. Te preparo gratis un reto de 2 horas a partir de vuestra oferta y lo publicas hoy. ¿Te va bien 15 minutos mañana?»

Presupuesto: 500 €. 300 € en una prueba de pago de un mes para quien publique y 200 € en anuncios en LinkedIn dirigidos a responsables de selección de startups. Coste por activación: unos 170 € si publican tres.

Cifra de éxito: 3 retos publicados en 7 días. Si el día 3 no ha publicado nadie, cambio: dejo los anuncios y ofrezco a las agencias hacer el reto con ellas en una llamada.`,`Target: the three startups with a live opening. They need to hire now and decide fast. Agencies and internal teams wait until next week.

Channel: a personal email from the founder, followed by a LinkedIn message the next day. My teammate spends their two hours a day drafting a challenge from each startup's posting.

Message: "Hi Ana, I saw you are hiring a backend engineer. I'll draft a free 2-hour challenge from your posting and you can publish it today. Do you have 15 minutes tomorrow?"

Budget: €500. €300 for a one-month paid trial for whoever publishes and €200 of LinkedIn ads aimed at startup hiring managers. Cost per activation: about €170 if three publish.

Success number: 3 published challenges in 7 days. If nobody has published by day 3, I change course: drop the ads and offer the agencies to build the challenge with them on a call.`),
keys:[b('Elige un segmento: las tres startups con vacante abierta','Picks one segment: the three startups with a live opening'),
 b('Escribe el primer mensaje, listo para enviar','Writes the first message, ready to send'),
 b('Reparte los 500 € y calcula el coste por activación','Splits the €500 and works out the cost per activation'),
 b('Mide retos publicados: 3 en 7 días','Tracks published challenges: 3 in 7 days'),
 b('Dice cuándo cambia de rumbo: nadie ha publicado el día 3','Says when to change course: nobody has published by day 3')]},
c1:{ok:1,answer:b(`Problema: la gente que hace un primer viaje no tiene un motivo para repetir. Me centro en quien hizo su primer viaje en los últimos 7 días.

Qué construyo: un mensaje 24 horas antes de la misma hora de la semana siguiente: «¿Como el martes pasado? 08:20, 2,4 km. Resérvala.» Un toque y la bici queda reservada.

Prueba más barata: la mitad de los nuevos usuarios recibe el mensaje y la otra mitad no, durante dos semanas. Mido el porcentaje que hace un segundo viaje en 14 días. Objetivo: 5 puntos más que el grupo sin mensaje. Si no llega a 2 puntos, paro.

Lo que dejo fuera: descuentos, porque atraen a gente que no vuelve, y perfiles o pagos nuevos, hasta saber si alguien responde al mensaje.`,`Problem: people who take a first ride have no reason to repeat it. I focus on people whose first ride was in the last 7 days.

What I build: a message 24 hours before the same time the next week: "Same as last Tuesday? 08:20, 2.4 km. Book it." One tap reserves the bike.

Cheapest test: half of new riders get the message and half do not, for two weeks. I measure the share taking a second ride within 14 days. Target: 5 points above the group without the message. If it is under 2 points, I stop.

What I leave out: discounts, because they bring people who do not return, and new profiles or payments, until I know whether anyone responds to the message.`),
keys:[b('Elige un problema concreto: quien hizo su primer viaje esta semana','Picks one specific problem: people whose first ride was this week'),
 b('Construye algo que se puede abrir: el mensaje o la pantalla','Builds something you can open: the message or the screen'),
 b('Prueba barata con grupo de control y duración','Cheap test with a control group and a length'),
 b('Una cifra de éxito: segundo viaje en 14 días','One success number: second ride within 14 days'),
 b('Dice qué deja fuera y por qué','Says what they left out and why')]},
'ride-data':{ok:1,answer:b(`Plan: la furgoneta saca 8 bicis de Sur y deja 5 en Norte y 3 en Centro.

| Estación | Bicis | Reservas | Antes | Después |
| --- | --- | --- | --- | --- |
| Norte | 5 | 12 | faltan 7 | faltan 2 |
| Sur | 20 | 8 | sobran 12 | sobran 4 |
| Centro | 6 | 10 | faltan 4 | falta 1 |

La demanda sin cubrir baja de 11 a 3. Con una furgoneta de 8 no se puede bajar de 3. Norte va primero porque tiene más reservas sin bici.

Supuestos: un solo viaje antes de las 8, nadie devuelve bicis antes de esa hora y las reservas son las de la tabla. Sur se queda con 4 de margen.`,`Plan: the van takes 8 bikes from South and drops 5 at North and 3 at Central.

| Station | Bikes | Bookings | Before | After |
| --- | --- | --- | --- | --- |
| North | 5 | 12 | 7 short | 2 short |
| South | 20 | 8 | 12 spare | 4 spare |
| Central | 6 | 10 | 4 short | 1 short |

Unmet demand falls from 11 to 3. With one 8-bike van it cannot go below 3. North goes first because it has the most bookings without a bike.

Assumptions: one trip before 8 am, nobody returns bikes before then, and bookings are as listed. South keeps a buffer of 4.`),
keys:[b('Mueve 8 bicis desde Sur, sin pasar la capacidad de la furgoneta','Moves 8 bikes from South, within the van capacity'),
 b('Reparte entre Norte y Centro: 5 y 3','Splits between North and Central: 5 and 3'),
 b('Mide la demanda sin cubrir: de 11 a 3','Measures unmet demand: from 11 to 3'),
 b('Escribe los supuestos: un viaje y nadie devuelve bicis','States assumptions: one trip and no returns')]},
c3:{ok:1,answer:b(`Quién se atasca: personas de más de 70 años que quieren cambiar una cita y acaban llamando.

El flujo, en tres pantallas con letra grande:
1. Inicio: «Tu próxima cita: jueves 12, 10:30, doctora Ruiz». Dos botones grandes: «Cambiar la cita» y «Llamar a una persona». No hay calendario.
2. Elegir: tres horas propuestas en una lista, con día de la semana escrito. «Cancelar» está aparte, en otra pantalla.
3. Confirmar: «Tu cita es ahora el lunes 16 a las 11:00». Sin clave a otro teléfono: el código llega al móvil que se está usando.

Probado con dos personas de 74 y 81 años. Las dos encontraron la cita. Una buscaba «Mover»: cambié el botón a «Cambiar la cita».

Accesible: texto grande por defecto, botones de 48 px y el teléfono siempre visible. Nada depende solo del color.

Dejé fuera el calendario mensual: confundía más de lo que ayudaba.`,`Who gets stuck: people over 70 who want to change an appointment and end up calling.

The flow, three screens with large text:
1. Home: "Your next appointment: Thursday 12th, 10:30, Dr Ruiz". Two large buttons: "Change appointment" and "Call a person". No calendar.
2. Choose: three suggested times in a list, with the weekday written out. "Cancel" is separate, on another screen.
3. Confirm: "Your appointment is now Monday 16th at 11:00". No code to another phone: the code goes to the phone in use.

Tested with two people aged 74 and 81. Both found their appointment. One looked for "Move": I renamed the button to "Change appointment".

Accessibility: large text by default, 48 px buttons, and the phone number always visible. Nothing relies on colour alone.

I left out the monthly calendar: it confused more than it helped.`),
keys:[b('Muestra la cita actual en la primera pantalla, sin calendario','Shows the current appointment on the first screen, with no calendar'),
 b('Separa «cambiar» de «cancelar»','Keeps "change" apart from "cancel"'),
 b('Resuelve la clave que llega a otro teléfono','Fixes the code that goes to another phone'),
 b('Lo probó con alguien mayor de 70 y dice qué cambió','Tested it with someone over 70 and says what changed'),
 b('Texto grande y una persona siempre a la vista','Large text and a person always in reach')]},
design:{ok:1,answer:b(`El problema real es el reloj: la persona cree que sigue pagando y no sabe qué hacer.

Pantalla 1, «Estación llena». Arriba, en grande: «Esta estación está llena. Tu tiempo está parado 10 minutos, gratis». Debajo, una sola opción: «Siguiente con sitio: Intercambiador de la Avenida de la Constitución (salida norte), 350 m, 4 min». El nombre largo ocupa dos líneas y sigue legible con texto al 130 %. Botón grande abajo, al alcance del pulgar: «Llévame allí».

Pantalla 2, «Ya está». Un icono de check y la palabra «Devuelta», no solo un color verde. Hora y coste final.

Quité el mapa como paso obligatorio, el código E-204 y el enlace «Opciones de tiempo adicional»: los 10 minutos se activan solos. Lo que más me costó quitar fue el mapa, pero nadie lo mira con una bolsa en la mano.`,`The real problem is the clock: the rider thinks they are still paying and does not know what to do.

Screen 1, "Station full". At the top, large: "This station is full. Your time is paused for 10 minutes, free". Below, one option: "Next with space: Constitution Avenue Transport Interchange (north exit), 350 m, 4 min". The long name wraps to two lines and stays readable at 130% text. A large button at the bottom, within thumb reach: "Take me there".

Screen 2, "Done". A check icon and the word "Returned", not just a green colour. Time and final cost.

I removed the map as a required step, the E-204 code and the "Additional time options" link: the 10 minutes switch on by themselves. The map was hardest to let go, but nobody looks at it with a bag in one hand.`),
keys:[b('Quita el miedo al reloj: 10 minutos gratis sin buscarlos','Removes the fear of the clock: 10 free minutes without searching'),
 b('Una sola estación con sitio, a 350 m y 4 minutos','One station with space, 350 m and 4 minutes away'),
 b('Botón principal grande abajo, usable con una mano','Large main button at the bottom, usable with one hand'),
 b('El nombre largo funciona con texto al 130 %','The long name works with text at 130%'),
 b('Dice qué quitó: el mapa obligatorio y el código de error','Says what they removed: the required map and the error code')]}
};
for(const[id,m]of Object.entries(MODELS)){if(SEED.roles[id])SEED.roles[id].model=m;const j=JD.find(x=>x.k===id);if(j)j.c.model=m}
// What the company sees and edits: the model answer, its key points, and whether it is approved.
const modelOf=c=>c?.model&&(L(c.model.answer).trim()||c.model.keys?.length)?c.model:null;
const keysOf=c=>(modelOf(c)?.keys||[]).filter(k=>L(k).trim()).slice(0,6);
// Offline draft when Claude is not available: the marking guide if there is one, else the review points.
function draftModel(c){
  const g=c.guide;
  return{ok:0,draft:'local',answer:g?.answer||'',keys:(g?.rubric?.length?g.rubric.map(r=>r.strong||r.what):c.look||[]).slice(0,5)};
}
