// Explicit local QA: renders only the imported model in an isolated WebView.
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {mkdtemp,cp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {idleHarness,neutral} from './idle-render-harness.mjs'
const h=await idleHarness('.qa/feature-motion-native')
try {
  await h.load({sourcePath:resolve('../cat/jinshi_2'),entry:'jinshi_2.model3.json'})
  const {motions,modelToken}=await h.call({kind:'get-motions'})
  assert.equal(motions.length,66);assert.equal((await h.call({kind:'metrics'})).motions,0)
  await h.step('before-motion',0,neutral)
  const previews=[]
  for(const name of ['wedding','touch_special','idle']){
    const item=motions.find(i=>i.name===name);assert.ok(item)
    try {const result=await h.call({kind:'play-motion',token:modelToken,motionId:item.id,ticket:randomUUID()});assert.ok(result.durationMs>0&&result.durationMs<=10000);previews.push({name,durationMs:result.durationMs});await h.call({kind:'stop-motion',reason:'stopped'})}
    catch(error){const row=(await h.call({kind:'get-motions'})).motions.find(i=>i.id===item.id);assert.equal(row.enabled,false);assert.ok(row.error);previews.push({name,error:row.error})}
  }
  assert.ok(previews.every(item=>item.durationMs>0),JSON.stringify(previews))
  const temp=await mkdtemp(join(tmpdir(),'dsh-motion-source-'))
  try {
    await cp(resolve('../cat/jinshi_2'),temp,{recursive:true});await writeFile(join(temp,'motions/wedding.motion3.json'),'{bad json')
    await h.load({sourcePath:temp,entry:'jinshi_2.model3.json'});const next=await h.call({kind:'get-motions'}),bad=next.motions.find(i=>i.name==='wedding');assert.equal(bad.pending,true)
    await assert.rejects(h.call({kind:'play-motion',token:modelToken,motionId:bad.id,ticket:randomUUID()}),/generation/)
    await h.step('before-invalid-motion',0,neutral);await assert.rejects(h.call({kind:'play-motion',token:next.modelToken,motionId:bad.id,ticket:randomUUID()}));const row=(await h.call({kind:'get-motions'})).motions.find(i=>i.id===bad.id);assert.ok(row.error);assert.equal(row.enabled,false)
    const retry=next.motions.find(i=>i.name==='touch_special'),ticket=randomUUID();const playing=h.call({kind:'play-motion',token:next.modelToken,motionId:retry.id,ticket}).then(()=>true,()=>false)
    await h.call({kind:'stop-motion',ticket,reason:'stopped'});await playing;await h.load({sourcePath:resolve('../cat/jinshi_2'),entry:'jinshi_2.model3.json'});assert.equal((await h.call({kind:'metrics'})).motions,0)
    console.log(JSON.stringify({count:motions.length,initialLoaded:0,previews,invalidRow:row.error,oldTokenRejected:true,newModelLoadedMotions:0}))
  }finally{await rm(temp,{recursive:true,force:true})}
}finally{await h.close()}
