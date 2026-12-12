// Optional macOS authoring tool. The regular build only reads the checked-in clips.
// Uses local voices and the same original illustrations as the portfolio. No network access.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright-core';
import {completedCases} from '../src/app/3-completed.js';
import {startupRoles} from '../src/app/1-startups.js';
import {projectArt} from '../src/app/5-portfolio-art.js';
import {projectKinds,projectColors} from '../src/app/3-portfolio.js';

const temp=mkdtempSync(join(tmpdir(),'tryout-clips-'));
const run=(tool,args)=>execFileSync(tool,args,{cwd:temp,encoding:'utf8'});
const chrome=await chromium.launch({channel:'chrome'});
const page=await chrome.newPage({viewport:{width:896,height:504}});
const paper=readFileSync(new URL('../src/portfolio-paper.css',import.meta.url),'utf8');
try{
  for(const sample of completedCases)for(const lang of ['es','en']){
    const c=startupRoles.find(x=>x.id===sample.role);
    const art=projectArt(c.kind,projectColors[projectKinds.indexOf(c.kind)]);
    const scenes=[];
    for(const [i,[heading,line]] of sample.steps.entries()){
      run('say',['-v',lang==='es'?'Mónica':'Samantha','-r','158','-o',i+'.aiff',line[lang]]);
      const duration=Number(run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',i+'.aiff']))+.45;
      await page.setContent(`<!doctype html><meta charset="utf-8"><style>${paper}
        *{box-sizing:border-box}body{margin:0;background:#f7f8ff;color:#152348;font-family:Arial,sans-serif}
        header,main,footer{position:absolute;left:46px;right:46px;display:flex;align-items:center;justify-content:space-between}
        header{top:29px;font-size:19px;font-weight:600;letter-spacing:-.4px}
        header b{color:#304bc9;font-size:24px}header span{font-size:17px;color:#4b5977}
        main{top:92px;bottom:79px;gap:30px}
        section{flex:1}h1{font-size:${(heading[lang]||heading).length>12?47:63}px;letter-spacing:-2.3px;line-height:1.04;margin:0 0 25px}
        p{font-size:24px;letter-spacing:-.3px;line-height:1.31;margin:0;color:#354464}
        .portfolio{width:292px;height:304px;overflow:hidden;border-radius:20px;position:relative}
        .portfolio .projectArt{width:100%;height:100%}.portfolio .projectArt svg{position:absolute;width:420px;left:-64px}
        footer{bottom:51px;gap:7px}footer i{flex:1;border-radius:4px;height:7px;background:#d9def3}footer .done{background:#3653d8}
      </style><header><b>Tryout</b>${c.co}<span>${lang==='es'?'Caso ficticio · Voz sintética':'Fictional example · Synthetic voice'} · 0${i+1} / 03</span></header>
      <main><section><h1>${heading[lang]||heading}</h1><p>${line[lang]}</p></section><div class="portfolio">${art}</div></main>
      <footer>${sample.steps.map((_,j)=>`<i class="${j<=i?'done':''}"></i>`).join('')}</footer>`);
      if(!await page.evaluate(()=>document.querySelector('section').offsetHeight<=document.querySelector('main').offsetHeight))
        throw Error('Slide does not fit '+sample.key+' '+lang+' '+i);
      await page.screenshot({path:join(temp,i+'.png')});
      scenes.push({duration,i});
    }
    const outfile=fileURLToPath(new URL('../src/case-media/'+sample.key+'-'+lang+'.mp4',import.meta.url));
    const args=scenes.flatMap(({duration,i})=>['-loop','1','-framerate','8','-t',String(duration),'-i',i+'.png','-i',i+'.aiff']);
    const filters=scenes.map(({duration,i})=>`[${2*i}:v]format=yuv420p,setpts=PTS-STARTPTS[v${i}];[${2*i+1}:a]apad,atrim=duration=${duration},asetpts=PTS-STARTPTS[a${i}]`).join(';');
    run('ffmpeg',['-hide_banner','-loglevel','error','-y',...args,'-filter_complex',filters+';[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[outv][outa]','-map','[outv]','-map','[outa]','-c:v','libx264','-preset','fast','-crf','25','-r','8','-c:a','aac','-b:a','40k','-ac','1','-ar','24000','-movflags','+faststart',outfile]);
    console.log(sample.key,lang,Math.round(readFileSync(outfile).length/1024)+' KB');
  }
}finally{await chrome.close()}
