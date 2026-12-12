// Scoring criteria. Every challenge is scored on 5 checks that suit its type of job.
// A company starts from these and can rewrite them per challenge (role.crit).
// Each check is "Name: what Claude looks for in the work", so the points can be verified.
const RUBRIC={
sales:[
 b('Cualifica el trato: nombra a quién decide, el presupuesto y los plazos, o dice cuál falta','Qualifies the deal: names the decision maker, the budget and the timing, or says which one is missing'),
 b('Riesgo real: señala lo que más probablemente haría perder el trato','Real risk: points to the one thing most likely to lose the deal'),
 b('Siguiente paso: propone una acción concreta, con fecha y responsable','Next step: proposes one specific action, with a date and an owner'),
 b('Usa las cifras: cita datos del caso, como tamaño del trato, descuento o tasa de cierre','Uses the numbers: quotes figures from the brief, such as deal size, discount or close rate'),
 b('Lenguaje del cliente: escribe el mensaje como lo leería el cliente, sin jerga interna','Customer language: writes the message as the client would read it, not in internal jargon')],
eng:[
 b('Funciona: hace lo que pide la tarea y lo demuestra con una prueba o una ejecución','Works: does what the task asks, shown with a test or a run'),
 b('Causa raíz: explica por qué pasaba el problema, no solo qué cambió','Root cause: explains why the problem happened, not only what was changed'),
 b('Casos límite: nombra al menos 2 casos que podrían romperlo y los cubre o los prueba','Edge cases: names at least 2 cases that could break it, and handles or tests them'),
 b('Simple: dice qué decidió no construir y por qué','Keeps it simple: says what they chose not to build, and why'),
 b('Fácil de revisar: otra persona puede seguir el cambio con el README o las notas','Easy to review: someone else could follow the change from the README or notes')],
growth:[
 b('Público: nombra un público concreto, no «todo el mundo»','Target: names one specific audience, not "everyone"'),
 b('Canal: elige uno o dos canales y dice por qué encajan con ese público','Channel choice: picks one or two channels and says why they fit that audience'),
 b('Mensaje: el texto o el anuncio está escrito y listo para usar','Message: the actual copy or ad is written and ready to use'),
 b('Cifra de éxito: fija un objetivo medible y la cifra que haría parar','Success number: sets a measurable goal and the number that means stop'),
 b('Presupuesto y plazo: dice cuánto cuesta y cuánto dura la prueba','Budget and time: says what it costs and how long the test runs')],
data:[
 b('Responde a la pregunta: la recomendación está en las 2 primeras frases','Answers the question: the recommendation is in the first 2 sentences'),
 b('Comparación correcta: compara los grupos adecuados con los datos dados','Right comparison: compares the right groups, using the data provided'),
 b('Cuidado con los datos: señala filas que faltan, repetidas o raras en vez de adivinar','Data care: points out missing, repeated or odd rows instead of guessing'),
 b('Cifras que lo apoyan: cada afirmación cita una cifra de los datos','Numbers back it: every claim cites a figure from the data'),
 b('Límites: dice lo que los datos no pueden demostrar','Limits: says what the data cannot prove')],
design:[
 b('Problema del usuario: dice de quién es el problema y dónde se atasca','User problem: states whose problem it is and where they get stuck'),
 b('El flujo: muestra las pantallas o pasos de principio a fin','The flow: shows the screens or steps from start to finish'),
 b('Probado: se lo enseñó al menos a una persona y dice qué cambió','Tested: showed it to at least one person and says what changed'),
 b('Accesible: texto legible, botones claros y no depende solo del color','Accessibility: readable text size, clear buttons, and works without colour alone'),
 b('Renuncia: dice qué dejó fuera y por qué','Trade-off: says what they left out and why')],
product:[
 b('El problema: nombra al usuario y el problema, con pruebas del caso','The problem: names the user and the problem, with evidence from the brief'),
 b('Prioridad: elige qué hacer primero y dice qué espera','Priority: picks what to do first and says what waits'),
 b('Métrica: una cifra que demuestra que funcionó','Metric: one number that shows it worked'),
 b('Prueba mínima: la forma más barata de saber si es correcto, con duración y regla de parada','Smallest test: the cheapest way to learn whether it is right, with a length and a stop rule'),
 b('Riesgos: nombra lo que podría salir mal y cómo se notaría','Risks: names what could go wrong and how they would notice')],
other:[
 b('Responde a la tarea: hace lo que se pedía, en las primeras frases','Answers the task: does what was asked, in the first sentences'),
 b('Usa el material: cita datos o hechos del caso','Uses the material: quotes figures or facts from the brief'),
 b('Razonamiento: explica por qué, no solo qué','Reasoning: explains why, not only what'),
 b('Renuncia: dice qué dejó fuera y por qué','Trade-off: says what they left out and why'),
 b('Siguiente paso: propone una acción concreta','Next step: proposes one specific action')]
};
const critOf=c=>{const own=Array.isArray(c?.crit)?c.crit.filter(x=>String(typeof x=='string'?x:x?.en||x?.es||'').trim()):[];return(own.length?own:RUBRIC[c?.type]||RUBRIC.other).slice(0,5)};
// "Name: check" splits into a short name and the check, for display
const critParts=x=>{const s=typeof x=='string'?x:L(x),i=s.indexOf(':');return i>0&&i<60?[s.slice(0,i),(t=>t.charAt(0).toUpperCase()+t.slice(1))(s.slice(i+1).trim())]:[s,'']};
