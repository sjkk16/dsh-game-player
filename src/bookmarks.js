import { lstat, readFile, open, rename, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { normalizeRegion, regionSchema, assertClient } from './geometry.js'
import { ensureStorageDirectory } from './storage-directory.js'

function nameOf(value) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 64 || /[\x00-\x1f\x7f]/.test(value)) throw Error('Invalid bookmark name (1–64 characters).')
  return value.trim()
}
function sizeOf({width,height}) {
  if (![width,height].every(n => Number.isSafeInteger(n) && n > 0 && n <= 2147483647)) throw Error('Invalid client size.')
  return { width, height }
}
function checked(region,size) {
  const r=normalizeRegion(region)
  if (!r || r.x+r.width>size.width || r.y+r.height>size.height) throw Error('Bookmark outside client area.')
  return r
}
export function scaleBookmark(item,client) {
  const a=sizeOf(item.referenceSize), b=sizeOf(client), r=checked(item.region,a)
  if(BigInt(a.width)*BigInt(b.height)!==BigInt(a.height)*BigInt(b.width)) throw Error('Aspect ratio changed; select the bookmark area again.')
  const x=n=>Math.round(n*b.width/a.width), y=n=>Math.round(n*b.height/a.height)
  return checked({x:x(r.x),y:y(r.y),width:x(r.x+r.width)-x(r.x),height:y(r.y+r.height)-y(r.y)},b)
}
export class BookmarkStore {
  constructor(directory){this.directory=directory}
  file(key){if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key))throw Error('Game identity unavailable.');return join(this.directory,key+'.json')}
  async list(key){const file=this.file(key);try {
    const st=await lstat(file);if(!st.isFile()||st.isSymbolicLink()||st.size>131072)throw Error('Invalid bookmark store.')
    const doc=JSON.parse(await readFile(file,'utf8'));if(doc.version!==1||!Array.isArray(doc.items)||doc.items.length>128)throw Error('Invalid bookmark store format.')
    const names=new Set();for(const i of doc.items){if(nameOf(i.name)!==i.name||names.has(i.name)||typeof i.revision!=='string'||!/^[0-9a-f-]{36}$/.test(i.revision))throw Error('Invalid saved bookmark.');names.add(i.name);checked(i.region,sizeOf(i.referenceSize))}return doc.items
  } catch(e){if(e.code==='ENOENT')return [];throw e}}
  async resolve(key,name,client){const item=(await this.list(key)).find(i=>i.name===nameOf(name));if(!item)throw Error('Bookmark not found.');return scaleBookmark(item,client)}
  async change(key,args,client,signal){const file=this.file(key),name=nameOf(args.name);await ensureStorageDirectory(this.directory)
    const lock=await open(file+'.lock','wx',0o600).catch(e=>{if(e.code==='EEXIST')throw Error('Bookmark store busy; retry.');throw e});let tmp
    try { const items=await this.list(key), n=items.findIndex(i=>i.name===name),old=items[n];let result
      if(args.action==='create'){if(old||args.expectedRevision!==undefined)throw Error('Bookmark already exists or revision conflict.');if(items.length>=128)throw Error('Bookmark limit reached.');result={name,referenceSize:sizeOf(client),region:checked(args.region,client),revision:randomUUID()};items.push(result)}
      else {if(!old||args.expectedRevision!==old.revision)throw Error('Bookmark revision conflict; list bookmarks again.');if(args.action==='delete'){items.splice(n,1);result={name,deleted:true}}
        else if(args.action==='update'||args.action==='rename'){const next=args.action==='rename'?nameOf(args.newName):name;if(items.some((i,j)=>j!==n&&i.name===next))throw Error('Bookmark already exists.');result={...old,name:next,...(args.action==='update'?{referenceSize:sizeOf(client),region:checked(args.region,client)}:{}),revision:randomUUID()};items[n]=result}else throw Error('Invalid bookmark action.')}
      tmp=file+'.'+randomUUID()+'.tmp';const h=await open(tmp,'wx',0o600);try{await h.writeFile(JSON.stringify({version:1,items}));await h.sync()}finally{await h.close()};signal?.throwIfAborted();await rename(tmp,file);tmp=null;return result
    }finally{if(tmp)await unlink(tmp).catch(()=>{});await lock.close();await unlink(file+'.lock')}
  }
}
const sizeSchema={type:'object',additionalProperties:false,required:['width','height'],properties:{width:{type:'integer'},height:{type:'integer'}}}
const bookmarkFields={name:{type:'string'},region:regionSchema,referenceSize:sizeSchema,revision:{type:'string'}}
const itemSchema={type:'object',additionalProperties:false,required:Object.keys(bookmarkFields),properties:bookmarkFields}
export function bookmarkTool({store,windows,pick}) {
  return {name:'game_bookmark',description:'Manage named screenshot regions for this explicitly bound game. list/create/update/rename/delete, or pick to open a local drag-and-name dialog. Coordinates are physical client pixels. List first for revision before updating, renaming or deleting. Never sends game input.',parameters:{type:'object',additionalProperties:false,required:['action'],properties:{action:{type:'string',enum:['list','create','update','rename','delete','pick']},name:{type:'string'},region:regionSchema,newName:{type:'string'},expectedRevision:{type:'string'}}},output:{schema:{type:'object',additionalProperties:false,properties:{items:{type:'array',items:itemSchema},...bookmarkFields,deleted:{type:'boolean'},canceled:{type:'boolean'}}},render:(_a,v)=>[{type:'text',text:JSON.stringify(v)}]},isConcurrencySafe:()=>false,
    async execute(args,exec){const signal=AbortSignal.any([exec.signal,windows.lease(exec.agent)].filter(Boolean));const info=await windows.current(exec.agent,signal,true);signal.throwIfAborted();if(!info.valid||!info.gameKey)throw Error('Game identity unavailable.')
      if(args.action==='list'){const items=await store.list(info.gameKey);signal.throwIfAborted();return {items}}
      if(args.action==='pick'&&args.expectedRevision!==undefined)nameOf(args.name)
      if(args.action==='pick'){assertClient(info);const value=await pick(info,signal);if(value.canceled)return {canceled:true};const now=await windows.current(exec.agent,signal,true);if(now.gameKey!==info.gameKey||now.windowId!==info.windowId||JSON.stringify(now.client)!==JSON.stringify(info.client))throw Error('Window changed during region selection.');args={...value, action:args.expectedRevision?'update':'create',...(args.expectedRevision?{name:args.name,expectedRevision:args.expectedRevision}:{})}}
      return store.change(info.gameKey,args,info.client,signal)
    }}
}
