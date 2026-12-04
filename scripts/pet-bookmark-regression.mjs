import assert from 'node:assert/strict'
import {mkdtemp,rm,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {BookmarkStore,bookmarkTool,scaleBookmark} from '../src/bookmarks.js'
import {screenTool} from '../src/tools.js'
import {OverlayPreferences} from '../src/overlay-preferences.js'
import {OverlayManagement} from '../src/overlay-management.js'
import {ModelLibrary} from '../src/model-library.js'
import {compilePersona,validatePersona} from '../src/persona.js'
import {createSettingsHarness,collect} from './settings-fixture.mjs'

const dir=await mkdtemp(join(tmpdir(),'dsh-pet-bookmarks-'))
try {
  const a='a'.repeat(64),b='b'.repeat(64),region={x:20,y:12,width:40,height:24},client={x:-100,y:8,width:200,height:100}
  let info={valid:true,focused:true,windowId:'A',client,gameKey:a},current=new AbortController(),picker=()=>({region,name:'Map'})
  const windows={bound:()=>true,lease:()=>current.signal,current:async()=>info},store=new BookmarkStore(dir),exec={agent:{id:'test'},signal:new AbortController().signal}
  const tool=bookmarkTool({store,windows,pick:async(...args)=>picker(...args)}),call=args=>tool.execute(args,exec)
  const initial=await call({action:'pick'});await assert.rejects(call({action:'create',name:'Map',region}),/already exists/)
  const updated=await call({action:'update',name:'Map',expectedRevision:initial.revision,region})
  await assert.rejects(call({action:'delete',name:'Map',expectedRevision:initial.revision}),/revision conflict/)
  const renamed=await call({action:'rename',name:'Map',newName:'HUD',expectedRevision:updated.revision});assert.equal(renamed.name,'HUD')
  assert.deepEqual(await new BookmarkStore(dir).resolve(a,'HUD',client),region)
  assert.deepEqual(scaleBookmark(renamed,{width:400,height:200}),{x:40,y:24,width:80,height:48});assert.throws(()=>scaleBookmark(renamed,{width:401,height:200}),/Aspect ratio/)
  picker=()=>{info={...info,gameKey:b,windowId:'B'};return {name:'late',region}};await assert.rejects(call({action:'pick'}),/changed/);assert.deepEqual(await store.list(b),[])
  let captured=0,attached=0;const screen=screenTool({options:{maxWidth:1280,jpegQuality:60,monitor:'primary'},windows,bookmarks:store,capture:async args=>{captured++;assert.deepEqual(args.region,region);assert.equal(args.target,'window');assert.equal(args.windowId,'A');assert.deepEqual(args.bookmarkClient,{width:200,height:100});return {width:40,height:24,screenWidth:40,screenHeight:24,screenX:-80,screenY:20,scale:1,diff:1}},attach:async()=>{attached++;return {attachmentId:'qa'}}})
  await assert.rejects(screen.execute({bookmark:'HUD'},exec),/not found/);info={...info,gameKey:a,windowId:'A'}
  for(const overrides of [{region},{target:'primary'},{monitor:'virtual'}])await assert.rejects(screen.execute({bookmark:'HUD',...overrides},exec))
  for(const override of [{focused:false},{minimized:true},{gameKey:undefined}]){const prev=info;info={...info,...override};await assert.rejects(screen.execute({bookmark:'HUD'},exec));info=prev}
  assert.equal(captured,0);assert.equal((await screen.execute({bookmark:'HUD'},exec)).screenX,-80);assert.equal(attached,1)
  picker=()=>{current.abort();return {region,name:'late'}};await assert.rejects(call({action:'pick'}));assert.equal((await store.list(a)).length,1);current=new AbortController();await call({action:'delete',name:'HUD',expectedRevision:renamed.revision});assert.deepEqual(await store.list(a),[])

  const storePath=join(dir,'overlay.json'),prefs=new OverlayPreferences(storePath);await prefs.ready
  const generation=randomUUID(),items=[{id:'motion-64',key:a,group:'touch',name:'touch_special',enabled:true},{id:'motion-65',key:b,group:'special',name:'wedding',enabled:true}]
  const mgr=Object.assign(Object.create(OverlayManagement.prototype),{store:prefs,library:{active:()=>a},motions:{snapshot:()=>({motionCatalog:{generation,items}})},signal:()=>exec.signal})
  await mgr.command({type:'favoriteMotion',catalogGeneration:generation,motionId:'motion-65',revision:0,favorite:true});const reopened=new OverlayPreferences(storePath);await reopened.ready;assert.deepEqual(reopened.value.motionFavorites,{[a]:[b]});assert.equal(reopened.value.motionFavorites[b],undefined)
  const h=createSettingsHarness();try{const props={manager:h.manager,state:h.state,t:h.props.t,value:{...h.state.value,activeModelId:a,preferences:reopened.value,motionCatalog:{generation,items},enabled:true,capabilities:{motions:true,motionPreview:true}}};const render=()=>h.render('MotionControls',props),rows=()=>collect(render(),n=>n.type==='button'&&n.props.key==='play');assert.equal(rows().length,2);collect(render(),n=>n.props?.type==='checkbox')[0].props.onChange({target:{checked:true}});assert.equal(rows().length,1);assert.match(rows()[0].children.join(''),/wedding/);collect(render(),n=>n.props?.type==='search')[0].props.onChange({target:{value:'SPECIAL'}});rows()[0].props.onClick();assert.equal(h.calls.at(-1)[1].motionId,'motion-65')}finally{h.close()}

  const manual=randomUUID(),linked=randomUUID(),persona={enabled:true,activeId:manual,profiles:[{id:manual,name:'Manual',prompt:'Manual.'},{id:linked,name:'Linked',prompt:'Linked.'}],followPet:true,petLinks:{[a]:linked}}
  assert.match(compilePersona(persona,a),/Linked./);assert.match(compilePersona(persona,b),/Manual./);assert.match(compilePersona({...persona,followPet:false},a),/Manual./);assert.equal(compilePersona({...persona,enabled:false},a),'');assert.equal(compilePersona({...persona,activeId:null},b),'')
  const without=validatePersona({...persona,profiles:persona.profiles.slice(0,1)});assert.match(compilePersona(without,a),/Manual./);assert.deepEqual(without.petLinks,{})
  const m={requireEnabled(){},motions:{active:null},committedModelId:b,cancelGeneration:0,store:{refresh:async()=>{},value:{}},overlay:{},signal:s=>s,applyPreferences:async()=>{throw Error('Model failed')},onPersonaSelection:()=>{m.calls=(m.calls??0)+1}}
  const library={manager:m,requireAlive(){},checkEpoch(){},active:()=>b,ready:Promise.resolve(),refresh:async()=>{},lockIndex:async()=>()=>{},read:async()=>({revision:1,items:[{id:a}]}),source:()=>'qa'}
  await assert.rejects(ModelLibrary.prototype.select.call(library,{modelId:a,libraryRevision:1,revision:0},exec.signal),/Model failed/);assert.equal(m.committedModelId,b);assert.equal(m.calls,undefined)
  m.applyPreferences=async()=>{};await ModelLibrary.prototype.select.call(library,{modelId:a,libraryRevision:1,revision:0},exec.signal);assert.equal(m.committedModelId,a);assert.equal(m.calls,1)
  assert.ok(!(await readFile(store.file(a),'utf8')).includes('attachment'));console.log('Pet/bookmark regression passed: picker/AI conflicts, fail-closed captures, scaling, persistent favorites, search and commit-only persona selection.')
}finally{await rm(dir,{recursive:true,force:true})}
