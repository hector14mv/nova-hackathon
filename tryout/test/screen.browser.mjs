import assert from 'node:assert/strict';

// Two distinct halves expose accidental mirroring. Chrome supplies fake camera and microphone.
export async function checkScreenRecording(page){
  await page.evaluate(()=>{
    navigator.mediaDevices.getDisplayMedia=async()=>{
      const screen=document.createElement('canvas');
      screen.width=640;screen.height=360;
      const ctx=screen.getContext('2d');
      ctx.fillStyle='red';ctx.fillRect(0,0,320,360);
      ctx.fillStyle='blue';ctx.fillRect(320,0,320,360);
      window.screenTrack=screen.captureStream(24).getVideoTracks()[0];
      return new MediaStream([window.screenTrack]);
    };
  });
  const button='[data-pitch=screen]';
  await page.click(button);
  await page.waitForSelector('#capture-start:enabled');
  await page.click('#capture-cancel');
  assert.equal(await page.evaluate(()=>window.screenTrack.readyState),'ended');
  await page.click(button);
  await page.selectOption('#capture-position','topLeft');
  await page.click('#capture-start');
  await page.waitForTimeout(1100);
  await page.evaluate(()=>{
    window.devices=document.querySelector('.capture video').srcObject.getTracks();
    window.screenTrack.stop();
    window.screenTrack.dispatchEvent(new Event('ended'));
  });
  await page.waitForSelector('[data-pitch=send]:enabled');
  assert.ok(await page.evaluate(()=>window.devices.every(t=>t.readyState==='ended')));
  const [left,right,camera]=await page.locator('#me .pitch video').evaluate(async video=>{
    video.muted=true;
    await video.play();
    await new Promise(resolve=>video.requestVideoFrameCallback(resolve));
    const canvas=document.createElement('canvas');
    canvas.width=1280;canvas.height=720;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(video,0,0);
    const pixel=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
    return [pixel(320,360),pixel(960,360),pixel(120,120)];
  });
  assert.ok(left[0]>220&&right[2]>220&&camera[1]>60,JSON.stringify({left,right,camera}));
  const clip=await page.getAttribute('#me .pitch video','src');
  await page.evaluate(()=>{
    navigator.mediaDevices.getDisplayMedia=async()=>{throw new DOMException('Cancelled','NotAllowedError')};
  });
  await page.click(button);
  await page.click('#capture-cancel');
  assert.equal(await page.getAttribute('#me .pitch video','src'),clip);
  assert.ok(await page.isEnabled('[data-pitch=send]'));
}
