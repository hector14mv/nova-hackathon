// Scoring criteria, and a pool of fictional submissions so the leaderboard shows what 100 applicants look like.
// Every person here is invented. Their scores are prepared examples, marked as such on screen.
const POOL={
// one entry per product criterion (problem, priority, metric, smallest test, risks): [text in the work, why, tip] for low, mid, high
parts:[
 [[[b('La voz reduce las ausencias en conjunto, un 20 % menos.','Voice cuts missed visits overall, about 20% fewer.'),b('El piloto funciona: hay menos ausencias con voz.','The pilot works: fewer missed visits with voice.')],b('Usa la media global, que esconde que las primeras visitas empeoran.','Uses the overall average, which hides that first visits got worse.')],
  [[b('En total las ausencias bajan de 56 a 44, sobre todo en seguimientos.','Overall missed visits fall from 56 to 44, mostly in follow-ups.'),b('La voz parece mejor de media; miraría las primeras visitas aparte.','Voice looks better on average; I would look at first visits separately.')],b('Ve que la mejora está en seguimientos, pero no cuantifica las primeras visitas.','Sees the gain is in follow-ups but does not size first visits.')],
  [[b('Por tipo de visita: en seguimiento las ausencias bajan de 32 a 18; en primera visita suben de 24 a 26.','By visit type: follow-up misses fall from 32 to 18; first visits rise from 24 to 26.'),b('La voz ayuda en seguimientos (16 % → 9 %) pero no en primeras visitas (12 % → 13 %).','Voice helps follow-ups (16% → 9%) but not first visits (12% → 13%).')],b('Separa seguimientos y primeras visitas y cita las dos cifras.','Separates follow-ups from first visits and cites both figures.')]],
 [[[b('Lo haría todo a la vez: voz para todas las visitas y todas las clínicas.','I would do it all at once: voice for every visit and every clinic.'),b('Todo es importante, así que lo lanzaría todo.','Everything matters, so I would launch everything.')],b('No elige qué va primero ni qué espera.','Does not choose what goes first or what waits.')],
  [[b('Empezaría por la voz y vería después el resto.','I would start with voice and look at the rest later.'),b('Primero lo más fácil, luego lo demás.','The easy part first, then the rest.')],b('Da un orden, pero no dice qué espera ni por qué.','Gives an order, but does not say what waits or why.')],
  [[b('Recomendación: primero los seguimientos, donde la voz funciona; las primeras visitas esperan hasta tener más datos.','Recommendation: follow-ups first, where voice works; first visits wait until there is more data.'),b('Recomendación: voz solo en seguimientos ahora; las primeras visitas, después.','Recommendation: voice for follow-ups only now; first visits later.')],b('Elige qué va primero y dice qué espera y por qué.','Picks what goes first and says what waits and why.')]],
 [[[b('Veremos si la gente está contenta.','We will see if people are happy.'),b('',''),],b('No da ninguna cifra para saber si funcionó.','Gives no number to tell whether it worked.')],
  [[b('Mediría las ausencias.','I would track missed visits.'),b('Miraría si bajan las ausencias.','I would watch whether missed visits fall.')],b('Nombra qué medir, pero sin objetivo.','Names what to measure, but with no target.')],
  [[b('Éxito: ausencias en seguimientos por debajo del 10 % sin pasar de 30 derivaciones al día.','Success: follow-up misses under 10% without passing 30 handoffs a day.'),b('Una cifra decide: ausencias en seguimientos del 16 % al 10 % o menos.','One number decides: follow-up misses from 16% to 10% or less.')],b('Fija una cifra concreta que dice si funcionó.','Sets one concrete number that says whether it worked.')]],
 [[[b('Lo ampliaría a todas las clínicas el lunes.','I would roll it out to every clinic on Monday.'),b('Ampliar ya a todo el mundo.','Expand to everyone now.')],b('Recomienda ampliar sin prueba ni límites.','Recommends a full rollout with no test or limits.')],
  [[b('Seguiría probando unas semanas más antes de decidir.','I would keep testing for a few more weeks before deciding.'),b('Haría un piloto más grande.','I would run a bigger pilot.')],b('Pide más pruebas, pero sin grupo de control ni regla de parada.','Asks for more testing, but with no control group or stop rule.')],
  [[b('Dos semanas, la mitad de los seguimientos al azar con voz, y parar si las derivaciones superan la capacidad diaria.','Two weeks, a random half of follow-ups on voice, and stop if handoffs pass daily capacity.'),b('Prueba aleatoria solo en seguimientos, con una regla de parada en 30 derivaciones al día.','A randomised test on follow-ups only, with a stop rule at 30 handoffs a day.')],b('Propone una prueba aleatoria con una regla de parada clara.','Proposes a randomised test with a clear stop rule.')]],
 [[[b('Recepción debería poder asumirlo.','The front desk should cope.'),b('No veo problemas operativos.','I see no operational issues.')],b('No tiene en cuenta las derivaciones adicionales.','Does not account for the extra handoffs.')],
  [[b('Con voz hay más derivaciones, así que recepción tendrá más trabajo.','Voice brings more handoffs, so the front desk gets busier.'),b('Hay más traspasos a personas, y eso tiene un coste.','There are more transfers to people, and that has a cost.')],b('Menciona más derivaciones pero no calcula la carga.','Mentions more handoffs but does not size the workload.')],
  [[b('La voz añade 42 derivaciones: a 6 minutos cada una son 4,2 horas de recepción.','Voice adds 42 handoffs: at 6 minutes each that is 4.2 hours of front desk time.'),b('Las derivaciones pasan de 20 a 62; son 252 minutos más para recepción.','Handoffs go from 20 to 62; that is 252 extra minutes for the front desk.')],b('Convierte las 42 derivaciones extra en minutos de recepción.','Turns the 42 extra handoffs into front desk minutes.')]]
],
tips:[b('Separa los resultados por tipo de visita antes de hacer la media: la media puede esconder un grupo que empeora.','Split results by visit type before averaging: the average can hide a group that gets worse.'),
 b('Di qué haces primero y qué dejas para después, y por qué.','Say what you do first and what waits, and why.'),
 b('Elige una cifra con un objetivo, por ejemplo «del 16 % al 10 %».','Pick one number with a target, for example "from 16% to 10%".'),
 b('Propón una prueba acotada: quién la recibe, cuánto dura y qué te haría parar.','Propose a bounded test: who gets it, for how long, and what would make you stop.'),
 b('Traduce los efectos operativos a tiempo o coste, por ejemplo derivaciones × minutos.','Translate side effects into time or cost, for example handoffs × minutes.')],
heads:[[b('Ampliar el piloto a todas las clínicas','Roll the pilot out everywhere'),b('Sí, la voz funciona','Yes, voice works')],
 [b('Más pruebas antes de decidir','More testing before deciding'),b('Un piloto más largo','A longer pilot'),b('Sí, pero con cuidado','Yes, but carefully')],
 [b('Solo seguimientos, con una prueba aleatoria','Follow-ups only, with a randomised test'),b('Seguimientos sí, primeras visitas no','Follow-ups yes, first visits no'),b('Ampliar con un límite diario','Expand with a daily cap')]],
cuts:[b('El coste por cita recuperada; no tengo datos de facturación.','Cost per recovered visit; there is no billing data.'),b('Un modelo de previsión. Con cuatro filas no tiene sentido.','A forecasting model. With four rows it makes no sense.'),b('La tasa de respuesta: puede subir sin que venga nadie más.','Answer rate: it can rise without anyone else showing up.'),b('',''),b('Diseñar un guion nuevo para el agente.','Writing a new agent script.')],
// hand-made scores for the four example people: points per criterion
seed:{'07':[9,8,7,9,7],'12':[5,6,6,4,10],'19':[3,6,7,8,5],'24':[6,5,4,7,4]}
};
const band=p=>p<5?0:p<8?1:2;
(()=>{
 const c=SEED.roles.bcn;if(!c)return;
 let x=20261213;const rnd=()=>(x=(x*1103515245+12345)%2147483648)/2147483648,pick=a=>a[Math.floor(rnd()*a.length)];
 const cr=critOf(c),nm=(i,l)=>critParts(cr[i][l]||cr[i])[0].toLowerCase();
 const sc=(pts,q)=>{const why=pts.map((p,i)=>POOL.parts[i][band(p)][1]),lo=pts.indexOf(Math.min(...pts)),hi=pts.indexOf(Math.max(...pts));
  return{k:'demo',pts,why,q,sum:b(`Lo más fuerte: ${nm(hi,'es')}. Lo más flojo: ${nm(lo,'es')}.`,`Strongest: ${nm(hi,'en')}. Weakest: ${nm(lo,'en')}.`),tip:POOL.tips[lo],total:scoreTotal(pts)}};
 const txt=(s,l)=>[s.head,s.built,s.cut,...s.qa.map(a=>a[1])].map(v=>v?.[l]??v??'').join('\n');
 for(const id in SEED.subs){const s=SEED.subs[id];if(s.role==='bcn'&&POOL.seed[s.n])s.score=sc(POOL.seed[s.n],cr.map(k=>b(quoteFor(k.es,txt(s,'es')),quoteFor(k.en,txt(s,'en')))))}
 const taken=new Set(Object.values(SEED.subs).filter(s=>s.role==='bcn').map(s=>+s.n));
 for(let n=1;n<=100;n++){
  if(taken.has(n))continue;
  const q=2+rnd()*6,pts=cr.map(()=>Math.max(1,Math.min(10,Math.round(q+(rnd()-.5)*3)))),bd=pts.map(band);
  const lines=cr.map((_,i)=>pick(POOL.parts[i][bd[i]][0])),lead=lines[1],body=[lines[0],lines[2],lines[3],lines[4]].filter(v=>v.en);
  const join=l=>(bd[1]==2?[lead,...body]:[...body,lead]).filter(v=>v[l]).map(v=>v[l]).join(' ');
  const built=b(join('es'),join('en'));
  const done=rnd()>.12,ans=b(`${lines[0].es} ${bd[3]?lines[3].es:''}`.trim(),`${lines[0].en} ${bd[3]?lines[3].en:''}`.trim());
  const id='bcn-'+String(n).padStart(2,'0');
  SEED.subs[id]={id,role:'bcn',n:String(n).padStart(2,'0'),seed:1,pool:1,own:1,ex:0,st:0,at:T0-(0.2+rnd()*5.6)*DAY,msgs:[],
   head:pick(POOL.heads[Math.round((bd[0]+bd[3])/2)]),built,cut:pick(POOL.cuts),qa:[[c.qs[0],done?ans:b('','')]],score:sc(pts,lines)};
 }
})();
