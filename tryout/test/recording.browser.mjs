// The video a candidate records must be the one the company plays, byte by byte. Chrome supplies a fake camera and microphone.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createTryoutServer } from '../dev.mjs';

const server=createTryoutServer({env:{TRYOUT_AGENT:'off'}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const errors=[];
const open=async hash=>{
  const page=await (await browser.newContext({viewport:{width:1366,height:768}})).newPage();
  page.setDefaultTimeout(9000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+hash);
  return page;
};
// Size, fingerprint, length, picture and sound of the clip behind a player.
async function clip(page,selector){
  await page.waitForFunction(s=>{const v=document.querySelector(s);return v?.readyState>=2&&Number.isFinite(v.duration)&&!v.seeking&&v.currentTime===0},selector);
  const {bytes,...info}=await page.locator(selector).evaluate(async v=>{
    const data=await (await fetch(v.src)).arrayBuffer();
    const sound=await new AudioContext().decodeAudioData(data.slice(0));
    await v.play();
    await new Promise(resolve=>setTimeout(resolve,400));
    v.pause();
    return {bytes:Array.from(new Uint8Array(data)),seconds:v.duration,width:v.videoWidth,played:v.currentTime,
      loud:Math.max(...Array.from({length:sound.numberOfChannels},(_,i)=>sound.getChannelData(i).reduce((a,x)=>Math.max(a,Math.abs(x)),0)))};
  });
  assert.ok(info.width>0&&info.played>0&&info.seconds>1,JSON.stringify(info));
  assert.ok(info.loud>0.01,'the recording must carry sound');
  return {...info,size:bytes.length,hash:createHash('sha256').update(Buffer.from(bytes)).digest('hex')};
}
async function record(page,button,seconds=2){
  await page.click(button);
  await page.click('#capture-start:enabled');
  await page.waitForTimeout(seconds*1000);
  await page.click('#capture-stop');
  await page.waitForSelector('dialog.capture',{state:'detached'});
}
const fakeScreen=page=>page.evaluate(()=>{
  navigator.mediaDevices.getDisplayMedia=async()=>{
    const screen=document.createElement('canvas');
    screen.width=1280;screen.height=720;
    screen.getContext('2d').fillRect(0,0,1280,720);
    return screen.captureStream(24);
  };
});
try{
  for(const way of ['camera','screen']){
    const page=await open('#demo'),action=k=>'[data-pitch="'+k+'"]:visible';
    for(const k of ['generate','publish','sample','start'])await page.click(action(k));
    await page.waitForSelector(action(way));
    if(way==='screen')await fakeScreen(page);
    await record(page,action(way));
    await page.waitForSelector(action('send')+':enabled');
    const first=await clip(page,'#me .pitch video');
    // Another take replaces the first one.
    await record(page,action(way),3);
    await page.waitForSelector(action('send')+':enabled');
    const mine=await clip(page,'#me .pitch video');
    assert.notEqual(mine.hash,first.hash);
    const asked=[];
    page.on('dialog',d=>{asked.push(d.type());d.dismiss()});
    await page.evaluate(()=>{location.reload()});
    await page.waitForTimeout(400);
    assert.deepEqual(asked,['beforeunload'],'an accidental reload must ask first');
    await page.click(action('send'));await page.click(action('review'));
    const received=await clip(page,'#co .stage video');
    assert.equal(received.hash,mine.hash,'the company must receive the same recording');
    console.log('Guided demo,',way+':',Math.round(received.seconds*10)/10+' s,',received.size,'bytes,',received.hash.slice(0,12),'in both views');
    await page.context().close();
  }

  // The regular platforms, in two tabs of the same browser.
  const me=await open('#candidate');
  await me.fill('#role-query','Prosper AI');
  await me.click('[data-a=pick][data-v=bcn]');
  await me.click('[data-a=start]');
  await me.click('[data-join=sampleCV]');await me.click('[data-join=continue]');
  await me.click('[data-key=hMusic]');await me.click('[data-join=save]');await me.click('[data-join=close]');
  await me.click('[data-a=start]');await me.click('[data-join=simulate]');await me.click('[data-join=close]');
  await me.click('[data-a=start]');await me.click('#visitStep1');
  await me.click('#ex');await me.click('#submit:enabled');
  await record(me,'[data-a=record]:not([data-v=Screen])');
  const mine=await clip(me,'#me .stage video');
  for(;;){
    await me.waitForSelector('#next,.receipt');
    if(await me.locator('.receipt').count())break;
    if(await me.locator('#next:enabled').count())await me.click('#next');else await me.click('#sim');
    await me.waitForTimeout(150);
  }
  const co=await me.context().newPage();
  co.setDefaultTimeout(9000);co.on('pageerror',e=>errors.push(e.message));
  await co.goto(base+'#company');
  const own=await me.evaluate(()=>'bcn-'+JSON.parse(localStorage['tryout-me']).id);
  for(const visit of ['first visit','after a reload']){
    await co.click('#s'+own);
    assert.equal((await clip(co,'#co .stage video')).hash,mine.hash,'the company must receive the same recording, '+visit);
    await co.reload();
  }
  assert.deepEqual(errors,[]);
  console.log('Passed recorded video → submission → company player, with picture, sound and length, in the demo and in both platforms');
}finally{await browser.close();server.close();server.closeAllConnections()}
