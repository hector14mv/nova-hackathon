import { b } from '../engine.js';

// Local walk-through examples for the demo button, never part of a public card.
export const startupWork={
  'startup-labhouse-product-data':[
    b('La activación subió del 24 % al 29 %, pero la suscripción cayó del 3,8 % al 3,6 %. Mantendría el control y repetiría el test por canal.','Activation rose from 24% to 29%, but subscription fell from 3.8% to 3.6%. Keep the control and repeat the test by channel.'),
    b('No cambiaría el precio hasta aislar el efecto de la campaña.','I would leave pricing alone until we isolate the campaign effect.'),
    b('Compararía primero instalaciones orgánicas. La campaña nueva aportó el 65 % de la variante.','Compare organic installs first. The new campaign drove 65% of variant installs.')],
  'startup-labhouse-ai-engineer':[
    b('Devuelvo un identificador de edición al aceptar la petición. Si se repite, el cliente recupera el estado del mismo trabajo.','Return an edit ID on acceptance. A retry retrieves the status of the same job.'),
    b('No reintento un cobro ambiguo sin reconciliar el trabajo previo.','No retry on an ambiguous charge before reconciling the previous job.'),
    b('Persisto usuario, clave de operación y estado en cola bajo una restricción de unicidad.','Persist the user, operation key and queued status under a uniqueness constraint.')],
  'startup-labhouse-lead-product':[
    b('Probaría una sección de resúmenes recientes en inicio. Compararía el retorno a siete días con el 22,5 % actual.','Test recent summaries on the home screen and compare seven-day return against today’s 22.5%.'),
    b('Dejo fuera las carpetas y etiquetas hasta observar cómo buscan.','Skip folders and tags until we observe retrieval behaviour.'),
    b('Aún no construiría un buscador. Primero probaría si basta con recuperar el último resumen.','Defer search. First see if resurfacing the last summary is enough.')],
  'startup-pillar-ai-engineer':[
    b('Etiqueto importes, fechas y evidencia en las 20 facturas. Separo las seis ambiguas y comparo errores por campo.','Label amounts, dates and evidence on 20 invoices. Separate the six ambiguous cases and compare field errors.'),
    b('Mantengo revisión humana para totales discrepantes.','Keep human review for conflicting totals.'),
    b('Un total incorrecto aceptado sin revisión. Bloquearía la exportación si la cita contradice el importe.','An incorrect total accepted without review. Block export if the citation contradicts the amount.')],
  'startup-pillar-performance-marketing':[
    b('B consigue cinco ventas a 180 € cada una. Probaría el mismo argumento en vídeo y en una comparativa de costes.','B delivered five sales at €180 each. Test its pitch as a video and a cost comparison.'),
    b('No ampliaría presupuesto con solo cinco ventas.','I would not scale spend on only five sales.'),
    b('Pausaría C. Con 220 contactos y cuatro demos no cerró ninguna venta.','Pause C. Its 220 leads and four demos produced zero sales.')],
  'startup-pillar-graduate-sales-spain':[
    b('Preguntaría cómo consolidan cuatro obras, qué retrasos causa la hoja y quién aprueba un cambio.','Ask how they consolidate four sites, what delays the sheet causes and who approves a change.'),
    b('Dejo el precio para después de cuantificar el coste actual.','Discuss price after quantifying the current cost.'),
    b('Si el equipo no identifica ningún retraso ni necesita consolidar costes, cerraría la oportunidad.','Close the opportunity if the team has no delays or need to consolidate costs.')],
  'startup-pillar-customer-success-es':[
    b('Revisaría los dos tickets de permisos y reproduciría el alta de un proyecto con el rol afectado.','Review both permission tickets and reproduce project creation with the affected role.'),
    b('Aplazo la formación general hasta descartar un bloqueo técnico.','Defer broad training until we rule out a technical blocker.'),
    b('Si un rol válido sigue sin poder registrar costes, escalo con los pasos y el error reproducible.','Escalate with reproduction steps if an authorised role still cannot log costs.')],
  'startup-lexroom-product-manager':[
    b('Priorizaría las fuentes españolas, solicitadas por nueve despachos. Mostraría la fecha de cada fuente y mediría consultas verificadas.','Prioritise Spanish sources requested by nine firms. Show source dates and measure verified searches.'),
    b('Aplazo las integraciones de documentos.','Defer document integrations.'),
    b('Dejaría Word fuera de la beta. Solo cuatro despachos lo piden y exportar no mejora la fiabilidad.','Leave Word out of beta. Only four firms requested it and exporting will not improve reliability.')],
  'startup-lexroom-sales-graduate':[
    b('Pediría un ejemplo de búsqueda reciente, tiempo invertido, fuentes, revisión y criterio de compra antes de preparar la demo.','Ask about a recent search, time spent, sources, review and buying criteria before preparing the demo.'),
    b('No enviaría una comparativa genérica de funciones.','Skip a generic feature comparison.'),
    b('Invitaría a quien revisa los escritos junto con la abogada que pidió información.','Invite the person reviewing drafts alongside the lawyer who requested information.')],
  'startup-lexroom-sales-enablement':[
    b('Dedicaría cinco minutos a una llamada, quince a practicar por parejas y diez a comparar preguntas y resultados.','Spend five minutes on a call, fifteen in pairs and ten comparing questions and outcomes.'),
    b('Dejo fuera la negociación de precios.','Leave price negotiation out.'),
    b('Escucharía si preguntan por el flujo actual antes de presentar la herramienta. Hoy ocurre en dos de veinte llamadas.','Listen for questions about the current workflow before the pitch. It happens in two of twenty calls today.')],
  'startup-codeway-product-manager':[
    b('Probaría el texto “Guardar en este dispositivo” si describe el comportamiento real. La tasa actual desde vista previa es del 37,2 %.','Test “Save to this device” if accurate. The current save rate from preview is 37.2%.'),
    b('Mantendría el editor sin cambios durante la prueba.','Keep the editor unchanged during the test.'),
    b('Registraría el evento de guardado con variante, resultado y duración, sin incluir la imagen.','Record save variant, result and duration without collecting the image.')],
  'startup-codeway-product-designer':[
    b('Dibujé tres estados para comparar el original, ajustar la mejora y guardar una copia con el pulgar.','Sketched three states to compare the original, adjust the enhancement and save a copy with one thumb.'),
    b('Aplacé los ajustes avanzados por canal.','Deferred advanced per-channel controls.'),
    b('Comprobaría si cinco personas pueden volver al original con texto grande y una sola mano.','Check whether five people can restore the original one-handed with large text.')],
  'startup-abacum-product-manager':[
    b('Empezaría por las seis horas de conciliación. Compararía versiones con una definición acordada de margen.','Start with six hours of reconciliation. Compare versions using an agreed margin definition.'),
    b('Dejo las dos horas de aprobaciones para otra prueba.','Leave the two hours of approvals for a separate test.'),
    b('No automatizaría la unión hasta que ambos equipos validen las definiciones.','Avoid automating the join until both teams validate the definitions.')],
  'startup-abacum-forward-deployed':[
    b('Comparo escenarios de cero, cuatro y ocho contrataciones con los doce meses agregados. El piloto muestra el coste y el umbral de ingresos.','Compare zero, four and eight hires using twelve aggregated months. Show cost and the revenue threshold.'),
    b('Excluí datos personales de nóminas.','Excluded individual payroll data.'),
    b('Pediría al equipo financiero que cambie el coste por persona y reproduzca el resultado en su propia hoja.','Ask finance to change cost per hire and reproduce the result in its own sheet.')],
  'startup-trebellar-senior-engineer':[
    b('Guardo una huella por fichero y versiones por planta e instante. Repetir un fichero no altera el histórico.','Store a file fingerprint and versions by floor and time. Replaying a file leaves history unchanged.'),
    b('La primera versión solo admite lotes semanales.','First version accepts weekly batches only.'),
    b('No usaría el nombre del archivo. Calculo una huella del contenido y conservo la versión corregida.','Never rely on the filename. Hash the contents and preserve the corrected version.')],
  'startup-tebi-account-manager':[
    b('Ensayaría un pedido por caja y un cambio de menú con la dueña a las 16 h. El viernes revisaría errores antes del desayuno.','Rehearse one order per till and a menu change with the owner at 4 pm. Check errors before Friday breakfast.'),
    b('Aplazaría la fidelización hasta estabilizar los cobros.','Defer loyalty features until payments are stable.'),
    b('El jueves probaría cocina, cancelación y cierre de caja con el menú real del viernes.','On Thursday test kitchen routing, cancellation and till close using Friday’s menu.')],
  'startup-amenitiz-senior-product':[
    b('De 61 hoteles con habitaciones solo 29 publican. Probaría guardar el progreso al fallar una foto.','Only 29 of 61 hotels with rooms publish. Test saving progress when a photo upload fails.'),
    b('No cambiaría la captación hasta medir la publicación.','Keep acquisition unchanged until publication is measured.'),
    b('Llamaría a un hotel que añadió habitaciones y se quedó bloqueado al subir fotos.','Call a hotel that added rooms but got stuck uploading photos.')],
  'startup-manychat-growth-pm':[
    b('Probaría una plantilla editable al conectar Instagram. Mediría la primera respuesta por cuenta conectada frente al 11,4 % actual.','Offer an editable template after Instagram connection. Measure first replies per connected account against 11.4% today.'),
    b('Aplazaría la creación de una biblioteca de plantillas.','Defer a full template library.'),
    b('Compararía cuentas por encima y por debajo de mil seguidores, separando conexión de publicación.','Compare accounts above and below a thousand followers, separating connection from publishing.')]
};
export const startupFields={
  'startup-labhouse-ai-engineer':{codeSteps:b('Repite la misma edición tras cortar la red y cuenta los cobros.','Replay the same edit after a network drop and count charges.')},
  'startup-pillar-ai-engineer':{codeSteps:b('Compara las dos fechas y los totales con las etiquetas de referencia.','Compare both dates and totals to the reference labels.')},
  'startup-abacum-forward-deployed':{codeSteps:b('Modifica el coste unitario y compara los tres escenarios.','Change unit cost and compare all three scenarios.')},
  'startup-trebellar-senior-engineer':{codeSteps:b('Carga el CSV dos veces y después corrige una fila.','Import the CSV twice, then correct one row.')},
  'startup-pillar-performance-marketing':{
    gtmAudience:b('Responsables de costes de obra.','Construction cost managers.'),
    gtmChannel:b('Dos piezas para Meta con 450 € cada una.','Two Meta creatives at €450 each.'),
    gtmMetric:b('Coste por venta frente a los 180 € de B.','Cost per sale against B’s €180.')},
  'startup-pillar-graduate-sales-spain':{
    gtmAudience:b('La persona que consolida los costes de Mármol Norte.','The person consolidating costs at Mármol Norte.'),
    gtmMessage:b('¿Cómo cuadráis el gasto de vuestras cuatro obras cada viernes?','How do you reconcile spending across four sites each Friday?'),
    gtmMetric:b('Reunión con quien aprueba el presupuesto.','Meeting with the budget owner.')},
  'startup-lexroom-sales-graduate':{
    gtmAudience:b('Equipo de investigación del despacho.','The firm’s research team.'),
    gtmMessage:b('¿Podemos usar una consulta reciente para comparar cómo verificáis las fuentes?','Could we use a recent query to compare how you verify sources?'),
    gtmMetric:b('Un caso de prueba acordado antes de la llamada.','One agreed test case before the call.')},
  'startup-lexroom-sales-enablement':{
    gtmAudience:b('Seis comerciales nuevos.','Six new sales reps.'),
    gtmMessage:b('¿Qué pasos sigue hoy el despacho para verificar una cita?','How does the firm verify a citation today?'),
    gtmMetric:b('Preguntar por el flujo actual en al menos 12 de las próximas 20 llamadas.','Ask about current workflows on 12 of the next 20 calls.')}
};
