import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {PwshBridge} from '../src/pwsh-bridge.js'
import {createWindowController} from '../src/windows.js'
import {BookmarkStore,bookmarkTool} from '../src/bookmarks.js'
const dir=await mkdtemp(join(tmpdir(),'dsh-bookmark-test-')),bridge=new PwshBridge(),effects=[]
const ctx={effect(fn){effects.push(fn())}},agent={id:'fixture',ctx},exec={agent,signal:AbortSignal.timeout(30000)}
// Binding cleanup is stubbed: this test starts the real read-only process only.
const windows=createWindowController({ctx,bridge:{request:bridge.request.bind(bridge),releaseAll:async()=>true},ownerId:()=>1,imageDemand:{clear(){},mark(){}}})
const store=new BookmarkStore(dir),tool=bookmarkTool({store,windows}),call=args=>tool.execute(args,exec)
const child=spawn('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',resolve('tests/bookmark-windows.fixture.ps1')],{windowsHide:true,stdio:['pipe','pipe','pipe']})
const closed=once(child,'close'),lines=createInterface({input:child.stdout});let stderr='';child.stderr.on('data',d=>stderr+=d)
try {
  const [line]=await Promise.race([once(lines,'line',{signal:exec.signal}),closed.then(()=>{throw Error('Fixture exited: '+stderr)})]);const [a,b]=JSON.parse(line)
  await windows.bind(agent,a);const first=await windows.current(agent,exec.signal,true);assert.equal(first.focused,false)
  const region={x:8,y:9,width:64,height:40};await call({action:'create',name:'Map',region})
  await windows.bind(agent,b);const second=await windows.current(agent,exec.signal,true);assert.match(first.gameKey,/^[a-f0-9]{64}$/);assert.notEqual(first.gameKey,second.gameKey)
  assert.deepEqual((await call({action:'list'})).items,[]);await call({action:'create',name:'Map',region:{...region,x:32}})
  await windows.unbind(agent);await assert.rejects(call({action:'list'}));await windows.bind(agent,a);assert.deepEqual((await call({action:'list'})).items[0].region,region)
  assert.deepEqual(await new BookmarkStore(dir).resolve(first.gameKey,'Map',first.client),region)
  console.log('Two real top-level windows: same title/process, different classes; verified binding isolation, same-name records, rebind and disk reload. No capture or input.')
}finally{lines.close();child.stdin.end('\n');await closed;await bridge.close();for(const dispose of effects.reverse())await dispose?.();await rm(dir,{recursive:true})}
