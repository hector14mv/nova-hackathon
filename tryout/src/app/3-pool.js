// Scoring criteria, and a pool of fictional submissions so the leaderboard shows what 100 applicants look like.
// Every person here is invented. Their scores are prepared examples, marked as such on screen.
const CLARITY=b('Lo explica con claridad','Explains it clearly');
const critOf=c=>[...(c?.guide?.rubric?.length?c.guide.rubric.map(r=>r.what):c?.look||[]).slice(0,4),CLARITY];
const POOL={
// one entry per criterion of the AI Product Manager challenge: [text in the work, why, tip] for low, mid, high
parts:[
 [[[b('La voz reduce las ausencias en conjunto, un 20 % menos.','Voice cuts missed visits overall, about 20% fewer.'),b('El piloto funciona: hay menos ausencias con voz.','The pilot works: fewer missed visits with voice.')],b('Usa la media global, que esconde que las primeras visitas empeoran.','Uses the overall average, which hides that first visits got worse.')],
  [[b('En total las ausencias bajan de 56 a 44, sobre todo en seguimientos.','Overall missed visits fall from 56 to 44, mostly in follow-ups.'),b('La voz parece mejor de media; miraría las primeras visitas aparte.','Voice looks better on average; I would look at first visits separately.')],b('Ve que la mejora está en seguimientos, pero no cuantifica las primeras visitas.','Sees the gain is in follow-ups but does not size first visits.')],
  [[b('Por tipo de visita: en seguimiento las ausencias bajan de 32 a 18; en primera visita suben de 24 a 26.','By visit type: follow-up misses fall from 32 to 18; first visits rise from 24 to 26.'),b('La voz ayuda en seguimientos (16 % → 9 %) pero no en primeras visitas (12 % → 13 %).','Voice helps follow-ups (16% → 9%) but not first visits (12% → 13%).')],b('Separa seguimientos y primeras visitas y cita las dos cifras.','Separates follow-ups from first visits and cites both figures.')]],
 [[[b('Recepción debería poder asumirlo.','The front desk should cope.'),b('No veo problemas operativos.','I see no operational issues.')],b('No tiene en cuenta las derivaciones adicionales.','Does not account for the extra handoffs.')],
  [[b('Con voz hay más derivaciones, así que recepción tendrá más trabajo.','Voice brings more handoffs, so the front desk gets busier.'),b('Hay más traspasos a personas, y eso tiene un coste.','There are more transfers to people, and that has a cost.')],b('Menciona más derivaciones pero no calcula la carga.','Mentions more handoffs but does not size the workload.')],
  [[b('La voz añade 42 derivaciones: a 6 minutos cada una son 4,2 horas de recepción.','Voice adds 42 handoffs: at 6 minutes each that is 4.2 hours of front desk time.'),b('Las derivaciones pasan de 20 a 62; son 252 minutos más para recepción.','Handoffs go from 20 to 62; that is 252 extra minutes for the front desk.')],b('Convierte las 42 derivaciones extra en minutos de recepción.','Turns the 42 extra handoffs into front desk minutes.')]],
 [[[b('Lo ampliaría a todas las clínicas el lunes.','I would roll it out to every clinic on Monday.'),b('Ampliar ya a todo el mundo.','Expand to everyone now.')],b('Recomienda ampliar sin prueba ni límites.','Recommends a full rollout with no test or limits.')],
  [[b('Seguiría probando unas semanas más antes de decidir.','I would keep testing for a few more weeks before deciding.'),b('Haría un piloto más grande.','I would run a bigger pilot.')],b('Pide más pruebas, pero sin grupo de control ni regla de parada.','Asks for more testing, but with no control group or stop rule.')],
  [[b('Dos semanas, la mitad de los seguimientos al azar con voz, y parar si las derivaciones superan la capacidad diaria.','Two weeks, a random half of follow-ups on voice, and stop if handoffs pass daily capacity.'),b('Prueba aleatoria solo en seguimientos, con una regla de parada en 30 derivaciones al día.','A randomised test on follow-ups only, with a stop rule at 30 handoffs a day.')],b('Propone una prueba aleatoria con una regla de parada clara.','Proposes a randomised test with a clear stop rule.')]],
 [[[b('Creo que en general quizá parece que podría funcionar, depende.','I think overall it maybe seems like it could work, it depends.')],b('Cuesta encontrar la decisión; todo está matizado.','The decision is hard to find; everything is hedged.')],
  [[b('Después de mirarlo todo, creo que sí.','After looking at everything, I think yes.')],b('Se lee bien, pero la recomendación llega tarde.','Readable, but the recommendation comes late.')],
  [[b('Recomendación:','Recommendation:')],b('Recomendación clara al principio, breve y concreta.','Clear recommendation up front, short and specific.')]]
],
tips:[b('Separa los resultados por tipo de visita antes de hacer la media: la media puede esconder un grupo que empeora.','Split results by visit type before averaging: the average can hide a group that gets worse.'),
 b('Traduce los efectos operativos a tiempo o coste, por ejemplo derivaciones × minutos.','Translate side effects into time or cost, for example handoffs × minutes.'),
 b('Propón una prueba acotada: quién la recibe, cuánto dura y qué te haría parar.','Propose a bounded test: who gets it, for how long, and what would make you stop.'),
 b('Empieza con tu decisión en una frase y luego da las dos cifras que la apoyan.','Start with your decision in one sentence, then give the two figures that back it.')],
heads:[[b('Ampliar el piloto a todas las clínicas','Roll the pilot out everywhere'),b('Sí, la voz funciona','Yes, voice works')],
 [b('Más pruebas antes de decidir','More testing before deciding'),b('Un piloto más largo','A longer pilot'),b('Sí, pero con cuidado','Yes, but carefully')],
 [b('Solo seguimientos, con una prueba aleatoria','Follow-ups only, with a randomised test'),b('Seguimientos sí, primeras visitas no','Follow-ups yes, first visits no'),b('Ampliar con un límite diario','Expand with a daily cap')]],
cuts:[b('El coste por cita recuperada; no tengo datos de facturación.','Cost per recovered visit; there is no billing data.'),b('Un modelo de previsión. Con cuatro filas no tiene sentido.','A forecasting model. With four rows it makes no sense.'),b('La tasa de respuesta: puede subir sin que venga nadie más.','Answer rate: it can rise without anyone else showing up.'),b('',''),b('Diseñar un guion nuevo para el agente.','Writing a new agent script.')],
// hand-made scores for the four example people: points per criterion
seed:{'07':[9,7,9,8],'12':[5,10,4,8],'19':[3,5,8,7],'24':[6,4,7,6]}
};
const band=p=>p<5?0:p<8?1:2;
(()=>{
 const c=SEED.roles.bcn;if(!c)return;
 let x=20261213;const rnd=()=>(x=(x*1103515245+12345)%2147483648)/2147483648,pick=a=>a[Math.floor(rnd()*a.length)];
 const sc=pts=>{const why=pts.map((p,i)=>POOL.parts[i][band(p)][1]),lo=pts.indexOf(Math.min(...pts)),hi=pts.indexOf(Math.max(...pts)),cr=critOf(c);
  return{k:'demo',pts,why,sum:b(`Lo más fuerte: ${cr[hi].es.toLowerCase()}. Lo más flojo: ${cr[lo].es.toLowerCase()}.`,`Strongest: ${cr[hi].en.toLowerCase()}. Weakest: ${cr[lo].en.toLowerCase()}.`),tip:POOL.tips[lo],total:scoreTotal(pts)}};
 for(const id in SEED.subs){const s=SEED.subs[id];if(s.role==='bcn'&&POOL.seed[s.n])s.score=sc(POOL.seed[s.n])}
 const taken=new Set(Object.values(SEED.subs).filter(s=>s.role==='bcn').map(s=>+s.n));
 for(let n=1;n<=100;n++){
  if(taken.has(n))continue;
  const q=2+rnd()*6,pts=[0,1,2,3].map(()=>Math.max(1,Math.min(10,Math.round(q+(rnd()-.5)*3)))),bd=pts.map(band);
  const line=i=>pick(POOL.parts[i][bd[i]][0]),body=[line(0),line(1),line(2)].filter(v=>v.en),lead=pick(POOL.parts[3][bd[3]][0]);
  const built=bd[3]==2?b(`${lead.es} ${body.map(v=>v.es).join(' ')}`,`${lead.en} ${body.map(v=>v.en).join(' ')}`):b(`${body.map(v=>v.es).join(' ')} ${lead.es}`,`${body.map(v=>v.en).join(' ')} ${lead.en}`);
  const done=rnd()>.12,ans=b(`${body[0]?.es||''} ${bd[2]?line(2).es:''}`.trim(),`${body[0]?.en||''} ${bd[2]?line(2).en:''}`.trim());
  const id='bcn-'+String(n).padStart(2,'0');
  SEED.subs[id]={id,role:'bcn',n:String(n).padStart(2,'0'),seed:1,pool:1,own:1,ex:0,st:0,at:T0-(0.2+rnd()*5.6)*DAY,msgs:[],
   head:pick(POOL.heads[Math.round((bd[0]+bd[2])/2)]),built,cut:pick(POOL.cuts),qa:[[c.qs[0],done?ans:b('','')]],score:sc(pts)};
 }
})();
