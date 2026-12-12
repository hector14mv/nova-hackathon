// Ready-made examples, so the product works even when Claude cannot answer.
// The first three start from public postings of real companies, read on 2026-12-12. The postings are summarised in our
// own words, every case happens at an invented customer, and `src` marks them as unofficial everywhere.
import { b } from './engine.js';
const crit = (what, weak, strong) => ({ what, weak, strong });
const G = {
  design: { rubric: [
    crit(b('Se usa con una mano y con prisa', 'Works with one hand and in a hurry'), b('Deja el mapa como paso obligatorio o pone botones pequeños arriba.', 'Keeps the map as a required step or puts small buttons at the top.'), b('La acción principal está abajo, es grande y se entiende sin leer el resto.', 'The main action is at the bottom, large and clear without reading the rest.')),
    crit(b('Los textos dicen qué hacer ahora', 'The wording says what to do now'), b('Repite el error con palabras más amables.', 'Repeats the error in kinder words.'), b('Dice que la estación está llena, dónde hay sitio y cuánto tarda en llegar.', 'Says the station is full, where there is space and how long it takes.')),
    crit(b('Resuelve el caso incómodo', 'Solves the awkward case'), b('Solo enseña nombres de estación cortos.', 'Only shows short station names.'), b('Enseña el nombre largo con la letra al 130 % y sigue funcionando.', 'Shows the long name with text at 130% and it still works.'))],
    answer: b('El problema real es el reloj: la persona cree que sigue pagando y no sabe qué hacer. Una buena entrega empieza por quitar ese miedo, ofrece los 10 minutos gratis sin que haya que buscarlos y propone una sola estación, la más cercana con sitio. El mapa pasa a segundo plano. Los textos explican la situación sin códigos. Se ha pensado en el sol, en el tamaño de la letra y en quien no distingue colores. Lo que se quita importa tanto como lo que se añade: menos opciones, menos pasos.', 'The real problem is the clock: the rider thinks they are still paying and does not know what to do. A good submission starts by removing that fear, offers the 10 free minutes without making anyone look for them and suggests a single station, the nearest with space. The map moves to the background. The wording explains the situation without codes. It has considered sunlight, text size and people who cannot tell colours apart. What is removed matters as much as what is added: fewer options, fewer steps.'),
    followups: [b('¿Qué pasa si la segunda estación también se llena por el camino?', 'What happens if the second station also fills up on the way?'), b('¿Cómo lo probarías en la calle mañana?', 'How would you test it in the street tomorrow?')] },
};
const KARUMI = {
 "type": "eng",
 "co": "Karumi",
 "role": {
  "es": "Ingeniería de agentes de IA",
  "en": "AI/ML Harness Engineer"
 },
 "title": {
  "es": "El agente que no se callaba",
  "en": "The agent that wouldn't stop talking"
 },
 "task": {
  "es": "Lumora Payroll, un cliente inventado, cuenta que su agente de voz para demos siguió hablando después de que un posible cliente lo interrumpiera. El reproductor de voz está en tts-player.js. Falla una prueba. Averigua por qué, arréglalo con el cambio más pequeño y fiable que puedas y explica cómo detectarías este tipo de fallo en producción antes de que te lo cuente un cliente. Si lo prefieres, puedes reescribir el código y las pruebas en Python (asyncio).",
  "en": "An invented customer, Lumora Payroll, says its voice demo agent kept talking after a prospect interrupted it. The speech player is in tts-player.js. One test fails. Find why, fix it with the smallest sound change, and explain how you would catch this kind of failure in production before a customer reports it. You may rewrite the code and tests in Python (asyncio) if you prefer."
 },
 "deliver": {
  "es": "Un tts-player.js corregido (o una versión en Python) con todas las pruebas en verde, más una nota breve sobre la causa, por qué tu arreglo es seguro y una comprobación o evaluación que añadirías en producción.",
  "en": "A fixed tts-player.js (or a Python version) with all tests passing, plus a short note on the cause, why your fix is safe, and one production check or eval you would add."
 },
 "look": [
  {
   "es": "Usa las marcas de tiempo del registro para explicar por qué sonó el audio antiguo, no solo cómo hacer que pase la prueba",
   "en": "Uses the timestamps in the log to explain why the stale audio played, not only how to make the test pass"
  },
  {
   "es": "Mantiene el arreglo pequeño y comprueba que una respuesta nueva tras una interrupción sigue sonando completa y en orden",
   "en": "Keeps the fix small and checks that a new reply after an interruption still plays in full and in order"
  },
  {
   "es": "Propone una señal o evaluación concreta en producción para las interrupciones, como medir el audio de turnos cancelados que aun así sonó, con un umbral claro",
   "en": "Proposes a concrete production signal or eval for interruptions, such as a measure of audio from cancelled turns that still played, with a clear threshold"
  }
 ],
 "qs": [
  {
   "es": "Tu arreglo descarta audio a propósito. ¿Qué caso podría romper para un posible cliente real y cómo te enterarías?",
   "en": "Your fix drops some audio on purpose. Which case could it break for a real prospect, and how would you find out?"
  }
 ],
 "tags": [
  "ai",
  "voice",
  "python",
  "testing"
 ],
 "mats": [
  {
   "name": "lumora-incident.md",
   "kind": "doc",
   "text": {
    "es": "# Informe de Lumora Payroll (cliente inventado)\n\nDe: Dana Reyes, Operaciones de Ventas en Lumora Payroll\n\n> Durante una demo en directo, el posible cliente interrumpió con \"wait, how does approval work?\". El agente se quedó callado un momento y luego dijo \"...and the dashboard exports to CSV\" antes de responder. El cliente pensó que lo estaba ignorando. Nos ha pasado dos veces esta semana.\n\n## Registro de la sesión (llamada 7f3a, tiempos en ms desde el inicio del turno)\n\n```\n0     turn=4 say sentences=3\n0     tts.request turn=4 idx=0 \"Here is the payroll overview.\"\n0     tts.request turn=4 idx=1 \"You can filter by team.\"\n0     tts.request turn=4 idx=2 \"...and the dashboard exports to CSV.\"\n180   tts.ready turn=4 idx=0\n240   tts.ready turn=4 idx=1\n260   play turn=4 idx=0\n610   stt.final \"wait, how does approval work?\"\n612   interrupt\n640   turn=6 say sentences=2\n640   tts.request turn=6 idx=0 \"Good question.\"\n640   tts.request turn=6 idx=1 \"Approvals go to the team lead.\"\n905   tts.ready turn=4 idx=2\n910   play turn=4 idx=2\n1020  tts.ready turn=6 idx=0\n1030  play turn=6 idx=0\n```\n\nNota: el servicio de síntesis a veces tarda hasta 900 ms en una sola frase.",
    "en": "# Report from Lumora Payroll (invented customer)\n\nFrom: Dana Reyes, Sales Ops at Lumora Payroll\n\n> During a live demo the prospect cut in with \"wait, how does approval work?\". The agent went quiet for a moment, then said \"...and the dashboard exports to CSV\" before it answered. The prospect thought it was ignoring them. This has happened twice this week.\n\n## Session log (call 7f3a, times in ms from the start of the turn)\n\n```\n0     turn=4 say sentences=3\n0     tts.request turn=4 idx=0 \"Here is the payroll overview.\"\n0     tts.request turn=4 idx=1 \"You can filter by team.\"\n0     tts.request turn=4 idx=2 \"...and the dashboard exports to CSV.\"\n180   tts.ready turn=4 idx=0\n240   tts.ready turn=4 idx=1\n260   play turn=4 idx=0\n610   stt.final \"wait, how does approval work?\"\n612   interrupt\n640   turn=6 say sentences=2\n640   tts.request turn=6 idx=0 \"Good question.\"\n640   tts.request turn=6 idx=1 \"Approvals go to the team lead.\"\n905   tts.ready turn=4 idx=2\n910   play turn=4 idx=2\n1020  tts.ready turn=6 idx=0\n1030  play turn=6 idx=0\n```\n\nNote: the synthesis service sometimes takes up to 900 ms for one sentence."
   }
  }
 ],
 "code": {
  "files": [
   {
    "name": "tts-player.js",
    "text": "'use strict';\n\nclass TtsPlayer {\n  constructor(synthesize) {\n    this.synthesize = synthesize;\n    this.turnId = 0;\n    this.queue = [];\n    this.played = [];\n  }\n\n  say(sentences) {\n    this.turnId += 1;\n    const turn = this.turnId;\n    const jobs = sentences.map((text, index) =>\n      this.synthesize(text).then((audio) => {\n        this.queue.push({ turn, index, audio });\n        this.queue.sort((a, b) => a.turn - b.turn || a.index - b.index);\n      })\n    );\n    return Promise.all(jobs);\n  }\n\n  interrupt() {\n    this.queue = [];\n    this.turnId += 1;\n  }\n\n  flush() {\n    const out = this.queue.map((c) => c.audio);\n    this.played.push(...out);\n    this.queue = [];\n    return out;\n  }\n}\n\nmodule.exports = { TtsPlayer };"
   }
  ],
  "test": {
   "name": "tts-player.test.js",
   "text": "'use strict';\nconst test = require('node:test');\nconst assert = require('node:assert');\nconst { TtsPlayer } = require('./tts-player.js');\n\nconst wait = (ms) => new Promise((r) => setTimeout(r, ms));\nconst fakeSynth = (delays) => (text) =>\n  new Promise((r) => setTimeout(() => r('audio:' + text), delays[text] ?? 5));\n\ntest('plays the sentences of one reply in order even when synthesis finishes out of order', async () => {\n  const player = new TtsPlayer(fakeSynth({ a: 30, b: 5, c: 15 }));\n  await player.say(['a', 'b', 'c']);\n  assert.deepStrictEqual(player.flush(), ['audio:a', 'audio:b', 'audio:c']);\n});\n\ntest('after an interruption nothing from the interrupted reply is played', async () => {\n  const player = new TtsPlayer(fakeSynth({ one: 5, two: 60 }));\n  const pending = player.say(['one', 'two']);\n  await wait(20);\n  player.interrupt();\n  await pending;\n  assert.deepStrictEqual(player.flush(), []);\n});\n\ntest('a reply started after an interruption plays every sentence', async () => {\n  const player = new TtsPlayer(fakeSynth({ old1: 5, old2: 60, new1: 10, new2: 20 }));\n  const first = player.say(['old1', 'old2']);\n  await wait(20);\n  player.interrupt();\n  const second = player.say(['new1', 'new2']);\n  await Promise.all([first, second]);\n  const out = player.flush();\n  assert.ok(out.includes('audio:new1'));\n  assert.ok(out.includes('audio:new2'));\n  assert.ok(out.indexOf('audio:new1') < out.indexOf('audio:new2'));\n});"
  },
  "solution": [
   {
    "name": "tts-player.js",
    "text": "'use strict';\n\nclass TtsPlayer {\n  constructor(synthesize) {\n    this.synthesize = synthesize;\n    this.turnId = 0;\n    this.cancelledUpTo = 0;\n    this.queue = [];\n    this.played = [];\n  }\n\n  say(sentences) {\n    this.turnId += 1;\n    const turn = this.turnId;\n    const jobs = sentences.map((text, index) =>\n      this.synthesize(text).then((audio) => {\n        if (turn <= this.cancelledUpTo) return;\n        this.queue.push({ turn, index, audio });\n        this.queue.sort((a, b) => a.turn - b.turn || a.index - b.index);\n      })\n    );\n    return Promise.all(jobs);\n  }\n\n  interrupt() {\n    this.queue = [];\n    this.cancelledUpTo = this.turnId;\n  }\n\n  flush() {\n    const out = this.queue.map((c) => c.audio);\n    this.played.push(...out);\n    this.queue = [];\n    return out;\n  }\n}\n\nmodule.exports = { TtsPlayer };"
   }
  ]
 },
 "guide": {
  "rubric": [
   {
    "what": {
     "es": "Explica la causa a partir de la cronología del registro",
     "en": "Explains the cause from the log timeline"
    },
    "weak": {
     "es": "Dice «una condición de carrera» o «no se vació la cola» sin citar tiempos. No explica cómo llegó audio a la cola después de que interrupt() ya la hubiera vaciado.",
     "en": "Says 'a race condition' or 'the queue was not cleared' without citing times. Does not explain how audio reached the queue after interrupt() had already emptied it."
    },
    "strong": {
     "es": "Usa el registro: el idx 2 del turno 4 se pidió a los 0 ms, interrupt vació la cola a los 612 ms, la síntesis terminó a los 905 ms y lo metió en la cola vacía, así que sonó a los 910 ms.",
     "en": "Uses the log: turn 4 idx 2 was requested at 0 ms, interrupt cleared the queue at 612 ms, synthesis finished at 905 ms and pushed into the empty queue, so it played at 910 ms."
    }
   },
   {
    "what": {
     "es": "Arreglo pequeño y seguro que respeta las respuestas nuevas",
     "en": "Small, safe fix that keeps new replies intact"
    },
    "weak": {
     "es": "Hace pasar la prueba con un cambio amplio, como descartar todos los turnos salvo el último, añadir un indicador de reinicio o reescribir la clase. No comprueba que la respuesta nueva siga sonando completa y en orden.",
     "en": "Makes the test pass with a broad change, such as dropping every turn except the latest, adding a reset flag, or rewriting the class. Does not check that the new reply still plays fully and in order."
    },
    "strong": {
     "es": "Añade una marca de «cancelado hasta el turno N» que se fija en interrupt() y descarta los resultados tardíos de ese turno o anteriores. Mantiene la ordenación. Ejecuta la tercera prueba y, idealmente, comprueba que no aparece audio antiguo junto a la respuesta nueva.",
     "en": "Adds a 'cancelled up to turn N' mark set in interrupt() and drops late results at or below it. Keeps sorting. Runs the third test and ideally asserts no old audio appears with the new reply."
    }
   },
   {
    "what": {
     "es": "Señal concreta en producción con un umbral",
     "en": "Concrete production signal with a threshold"
    },
    "weak": {
     "es": "Sugiere una monitorización genérica («añadir logs», «vigilar errores») sin una métrica con nombre, sin definir qué es un turno cancelado y sin un número que dispare una alerta.",
     "en": "Suggests generic monitoring ('add logging', 'watch errors') with no named metric, no definition of a cancelled turn, and no number that would trigger an alert."
    },
    "strong": {
     "es": "Define una métrica como los milisegundos de audio de turnos cancelados que sonaron después del evento de interrupción. Fija un umbral de alerta, por ejemplo cualquier valor por encima de cero. Añade una evaluación de reproducción con retrasos de hasta 900 ms.",
     "en": "Defines a metric such as milliseconds of audio from cancelled turns played after the interrupt event. Sets an alert threshold, for example any value above zero. Adds a replay eval with delays up to 900 ms."
    }
   },
   {
    "what": {
     "es": "Honesto sobre lo que puede romper el arreglo",
     "en": "Honest about what the fix can break"
    },
    "weak": {
     "es": "Afirma que el arreglo no tiene ninguna pega, o nombra un riesgo sin decir cómo se detectaría.",
     "en": "Claims the fix has no downside, or names a risk without saying how it would be detected."
    },
    "strong": {
     "es": "Nombra un caso real, como una muletilla de escucha («ajá») o un ruido que se toma por error como interrupción y corta una respuesta útil. Propone medir las falsas interrupciones a partir de las transcripciones o de las peticiones repetidas.",
     "en": "Names a real case, such as a backchannel ('mm-hm') or noise wrongly treated as an interrupt, cutting a useful answer. Proposes measuring false interrupts from transcripts or repeat requests."
    }
   }
  ],
  "answer": {
   "es": "La causa es una síntesis tardía. Las tres frases del turno 4 se pidieron a los 0 ms. interrupt() vació la cola a los 612 ms y subió turnId, pero no detuvo la síntesis pendiente. La frase idx 2 terminó a los 905 ms, su callback la metió en la cola ya vacía y sonó a los 910 ms, antes de la respuesta del turno 6. La prueba 'after an interruption nothing from the interrupted reply is played' falla por el mismo motivo. Un buen arreglo registra en interrupt() qué turnos quedan cancelados e ignora los resultados tardíos de esos turnos. Son unas pocas líneas, y una respuesta iniciada después de la interrupción sigue reproduciendo todas sus frases en orden. Una marca de nivel es más segura que «solo el último turno». Las mejores entregas no reescriben todo ni cortan el audio que ya está sonando. Añaden una métrica en producción del audio de turnos cancelados que aun así sonó, con un umbral de alerta claro.",
   "en": "The cause is late synthesis. All three sentences of turn 4 were requested at 0 ms. interrupt() at 612 ms cleared the queue and bumped turnId, but did not stop pending synthesis. Sentence idx 2 finished at 905 ms, its callback pushed it into the now empty queue, and it played at 910 ms, before the answer for turn 6. The test 'after an interruption nothing from the interrupted reply is played' fails for the same reason. A good fix records which turns are cancelled in interrupt() and ignores late results for them. That is a few lines, and a reply started after the interrupt still plays every sentence in order. A watermark is safer than 'only the latest turn'. Strong submissions leave out a full rewrite and leave out stopping audio that is already playing. They add a production metric for audio from cancelled turns that still played, with a clear alert threshold."
  },
  "followups": [
   {
    "es": "Descartaste el audio tardío según el número de turno. ¿Por qué esa regla y no «reproducir solo el turno más reciente», y cuándo se comportarían distinto?",
    "en": "You dropped late audio by turn number. Why that rule and not 'only play the newest turn', and when would the two behave differently?"
   },
   {
    "es": "Si el reconocedor de voz dispara interrupt con una tos o un «ajá», tu arreglo corta la respuesta. ¿Cómo medirías cuántas veces pasa y qué cambiarías si es frecuente?",
    "en": "If the speech recogniser fires interrupt on a cough or an 'mm-hm', your fix cuts the answer. How would you measure how often that happens, and what would you change if it is common?"
   },
   {
    "es": "Tu comprobación avisa cuando suena audio de turnos cancelados. ¿En qué punto exacto del flujo emitirías ese evento y qué umbral despertaría a alguien de guardia frente a uno que solo se mostraría en un panel?",
    "en": "Your check alerts on audio from cancelled turns. Where exactly would you emit that event in the pipeline, and what threshold would page someone versus just show on a dashboard?"
   }
  ]
 },
 "src": "https://www.ycombinator.com/companies/karumi/jobs/Ht5Bs00-ai-ml-harness-engineer"
};
const PROSPER = {
 "type": "product",
 "co": "Prosper AI",
 "role": {
  "es": "Producto de IA",
  "en": "AI Product Manager"
 },
 "title": {
  "es": "¿Pausar el agente o arreglarlo?",
  "en": "Pause the agent or fix it?"
 },
 "task": {
  "es": "Eres responsable del despliegue del agente telefónico de IA en Larkspur Community Health, una red ficticia de centros de atención ambulatoria. Su vicepresidenta de Operaciones quiere pausar el agente antes de la renovación, y tu responsable de ingeniería tiene pensado un arreglo. Usa el registro de llamadas y las dos notas para decidir qué le dirás al comité de seguimiento del cliente la semana que viene y en qué debe trabajar primero el equipo. Puedes hacer suposiciones si las explicas.",
  "en": "You own the AI phone agent deployment at Larkspur Community Health, an invented network of outpatient clinics. Its VP of Operations wants to pause the agent before renewal, and your engineering lead has a fix in mind. Use the call log and the two notes to decide what to tell the customer's steerco next week, and what the team should work on first. Assumptions are fine if you state them."
 },
 "deliver": {
  "es": "Un informe de una página para el comité de seguimiento con tu diagnóstico, la decisión que recomiendas, la métrica de éxito y el objetivo para los próximos 30 días, y las dos o tres cifras que lo respaldan.",
  "en": "A one-page steerco memo with your diagnosis, the decision you recommend, the success metric and target for the next 30 days, and the two or three numbers that support it."
 },
 "look": [
  {
   "es": "El diagnóstico sale del registro de llamadas, y la persona candidata contrasta con él cada afirmación de las notas antes de aceptarla",
   "en": "The diagnosis comes from the call log, and the candidate checks each claim in the notes against it before accepting it"
  },
  {
   "es": "El plan para los próximos 30 días ordena unas pocas acciones por prioridad y explica por qué las demás opciones esperan",
   "en": "The plan for the next 30 days ranks a small number of actions and says why the other options wait"
  },
  {
   "es": "El informe se dirige a un director de operaciones, habla del efecto en pacientes y personal, y es sincero sobre lo que los datos no pueden mostrar",
   "en": "The memo talks to a COO about patient and staff impact, and is honest about what the data cannot show"
  }
 ],
 "qs": [
  {
   "es": "Dana quiere pausar y Marco quiere rehacerlo en dos semanas. ¿Quién se acerca más a la verdad y qué cifra lo demuestra?",
   "en": "Dana wants a pause and Marco wants a two-week rebuild. Which of them is closer to right, and what number shows it?"
  }
 ],
 "tags": [
  "ai",
  "health",
  "analytics",
  "sql"
 ],
 "mats": [
  {
   "name": "larkspur_calls.csv",
   "kind": "csv",
   "spec": {
    "rows": 1200,
    "columns": [
     {
      "name": "call_id",
      "type": "id",
      "prefix": "LC",
      "about": {
       "es": "Identificador único de una llamada entrante que atendió el agente de IA",
       "en": "Unique id of one inbound call the AI agent answered"
      }
     },
     {
      "name": "call_date",
      "type": "date",
      "from": "2026-09-01",
      "to": "2026-11-30",
      "about": {
       "es": "Día de la llamada",
       "en": "Day of the call"
      }
     },
     {
      "name": "clinic_site",
      "type": "category",
      "values": [
       "northgate",
       "riverside",
       "elm_park",
       "hollis"
      ],
      "weights": [
       3,
       3,
       2,
       2
      ],
      "about": {
       "es": "Centro por el que preguntó quien llamaba",
       "en": "Clinic the caller asked about"
      }
     },
     {
      "name": "intent",
      "type": "category",
      "values": [
       "book_new",
       "reschedule",
       "cancel",
       "refill_question",
       "billing_question"
      ],
      "weights": [
       4,
       3,
       2,
       2,
       1
      ],
      "about": {
       "es": "Motivo de la llamada, según la clasificación del agente",
       "en": "Reason for the call, as the agent classified it"
      }
     },
     {
      "name": "caller_type",
      "type": "category",
      "values": [
       "patient",
       "caregiver"
      ],
      "weights": [
       4,
       1
      ],
      "about": {
       "es": "Si llamó el paciente o alguien en su nombre",
       "en": "Whether the patient called or someone called on their behalf"
      }
     },
     {
      "name": "insurance_changed",
      "type": "yesno",
      "p": 0.22,
      "about": {
       "es": "Quien llamaba dijo que su seguro médico había cambiado desde su última visita",
       "en": "Caller said their insurance plan changed since their last visit"
      }
     },
     {
      "name": "duration_sec",
      "type": "number",
      "min": 40,
      "max": 420,
      "dec": 0,
      "cap": 1800,
      "about": {
       "es": "Duración de la llamada en segundos",
       "en": "Length of the call in seconds"
      }
     },
     {
      "name": "resolved_by_agent",
      "type": "yesno",
      "p": 0.78,
      "about": {
       "es": "El agente completó la petición sin pasarla al personal del centro",
       "en": "The agent finished the request with no transfer to clinic staff"
      }
     },
     {
      "name": "csat",
      "type": "number",
      "min": 1,
      "max": 5,
      "dec": 0,
      "cap": 5,
      "about": {
       "es": "Puntuación de la encuesta posterior a la llamada, de 1 a 5, de quienes respondieron la encuesta",
       "en": "Post-call survey score from 1 to 5, given by callers who answered the survey"
      }
     }
    ],
    "effects": [
     {
      "when": "insurance_changed",
      "equals": "yes",
      "column": "resolved_by_agent",
      "factor": 0.35
     },
     {
      "when": "insurance_changed",
      "equals": "yes",
      "column": "duration_sec",
      "factor": 1.7
     },
     {
      "when": "insurance_changed",
      "equals": "yes",
      "column": "csat",
      "factor": 0.6
     },
     {
      "when": "caller_type",
      "equals": "caregiver",
      "column": "resolved_by_agent",
      "factor": 0.9
     }
    ],
    "traps": [
     {
      "kind": "missing",
      "column": "csat",
      "pct": 12
     },
     {
      "kind": "duplicates",
      "column": "call_id",
      "pct": 3
     },
     {
      "kind": "outliers",
      "column": "duration_sec",
      "pct": 2
     },
     {
      "kind": "mixed_case",
      "column": "clinic_site",
      "pct": 6
     }
    ]
   }
  },
  {
   "name": "email_from_dana_vp_ops.md",
   "kind": "doc",
   "text": {
    "es": "**De:** Dana Whitlock, vicepresidenta de Operaciones, Larkspur Community Health (ficticio)\n**Para:** ti\n**Asunto:** Antes del comité de seguimiento\n\nVoy a ser directa. Mis responsables de recepción en Riverside y Northgate me dicen que el agente «no sirve para cambiar citas». Los pacientes se quedan atascados, luego vuelven a llamar enfadados, y mi personal dedica más tiempo a esas llamadas que antes de tener el agente.\n\nNuestro director financiero pregunta si deberíamos pausar el agente hasta la renovación de febrero. Yo no quiero, porque reservar citas nuevas parece que funciona bien. Pero necesito algo concreto para el comité: qué falla, qué vais a cambiar y cómo sabremos que ha funcionado.\n\nEl agente ha atendido unas 1.200 llamadas desde septiembre. Tienes el registro de llamadas.\n\nDana",
    "en": "**From:** Dana Whitlock, VP Operations, Larkspur Community Health (invented)\n**To:** you\n**Subject:** Before the steerco\n\nI'll be direct. My front-desk leads at Riverside and Northgate tell me the agent is \"useless for reschedules\". Patients get stuck, then call back angry, and my staff spend more time on those calls than before we had the agent.\n\nOur CFO is asking whether we should pause the agent until renewal in February. I don't want to, because booking new appointments seems fine. But I need something concrete at the steerco: what is wrong, what you will change, and how we will know it worked.\n\nThe agent has handled about 1,200 calls since September. You have the call log.\n\nDana"
   }
  },
  {
   "name": "slack_from_marco_eng_lead.md",
   "kind": "doc",
   "text": {
    "es": "**Marco (responsable de ingeniería, interno):**\n\nHe visto el correo de Dana. Mi lectura: el punto débil es el flujo de cambio de citas. Fue el primero que construimos y el que más casos especiales tiene (pasar de un profesional a otro, comprobar citas duplicadas). Puedo rehacerlo en unas dos semanas si sacamos a un ingeniero del despliegue de Hollis.\n\nAdemás, la satisfacción me parece mala. La media ronda el 3,6 y he visto muchos 1 y 2 en las transcripciones que he revisado al azar.\n\nMatices: solo he cortado el registro por motivo de llamada. La marca de resuelta significa «sin pasar al personal». No nos dice si el paciente consiguió lo que quería.\n\nTú decides las prioridades. Si lo rehacemos, necesito saberlo el lunes.",
    "en": "**Marco (engineering lead, internal):**\n\nSaw Dana's email. My read: the reschedule flow is the weak spot. It was built first and has the most edge cases (moving between providers, double-booking checks). I can rebuild it in about two weeks if we pull one engineer off the Hollis rollout.\n\nAlso, CSAT looks bad to me. The average is around 3.6 and I've seen lots of 1s and 2s in the transcripts I spot-checked.\n\nCaveats: I haven't cut the log by anything except intent. The resolved flag means \"no transfer to staff\". It doesn't tell us whether the patient got what they wanted.\n\nYour call on priorities. If we rebuild, I need to know by Monday."
   }
  }
 ],
 "code": null,
 "guide": {
  "rubric": [
   {
    "what": {
     "es": "Diagnóstico contrastado con el registro",
     "en": "Diagnosis tested against the log"
    },
    "weak": {
     "es": "Acepta el planteamiento de las notas de que el problema son los cambios de cita. Solo corta el registro por motivo. Elige pausar o rehacer sin contrastar ninguna de las dos afirmaciones con los datos.",
     "en": "Accepts the notes' framing that reschedules are the problem. Cuts the log only by intent. Picks pause or rebuild without testing either claim against the data."
    },
    "strong": {
     "es": "Corta por otras columnas y descubre que los cambios de seguro son la causa de los fallos: 26 % resueltas frente a 72 %, 407 segundos frente a 227, satisfacción de 1,7 frente a 3,0. También señala a los cuidadores: 44 % frente a 67 %.",
     "en": "Cuts by other columns and finds insurance changes drive failure: 26% resolved versus 72%, 407 versus 227 seconds, CSAT 1.7 versus 3.0. Also flags caregivers at 44% versus 67%."
    }
   },
   {
    "what": {
     "es": "Datos limpios antes de contar",
     "en": "Data cleaned before counting"
    },
    "weak": {
     "es": "Cuenta las 36 filas repetidas, mantiene las 24 duraciones diez veces más altas de lo normal, separa los centros según las mayúsculas y trata los 144 valores de satisfacción vacíos como ceros.",
     "en": "Counts the 36 repeated rows, keeps the 24 durations ten times too high, splits clinic sites by capital letters, and treats the 144 empty CSAT values as zeros."
    },
    "strong": {
     "es": "Quita los duplicados, corrige o excluye las duraciones anómalas, unifica los nombres de los centros y deja fuera de las medias la satisfacción vacía. Explica cada paso de limpieza y cómo cambió las cifras.",
     "en": "Removes duplicates, fixes or excludes the duration outliers, normalises site names, and leaves empty CSAT out of averages. States each cleaning step and how it changed the numbers."
    }
   },
   {
    "what": {
     "es": "Plan de 30 días priorizado con una métrica",
     "en": "Ranked 30-day plan with a metric"
    },
    "weak": {
     "es": "Enumera muchas acciones sin orden. Se compromete con la reconstrucción de dos semanas de Marco para el lunes. La métrica es vaga, como «mejorar la satisfacción», sin objetivo ni punto de partida.",
     "en": "Lists many actions with no order. Commits to Marco's two-week rebuild by Monday. The metric is vague, such as 'improve CSAT', with no target or baseline."
    },
    "strong": {
     "es": "Pone primero la gestión de los cambios de seguro, por ejemplo un traspaso rápido al personal, y después los flujos de cuidadores. Explica por qué la reconstrucción y la pausa esperan. Fija una métrica con punto de partida y objetivo.",
     "en": "Puts insurance-change handling first, for example a fast handoff to staff, then caregiver flows. Explains why the rebuild and a pause wait. Sets one metric with a baseline and target."
    }
   },
   {
    "what": {
     "es": "Informe sincero para dirección",
     "en": "Honest COO-level memo"
    },
    "weak": {
     "es": "Escribe para ingenieros. Afirma que los pacientes «consiguieron lo que querían» a partir de la marca de resuelta. Repite lo de «vuelven a llamar enfadados» o la media de 3,6 sin comprobar ninguna de las dos cosas.",
     "en": "Writes for engineers. Claims patients 'got what they wanted' from the resolved flag. Repeats 'calls back angry' or a 3.6 CSAT average without checking either."
    },
    "strong": {
     "es": "Habla del tiempo de espera de los pacientes y de la carga del personal. Dice que el registro no puede mostrar las rellamadas, los resultados reales ni si los cambios de cita fallan más. Dice qué datos lo aclararían.",
     "en": "Speaks to patient wait time and staff load. Says the log cannot show callbacks, true outcomes, or whether reschedules fail more. Says what data would settle it."
    }
   }
  ],
  "answer": {
   "es": "Una buena entrega limpia primero el registro: 36 filas repetidas, 24 duraciones diez veces más altas de lo normal, 72 nombres de centro en mayúsculas y 144 valores de satisfacción vacíos. Después descubre que el fallo no está en los cambios de cita, sino en quienes llaman con un seguro que ha cambiado. Esas llamadas se resuelven el 26 % de las veces frente al 72 %, duran 407 segundos frente a 227 y puntúan 1,7 de satisfacción frente a 3,0. Las llamadas de cuidadores también se resuelven menos: 44 % frente a 67 %. Ninguna de las dos notas acierta del todo. Pausar desperdicia las llamadas que funcionan. La reconstrucción de Marco ataca la causa equivocada. El informe recomienda mantener el agente activo y arreglar primero la gestión de los cambios de seguro, con un objetivo a 30 días de resolución o traspaso rápido para esas llamadas. Deja fuera lo que el registro no puede respaldar: las rellamadas, el tiempo del personal y si «resuelta» significa que el paciente quedó atendido.",
   "en": "A good submission cleans the log first: 36 repeated rows, 24 durations ten times too high, 72 site names in capitals, 144 empty CSAT values. It then finds the failure is not reschedules but callers whose insurance changed. Those calls resolve 26% of the time versus 72%, take 407 seconds versus 227, and score CSAT 1.7 versus 3.0. Caregiver calls also resolve less, 44% versus 67%. Neither note is fully right. A pause throws away the calls that work. Marco's rebuild targets the wrong driver. The memo recommends keeping the agent live and fixing insurance-change handling first, with a 30-day target on resolution or fast transfer for those calls. It leaves out claims the log cannot support: callbacks, staff time, and whether 'resolved' means the patient was helped."
  },
  "followups": [
   {
    "es": "Elegiste una métrica para las llamadas con cambio de seguro. ¿Por qué esa y no la satisfacción, y qué harías si mejora pero aumentan los traspasos al personal?",
    "en": "You chose a metric for insurance-change calls. Why that one over CSAT, and what would you do if it improves but staff transfers rise?"
   },
   {
    "es": "Marco necesita una respuesta el lunes. ¿Qué le dijiste exactamente y qué te haría cambiar de opinión sobre rehacer el cambio de citas?",
    "en": "Marco needs an answer by Monday. What exactly did you tell him, and what would change your mind about the reschedule rebuild?"
   },
   {
    "es": "Los responsables de Dana dicen que los pacientes vuelven a llamar enfadados. El registro no puede mostrar las rellamadas. ¿Cómo pondrías a prueba esa afirmación en los próximos 30 días?",
    "en": "Dana's leads say patients call back angry. The log cannot show callbacks. How would you test that claim in the next 30 days?"
   }
  ]
 },
 "src": "https://jobs.ashbyhq.com/prosper-ai/2dbe76ca-9c09-4879-9533-e1847bd31782"
};
const SHAKERS = {
 "type": "sales",
 "co": "Shakers",
 "role": {
  "es": "Comercial B2B",
  "en": "Account Executive"
 },
 "title": {
  "es": "Previsión de una venta estancada",
  "en": "Forecast call on a stalled deal"
 },
 "task": {
  "es": "Eres comercial en Kintala, un marketplace inventado que coloca a profesionales tecnológicos independientes en empresas. Tu responsable necesita tu previsión para la venta de Norvia Logística antes del viernes. Usa las notas de la cuenta, los mensajes y tus propias ventas cerradas de los últimos 12 meses. Decide dónde colocas a Norvia en tu previsión, si aceptas el descuento que te han pedido y qué haces en las próximas dos semanas.",
  "en": "You are an Account Executive at Kintala, an invented marketplace that places independent tech freelancers with companies. Your manager needs your forecast for the Norvia Logística deal by Friday. Use the account notes, the messages and your own closed deals from the last 12 months. Decide where Norvia goes in your forecast, whether you accept the discount they asked for, and what you do in the next two weeks."
 },
 "deliver": {
  "es": "Una nota de una página con tu previsión para Norvia (segura, posible o fuera), tu respuesta al descuento del 15 %, tus tres próximos pasos con fechas y el dato de tus ventas cerradas en el que se apoya cada decisión.",
  "en": "A one-page note with your forecast call for Norvia (commit, best case or out), your answer on the 15% discount, your next three moves with dates, and the figure from your closed deals that drove each decision."
 },
 "look": [
  {
   "es": "La previsión se apoya en un patrón que la persona candidata ha encontrado en las ventas cerradas, con las cifras indicadas, y no en el entusiasmo de la responsable de RR. HH. de Norvia",
   "en": "The forecast call rests on a pattern the candidate found in the closed deals, with the numbers stated, not on how keen Norvia's HR head sounds"
  },
  {
   "es": "La respuesta al descuento indica qué obtiene Kintala a cambio, o por qué la respuesta es no, y la relaciona con quién firma de verdad en Norvia",
   "en": "The discount answer states what Kintala gets in return, or why the answer is no, and connects it to who actually signs at Norvia"
  },
  {
   "es": "Los tres próximos pasos nombran a personas concretas de Norvia, con una acción fechada para cada una, y dicen qué haría subir o bajar la venta en la previsión",
   "en": "The next three moves name specific Norvia people and a dated action for each, and say what would move the deal up or down in the forecast"
  }
 ],
 "qs": [
  {
   "es": "Tu responsable quiere a Norvia como segura antes del viernes. ¿Qué le respondes y qué dato de tus ventas anteriores lo respalda?",
   "en": "Your manager wants Norvia in commit by Friday. What do you answer, and which number from your past deals backs it?"
  }
 ],
 "tags": [
  "sales",
  "analytics",
  "copy",
  "research"
 ],
 "mats": [
  {
   "name": "my_closed_deals.csv",
   "kind": "csv",
   "spec": {
    "rows": 240,
    "columns": [
     {
      "name": "deal_id",
      "type": "id",
      "prefix": "D",
      "about": {
       "es": "Una venta cerrada de tu propia cartera en Kintala",
       "en": "One closed deal from your own book at Kintala"
      }
     },
     {
      "name": "created_on",
      "type": "date",
      "from": "2025-10-01",
      "to": "2026-09-30",
      "about": {
       "es": "Fecha en que se abrió la oportunidad en el CRM",
       "en": "Date the opportunity was opened in the CRM"
      }
     },
     {
      "name": "entry_contact",
      "type": "category",
      "values": [
       "hr",
       "cto",
       "cio",
       "ceo",
       "procurement"
      ],
      "weights": [
       4,
       2,
       1,
       1,
       2
      ],
      "about": {
       "es": "Cargo de la primera persona del cliente que habló contigo",
       "en": "Role of the first person at the client who engaged with you"
      }
     },
     {
      "name": "freelancers_requested",
      "type": "number",
      "min": 1,
      "max": 12,
      "dec": 0,
      "cap": 12,
      "about": {
       "es": "Número de profesionales independientes que pidió el cliente en la propuesta",
       "en": "Number of freelancers the client asked for in the proposal"
      }
     },
     {
      "name": "tech_buyer_met",
      "type": "yesno",
      "p": 0.55,
      "about": {
       "es": "Si tuviste al menos una reunión con quien decide en la parte técnica del cliente (CTO, CIO o responsable de ingeniería) antes de la propuesta",
       "en": "Whether you held at least one meeting with the client's technical decision-maker (CTO, CIO or engineering head) before the proposal"
      }
     },
     {
      "name": "discount_given",
      "type": "yesno",
      "p": 0.35,
      "about": {
       "es": "Si la propuesta final incluía un descuento del 10 % o más",
       "en": "Whether the final proposal included a discount of 10% or more"
      }
     },
     {
      "name": "deal_value_eur",
      "type": "number",
      "min": 15000,
      "max": 260000,
      "dec": 0,
      "about": {
       "es": "Valor total del contrato propuesto, en euros",
       "en": "Total contract value in euros as proposed"
      }
     },
     {
      "name": "days_to_close",
      "type": "number",
      "min": 12,
      "max": 120,
      "dec": 0,
      "about": {
       "es": "Días desde que se abrió la oportunidad hasta que se ganó o se perdió",
       "en": "Days from opening the opportunity to won or lost"
      }
     },
     {
      "name": "won",
      "type": "yesno",
      "p": 0.42,
      "about": {
       "es": "Si la venta se firmó (sí) o se perdió (no)",
       "en": "Whether the deal was signed (yes) or lost (no)"
      }
     }
    ],
    "effects": [
     {
      "when": "tech_buyer_met",
      "equals": "no",
      "column": "won",
      "factor": 0.35
     },
     {
      "when": "entry_contact",
      "equals": "procurement",
      "column": "days_to_close",
      "factor": 1.6
     }
    ],
    "traps": [
     {
      "kind": "missing",
      "column": "deal_value_eur",
      "pct": 4
     },
     {
      "kind": "duplicates",
      "column": "deal_id",
      "pct": 3
     },
     {
      "kind": "outliers",
      "column": "days_to_close",
      "pct": 2
     },
     {
      "kind": "mixed_case",
      "column": "entry_contact",
      "pct": 5
     }
    ]
   }
  },
  {
   "name": "norvia_account_notes.md",
   "kind": "doc",
   "text": {
    "es": "# Norvia Logística: notas de la cuenta\n\n**Empresa:** empresa de logística inventada, de tamaño medio, con 900 empleados, en Zaragoza.\n**Oportunidad:** 6 desarrolladores independientes durante 9 meses para rehacer su software de planificación de rutas.\n**Valor propuesto:** 180.000 €.\n**Abierta:** hace 6 semanas.\n**Fin del trimestre:** dentro de 3 semanas.\n\n## Personas\n- **Marta Ilundain, directora de Personas.** Primer contacto. Responde muy rápido. Dice que el consejo quiere empezar el nuevo sistema en enero.\n- **Iker Saldaña, CTO.** Es el responsable del sistema de planificación de rutas. Invitado a dos llamadas. No asistió a ninguna. No ha respondido directamente a tus correos.\n- **Pablo Rey, CFO.** Estuvo en una llamada. Preguntó por el precio y las condiciones de pago.\n\n## Qué ha pasado\n- Dos llamadas de descubrimiento con Marta. Una llamada sobre precio con Marta y Pablo.\n- Propuesta enviada hace 10 días.\n- Marta compartió una descripción del puesto que escribió hace dos años un antiguo ingeniero de Norvia.\n- Todavía no ha habido ninguna sesión técnica para definir el alcance.\n\n## Puntos abiertos\n- ¿Quién firma los contratos de más de 100.000 €? Marta cree que Pablo. No lo has confirmado.\n- El alcance de la propuesta se basa en la antigua descripción del puesto.",
    "en": "# Norvia Logística: account notes\n\n**Company:** invented mid-size logistics firm, 900 employees, Zaragoza.\n**Opportunity:** 6 freelance developers for 9 months to rebuild their route-planning software.\n**Proposed value:** €180,000.\n**Opened:** 6 weeks ago.\n**Quarter ends:** in 3 weeks.\n\n## People\n- **Marta Ilundain, Head of People.** First contact. Very responsive. Says the board wants the rebuild started in January.\n- **Iker Saldaña, CTO.** Owns the route-planning system. Invited to two calls. Did not attend either. No direct reply to your emails.\n- **Pablo Rey, CFO.** Joined one call. Asked about price and payment terms.\n\n## What has happened\n- Two discovery calls with Marta. One pricing call with Marta and Pablo.\n- Proposal sent 10 days ago.\n- Marta shared a job spec that a former Norvia engineer wrote two years ago.\n- No technical scoping session has taken place yet.\n\n## Open points\n- Who signs the contract above €100,000? Marta believes it is Pablo. You have not confirmed it.\n- The scope in the proposal is based on the old job spec."
   }
  },
  {
   "name": "messages_this_week.md",
   "kind": "doc",
   "text": {
    "es": "# Mensajes recibidos esta semana\n\n**De Marta Ilundain (directora de Personas, Norvia), lunes:**\n«¡Buenas noticias! Internamente a todos les encanta la idea. Queremos firmar antes del 31. Una cosa: Pablo dice que necesitamos un 15 % de descuento para que se apruebe este trimestre. ¿Puedes hacerlo? Si es que sí, lo saco adelante».\n\n**Del asistente de Iker Saldaña (Norvia), martes:**\n«Iker no acepta reuniones con nuevos proveedores este mes. Está terminando un plan para ampliar el equipo interno el año que viene. Me ha pedido que le reenvíe cualquier propuesta para revisarla más adelante».\n\n**De Pablo Rey (CFO, Norvia), miércoles:**\n«Gracias por la propuesta. Un pago a 60 días nos ayudaría. Ahora mismo, el precio es lo que más nos importa».\n\n**De tu responsable de ventas en Kintala, miércoles:**\n«Necesito tu cifra antes del viernes. Norvia: ¿segura, posible o fuera? Si es segura, meto los 180.000 € completos en la previsión del trimestre que envío a dirección. Además, los descuentos de más del 10 % necesitan mi aprobación y un motivo claro».",
    "en": "# Messages received this week\n\n**From Marta Ilundain (Head of People, Norvia), Monday:**\n\"Great news, internally everyone loves the idea. We want to sign before the 31st. One thing: Pablo says we need 15% off to get it approved this quarter. Can you do that? If yes, I'll push it through.\"\n\n**From Iker Saldaña's assistant (Norvia), Tuesday:**\n\"Iker is not taking new vendor meetings this month. He is finishing a plan to grow the in-house team next year. He has asked me to forward any proposals to him for later review.\"\n\n**From Pablo Rey (CFO, Norvia), Wednesday:**\n\"Thanks for the proposal. Payment terms of 60 days would help us. Price is the main point for us right now.\"\n\n**From your sales manager at Kintala, Wednesday:**\n\"I need your number by Friday. Norvia: commit, best case or out? If it's commit, I'm putting the full €180K in the quarter forecast I send to the leadership team. Also, discounts above 10% need my approval and a clear reason.\""
   }
  }
 ],
 "code": null,
 "guide": {
  "rubric": [
   {
    "what": {
     "es": "Previsión basada en datos",
     "en": "Forecast call grounded in data"
    },
    "weak": {
     "es": "Pone a Norvia como segura porque Marta está entusiasmada y quiere firmar antes del 31. No cita ningún dato de las ventas cerradas, o solo cita la tasa de éxito general.",
     "en": "Puts Norvia in commit because Marta is keen and wants to sign before the 31st. Quotes no figure from the closed deals, or quotes an overall win rate only."
    },
    "strong": {
     "es": "Dice que no es segura: como mucho posible, o fuera. Muestra que las ventas en las que nunca se habló con quien decide en la parte técnica se ganaron el 4 % de las veces, frente al 43 % cuando sí se habló. Señala que Iker no ha asistido nunca.",
     "en": "Says not commit, best case at most or out. Shows that deals where the tech buyer was never met won 4% of the time, against 43% when met. Notes Iker has never attended."
    }
   },
   {
    "what": {
     "es": "Descuento ligado a quien firma y a una contrapartida",
     "en": "Discount tied to signer and trade"
    },
    "weak": {
     "es": "Acepta el 15 % para cerrar este trimestre, o lo rechaza sin dar motivo. Ignora que probablemente firma Pablo y que los descuentos de más del 10 % necesitan la aprobación del responsable.",
     "en": "Says yes to 15% to close this quarter, or no with no reason. Ignores that Pablo likely signs and that discounts above 10% need the manager's approval."
    },
    "strong": {
     "es": "Rechaza el 15 % tal como se pide. Como mucho, ofrece una concesión condicionada a cambio de algo concreto, como una sesión de alcance con Iker y la confirmación por escrito de que firma Pablo.",
     "en": "Refuses 15% as asked. Offers at most a conditional concession in exchange for something concrete, such as a scoping session with Iker and written confirmation that Pablo signs."
    }
   },
   {
    "what": {
     "es": "Próximos pasos fechados y con nombres",
     "en": "Dated next moves with named people"
    },
    "weak": {
     "es": "Enumera pasos genéricos como «hacer seguimiento» o «enviar contrato». Sin nombres, sin fechas y sin decir qué haría subir o bajar a Norvia en la previsión.",
     "en": "Lists generic steps like 'follow up' or 'send contract'. No names, no dates, and no statement of what would move Norvia up or down in the forecast."
    },
    "strong": {
     "es": "Nombra a Marta, Iker y Pablo, cada uno con una acción fechada dentro de dos semanas. Indica el detonante: si se celebra la reunión con el CTO, la venta sube; si no hay reunión antes de una fecha, pasa a fuera.",
     "en": "Names Marta, Iker and Pablo, each with a dated action inside two weeks. States the trigger: a held CTO meeting moves it up; no meeting by a date moves it out."
    }
   },
   {
    "what": {
     "es": "Tratamiento limpio de los datos de ventas",
     "en": "Clean handling of the deal data"
    },
    "weak": {
     "es": "Cuenta todas las filas tal cual. No ve las 7 filas repetidas, los 12 contactos en mayúsculas, los 5 valores extremos de days_to_close ni los 10 valores de venta vacíos.",
     "en": "Counts every row as given. Does not notice the 7 repeated rows, the 12 contacts in capitals, the 5 extreme days_to_close values or the 10 empty deal values."
    },
    "strong": {
     "es": "Elimina duplicados, unifica las mayúsculas de los contactos, trata los valores extremos y los vacíos, y lo explica. La diferencia entre el 4 % y el 43 % se mantiene tras la limpieza, así que la decisión no depende de filas sucias.",
     "en": "Removes duplicates, normalises contact case, handles outliers and empty values, and says so. The 4% versus 43% gap holds after cleaning, so the call does not rest on dirty rows."
    }
   }
  ],
  "answer": {
   "es": "Una buena nota le dice al responsable que no es segura. En Norvia, el primer contacto es de RR. HH., no ha habido reunión con el CTO y el CTO dice que está ampliando su equipo interno. En las ventas cerradas, cuando no se habló con quien decide en la parte técnica, solo se ganó el 4 %, frente al 43 % cuando sí se habló. Eso basta para descartar que sea segura; posible o fuera son defendibles. Al 15 % de descuento se le dice que no tal como se pide: supera el límite del 10 % y no consigue nada mientras no se confirme quién decide de verdad. Una oferta condicionada está bien si consigue una sesión de alcance con Iker y confirma que firma Pablo. Próximos pasos: pedir a Pablo que confirme quién firma por encima de 100.000 €; pedir a Marta que meta a Iker en una llamada de alcance esta semana; rehacer la propuesta a partir de esa llamada, no de la descripción de hace dos años. La nota limpia primero los datos (7 filas repetidas, 12 contactos en mayúsculas, 5 valores extremos y 10 valores vacíos). No usa el entusiasmo de Marta como prueba.",
   "en": "A good note tells the manager no to commit. Norvia has HR as entry contact, no meeting with the CTO, and the CTO says he is growing an in-house team. In the closed deals, when the tech buyer was not met, only 4% were won, against 43% when met. That alone rules out commit; best case or out is defensible. The 15% discount gets a no as asked: it exceeds the 10% limit, and it buys nothing while the real decision-makers are unconfirmed. A conditional offer is fine if it buys a scoping session with Iker and confirms Pablo as signer. Next moves: ask Pablo to confirm who signs above €100,000; ask Marta to get Iker into a scoping call this week; re-scope the proposal from that call, not the two-year-old spec. The note cleans the data first (7 repeated rows, 12 capitalised contacts, 5 outliers, 10 empty values). It leaves out Marta's enthusiasm as evidence."
  },
  "followups": [
   {
    "es": "Tu responsable dice que dirección espera 180.000 € este trimestre e insiste en que sea segura. ¿Cómo mantienes tu previsión y qué cifra pones en su lugar?",
    "en": "Your manager says leadership expects €180K this quarter and pushes for commit anyway. How do you hold your call, and what number do you put in instead?"
   },
   {
    "es": "Si Pablo responde que él firma y que solo lo aprobará esta semana con un 15 % de descuento, ¿qué haces y qué pides a cambio?",
    "en": "If Pablo replies that he signs and will approve this week only at 15% off, what do you do and what do you ask for in return?"
   },
   {
    "es": "El asistente de Iker dice que revisará las propuestas más adelante. ¿Qué harías para llegar a él antes de que acabe el trimestre y cuándo pasarías a Norvia a fuera?",
    "en": "Iker's assistant says he will review proposals later. What would you do to reach him before the quarter ends, and when would you move Norvia to out?"
   }
  ]
 },
 "src": "https://careers.shakersworks.com/jobs/8169719-account-executive"
};
export const JD=[
{k:'karumi',jd:{
 "es": "Karumi, AI/ML Harness Engineer, Madrid o Nueva York.\n\n(Resumen nuestro de la oferta pública.)\n\nKarumi hace un agente de IA que entra en videollamadas con posibles clientes y enseña el producto de otra empresa: habla, escucha y navega por la aplicación en tiempo real.\n\nQué harás: mejorar la voz del agente (pasar de voz a texto y de texto a voz), crear agentes que manejen un navegador, escribir evaluaciones de calidad y vigilar cómo se comporta en producción, con muy poca espera entre turnos.\n\nQué buscan: experiencia con modelos de lenguaje en producción, Python asíncrono, herramientas de voz, automatización del navegador y saber depurar sistemas que fallan a veces.",
 "en": "Karumi, AI/ML Harness Engineer, Madrid or New York.\n\n(Our summary of the public posting.)\n\nKarumi makes an AI agent that joins video calls with prospects and shows another company's product: it talks, listens and moves through the app in real time.\n\nWhat you will do: improve the agent's voice (speech to text and text to speech), build agents that operate a browser, write quality evaluations and watch how it behaves in production, with very little delay between turns.\n\nWhat they look for: experience with language models in production, asynchronous Python, speech tools, browser automation, and debugging systems that only fail sometimes."
},c:KARUMI},
{k:'prosper',jd:{
 "es": "Prosper AI, AI Product Manager, Madrid.\n\n(Resumen nuestro de la oferta pública.)\n\nProsper hace agentes de voz con IA que atienden llamadas de organizaciones sanitarias en Estados Unidos.\n\nQué harás: llevar varios agentes ya en marcha como si fueran tu negocio. Defines prioridades y métricas, miras los datos y las llamadas para saber qué falla, decides qué se arregla con ingeniería y operaciones, y se lo explicas a la dirección del cliente.\n\nQué buscan: formación técnica o analítica, experiencia en producto, operaciones o consultoría, capacidad para encontrar la causa de un problema poco claro y comunicación con directivos.",
 "en": "Prosper AI, AI Product Manager, Madrid.\n\n(Our summary of the public posting.)\n\nProsper makes AI voice agents that handle phone calls for healthcare organisations in the United States.\n\nWhat you will do: run several live agents as if they were your own business. You set priorities and metrics, use data and calls to find what is failing, decide what to fix with engineering and operations, and explain it to the client's leadership.\n\nWhat they look for: a technical or analytical background, experience in product, operations or consulting, the ability to find the cause of an unclear problem, and clear communication with executives."
},c:PROSPER},
{k:'shakers',jd:{
 "es": "Shakers, Account Executive, Madrid, híbrido.\n\n(Resumen nuestro de la oferta pública.)\n\nShakers conecta empresas con profesionales tecnológicos independientes.\n\nQué harás: llevar la venta completa, desde el primer contacto hasta la firma. Creas tu propia cartera, hablas con varias personas de cada cliente, también de dirección, haces crecer las cuentas y das una previsión de ventas cada semana.\n\nQué buscan: entre 4 y 10 años de venta a empresas en consultoría tecnológica, producto tecnológico o startups, haber cumplido objetivos, entender de tecnología, autonomía y usar IA en el trabajo.",
 "en": "Shakers, Account Executive, Madrid, hybrid.\n\n(Our summary of the public posting.)\n\nShakers connects companies with independent tech professionals.\n\nWhat you will do: run the whole sale, from first contact to signature. You build your own pipeline, talk to several people at each client, including executives, grow the accounts and give a sales forecast every week.\n\nWhat they look for: 4 to 10 years of business sales in tech consulting, tech products or startups, a record of meeting targets, a good grasp of technology, autonomy, and using AI at work."
},c:SHAKERS},
{k:'design',jd:b(`Product designer, Pedalea (Madrid o remoto)

Nuestra app se usa en la calle, con sol, con prisa y con una sola mano. Buscamos a alguien que diseñe para esa situación.

Harás: llevar flujos de principio a fin, probarlos con gente en la calle y trabajar junto a ingeniería.

Pedimos: buen criterio de interfaz, cuidado por la accesibilidad y por los textos, y saber quitar.`,`Product designer, Pedalea (Madrid or remote)

Our app is used in the street, in the sun, in a hurry and with one hand. We need someone who designs for that situation.

You will: own flows end to end, test them with people in the street and work side by side with engineering.

We ask for: sound interface judgement, care for accessibility and wording, and knowing what to remove.`),
c:{type:'design',co:'Pedalea',guide:G.design,role:b('Product designer','Product designer'),title:b('Devolver la bici con una mano','Return the bike with one hand'),task:b('Alguien llega tarde, con una bolsa en la mano, y la estación está llena. Diseña ese momento: de «no hay hueco» a «ya está».','Someone is late, holding a bag, and the station is full. Design that moment: from "no free dock" to "done".'),deliver:b('Entre una y cuatro pantallas de móvil, en el formato que quieras.','One to four phone screens, in any format you like.'),look:[b('Se puede usar con una mano y con sol','It works with one hand and in the sun'),b('Los textos dicen qué hacer ahora','The wording says what to do now'),b('Sabe explicar qué quitó','They can explain what they removed')],qs:[b('¿Qué quitaste y te costó quitar?','What did you remove that was hard to let go?')],tags:['ui','access','research','copy','mobility'],
mats:[{name:'station-full.svg',kind:'screen',blocks:[{kind:'title',text:b('Finalizar trayecto','End ride')},{kind:'picture',text:b('Mapa con 14 estaciones','Map with 14 stations')},{kind:'error',text:b('Error: no se ha podido finalizar el trayecto (E-204)','Error: ride could not be ended (E-204)')},{kind:'text',text:b('Consulta disponibilidad en el mapa','Check availability on the map')},{kind:'button',text:b('Reintentar','Try again')},{kind:'link',text:b('Opciones de tiempo adicional','Additional time options')}]},{name:'brief.md',kind:'doc',text:b(`SITUACIÓN
Martes, 8:52. La estación de Plaza del Mercado está llena. La persona entra a trabajar a las 9:00 y el alquiler sigue contando.

LO QUE SABEMOS
- La siguiente estación con sitio está a 350 metros (4 minutos).
- Ampliar 10 minutos gratis ya es posible, pero casi nadie lo encuentra.

TEXTOS ACTUALES
- «Error: no se ha podido finalizar el trayecto (E-204)»
- «Consulta disponibilidad en el mapa»

LÍMITES
- Móvil de 360 px de ancho. Texto del sistema al 130 %.
- Ningún estado se distingue solo por el color.

EL CASO INCÓMODO
La estación más cercana se llama «Intercambiador de la Avenida de la Constitución (salida norte)».`,`SITUATION
Tuesday, 8:52. The Market Square station is full. The rider starts work at 9:00 and the rental is still running.

WHAT WE KNOW
- The next station with space is 350 metres away (4 minutes).
- Adding 10 free minutes is already possible, but hardly anyone finds it.

CURRENT WORDING
- "Error: ride could not be ended (E-204)"
- "Check availability on the map"

LIMITS
- Phone 360 px wide. System text at 130%.
- No state is told apart by colour alone.

THE AWKWARD CASE
The nearest station is called "Constitution Avenue Transport Interchange (north exit)".`)}]}}];
