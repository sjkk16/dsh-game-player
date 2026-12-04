/**
 * The screen and input model-facing tools.
 *
 * Every tool returns a plain JSON value; rendered content is derived from that
 * value, so the session log can rebuild exactly what the model saw. Images
 * travel as `image` content blocks carrying a durable attachment reference,
 * never as base64 text.
 *
 * Schemas use the enforced raw JSON Schema subset: only `type`, `oneOf`,
 * `properties`, `required` (an array of names), `additionalProperties`,
 * `items`, `enum`, `const`, and the annotations. `required: true` on a property
 * is NOT part of that subset.
 *
 * @module @local/dsh-game-player/tools
 */
import { INPUT_ACTIONS, validateBudget, validateBalanced } from './keys.js'
import { selectCapture, targetSchema, regionSchema, assertClient } from './geometry.js'

/** Explicit captures keep their old 3% change gate without a watcher setting. */
const SCREEN_CHANGE_THRESHOLD = 0.03

/** The largest number of stepped actions one call may carry. */
export const MAX_ACTIONS = 12

/** Media types the screenshot tool may produce. */
const MEDIA_TYPES = ['image/jpeg', 'image/png']

/**
 * Describe one action in plain words for the tool receipt.
 * @param {Record<string, any>} action - the normalized action.
 * @returns {string} the human summary.
 */
function describeAction(action) {
  switch (action.kind) {
    case 'wait': return `Wait ${action.durationMs} ms`
    case 'move':
      return `moved the pointer to (${action.x}, ${action.y})`
    case 'click':
      return `clicked ${action.button ?? 'left'}${action.count > 1 ? ` ${action.count} times` : ''}${action.x === undefined ? '' : ` at (${action.x}, ${action.y})`}`
    case 'down':
      return `pressed ${action.button ?? 'left'} down`
    case 'up':
      return `released ${action.button ?? 'left'}`
    case 'scroll':
      return `scrolled ${action.amount > 0 ? 'up' : 'down'} ${Math.abs(action.amount)} units`
    case 'key':
      return `pressed ${action.keys.join('+')}`
    case 'keydown':
      return `held down ${action.keys.join('+')}`
    case 'keyup':
      return `released ${action.keys.join('+')}`
    case 'hold':
      return `held ${action.keys.join('+')} for ${action.holdMs} ms`
    case 'type':
      return `typed ${JSON.stringify(action.text.length > 40 ? `${action.text.slice(0, 40)}…` : action.text)}`
    case 'drag':
      return `dragged ${action.button ?? 'left'} from (${action.fromX}, ${action.fromY}) to (${action.x}, ${action.y})`
    default:
      return action.kind
  }
}

/**
 * Build the `game_screen` tool. `attach` is injected by the plugin so the tool
 * body never touches the attachment store directly.
 * @param {{
 *   options: Record<string, any>,
 *   capture: (request: Record<string, any>, signal?: AbortSignal) => Promise<Record<string, any>>,
 *   attach: (frame: Record<string, any>) => Promise<Record<string, any>>,
 * }} deps
 * @returns {Record<string, any>} a ToolDefinition.
 */
export function screenTool({ options, capture, attach, imageDemand, windows, timings, bookmarks }) {
  return {
    name: 'game_screen',
    description:
      'Capture the screen (by default the bound window client area) and return it with its geometry. Capture again after acting; the game changes between calls. '
      + 'Image to screen pixels: screenX + round(imageX * screenWidth / width), screenY + round(imageY * screenHeight / height). The cursor is in screen pixels. '
      + 'If nothing meaningful changed since the previous capture, the image is omitted unless force is true.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        target: targetSchema,
        region: regionSchema,
        bookmark: { type:'string', description:'Named region of the bound game; mutually exclusive with region and monitor targets.' },
        monitor: { type: 'string', enum: ['primary', 'virtual'] },
        maxWidth: { type: 'integer', description: '320 to 2560; default from settings.' },
        quality: { type: 'integer', description: 'JPEG quality 20 to 95; default from settings.' },
        force: { type: 'boolean', description: 'Return the image even if unchanged.' },
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['width', 'height', 'screenWidth', 'screenHeight', 'screenX', 'screenY', 'scale', 'diff', 'changed', 'attached', 'cursorX', 'cursorY'],
        properties: {
          width: { type: 'integer' },
          height: { type: 'integer' },
          screenWidth: { type: 'integer' },
          screenHeight: { type: 'integer' },
          screenX: { type: 'integer' },
          screenY: { type: 'integer' },
          scale: { type: 'number' },
          diff: { type: 'number' },
          changed: { type: 'boolean' },
          attached: { type: 'boolean' },
          cursorX: { type: 'integer' },
          cursorY: { type: 'integer' },
          foreground: { type: 'string' },
          warning: { type: 'string' },
          image: {
            type: 'object',
            additionalProperties: false,
            required: ['attachmentId', 'mediaType', 'bytes', 'width', 'height'],
            properties: {
              attachmentId: { type: 'string' },
              mediaType: { type: 'string', enum: MEDIA_TYPES },
              bytes: { type: 'integer' },
              width: { type: 'integer' },
              height: { type: 'integer' },
              name: { type: 'string' },
            },
          },
        },
      },
      render: (_args, value) => {
        const lines = [
          `<screen>${value.width}x${value.height} px capture of ${value.screenWidth}x${value.screenHeight} px capture area at (${value.screenX}, ${value.screenY}) (scale ${value.scale})</screen>`,
          `<cursor>${value.cursorX}, ${value.cursorY} in screen pixels</cursor>`,
          value.attached
            ? `<change>diff ${value.diff}</change>`
            : `<change>no meaningful change since the previous capture (diff ${value.diff})</change>`,
        ]
        if (value.foreground) lines.push(`<foreground>${value.foreground}</foreground>`)
        if (value.warning) lines.push(`<warning>${value.warning}</warning>`)
        const blocks = [{ type: 'text', text: lines.join('\n') }]
        if (value.image) {
          blocks.push({
            type: 'image',
            attachment: {
              attachmentId: value.image.attachmentId,
              mediaType: value.image.mediaType,
              bytes: value.image.bytes,
              width: value.image.width,
              height: value.image.height,
              ...(value.image.name === undefined ? {} : { name: value.image.name }),
            },
          })
        }
        return blocks
      },
      presentationMeta: (_args, value) => ({ width: value.width, height: value.height, attached: value.attached }),
    },
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      const started=performance.now()
      const maxWidth = args.maxWidth ?? options.maxWidth
      if (!Number.isInteger(maxWidth) || maxWidth < 320 || maxWidth > 2560) {
        throw new Error('maxWidth must be an integer between 320 and 2560.')
      }
      const quality = args.quality ?? options.jpegQuality
      if (!Number.isInteger(quality) || quality < 20 || quality > 95) {
        throw new Error('quality must be an integer between 20 and 95.')
      }
      const named=args.bookmark!==undefined
      if(named && (typeof args.bookmark!=='string'||!args.bookmark.trim()||args.region!==undefined||args.monitor!==undefined||(args.target!==undefined&&args.target!=='window')))throw Error('Bookmark requires a bound window without a region or monitor target.')
      const target = selectCapture(named?{...args,target:'window'}:args, options, windows?.bound(exec.agent) ?? false)
      const agentId = String(exec.agent?.id ?? 'anonymous')
      const demand = imageDemand?.current(agentId)
      try {
      const signal=target.target==='window'?AbortSignal.any([exec.signal,windows.lease(exec.agent)].filter(Boolean)):exec.signal
      const info = target.target === 'window' ? assertClient(await windows.current(exec.agent, signal,named)) : undefined
      const windowId=info?.windowId
      if(named){target.region=await bookmarks.resolve(info.gameKey,args.bookmark,info.client);target.bookmarkClient={width:info.client.width,height:info.client.height};signal.throwIfAborted()}
      const frame = await capture({ maxWidth, quality, ...target, windowId, consumerId: `screen:${agentId}`, skipUnchanged:true, forceImage:args.force===true||Boolean(demand) }, signal)
      signal?.throwIfAborted()
      for (const field of ['width','height','screenWidth','screenHeight','screenX','screenY']) {
        if (!Number.isSafeInteger(frame[field]) || (!field.endsWith('X') && !field.endsWith('Y') && frame[field] <= 0)) throw new Error(`Invalid capture geometry: ${field}.`)
      }
      if (!Number.isFinite(frame.scale) || frame.scale <= 0 || Math.abs(frame.scale - frame.width / frame.screenWidth) > 0.000001) throw new Error('Invalid capture scale.')


      // A negative diff means this was the first capture of the helper's
      // lifetime; treat that as a change so the model always gets one image.
      const known = typeof frame.diff === 'number' && frame.diff >= 0
      const changed = !known || frame.diff >= SCREEN_CHANGE_THRESHOLD
      const returnImage = args.force === true || Boolean(demand) || changed

      const value = {
        width: frame.width,
        height: frame.height,
        screenWidth: frame.screenWidth,
        screenHeight: frame.screenHeight,
        screenX: frame.screenX,
        screenY: frame.screenY,
        scale: frame.scale,
        diff: known ? frame.diff : 1,
        changed,
        attached: false,
        cursorX: frame.cursor?.x ?? 0,
        cursorY: frame.cursor?.y ?? 0,
      }
      if (typeof frame.foreground === 'string' && frame.foreground !== '') value.foreground = frame.foreground
      if (frame.black === true) {
        value.warning =
          'The capture is nearly uniform. The game may be exclusive fullscreen or showing protected content; '
          + 'switch it to borderless windowed mode so the desktop can be captured.'
      }
      if (returnImage) {
        const attachedAt=performance.now()
        value.image = await attach(frame)
        timings?.record('attachmentMs',performance.now()-attachedAt)
        if (signal?.aborted) throw Object.assign(new Error('Screen capture canceled before delivery.'), { code: 'ABORTED' })
        value.attached = true
        if (demand) imageDemand?.consume(agentId, demand)
      }
      return value
      } catch(error) { imageDemand?.ensure(agentId); throw error } finally { timings?.record('screenTotalMs',performance.now()-started) }
    },
  }
}

/**
 * Build the `game_input` tool.
 * @param {{
 *   options: Record<string, any>,
 *   send: (request: Record<string, any>, signal?: AbortSignal) => Promise<Record<string, any>>,
 *   normalize: (action: Record<string, any>, maxHoldMs: number) => Record<string, any>,
 * }} deps
 * @returns {Record<string, any>} a ToolDefinition.
 */
export function inputTool({ options, send, normalize, macros }) {
  return {
    name: 'game_input',
    description:
      'Drive the physical mouse and keyboard. Give one action as `kind` plus its fields (same meaning as in `actions` items), or an ordered `actions` list for drags, holds and chords combined with pointer moves. '
      + 'Coordinates are physical screen pixels as reported by game_screen, or client pixels with coordinateSpace client. '
      + 'key/click/drag/hold release what they pressed before returning; down/keydown persist across calls for at most maxHoldMs, release with up/keyup. A keys array is one simultaneous chord. '
      + 'Requires a bound, focused window (game_window bind). Run a saved template with macro + exact revision. Success means Windows accepted the events, not that the game reacted.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        macro: { type: 'string', description: 'Saved template name instead of kind/actions; needs revision.' },
        revision: { type: 'string', description: 'Exact saved template revision.' },
        repeat: { type: 'integer', description: '1 to 20 runs, at most 120 steps in total.' },
        coordinateSpace: { type: 'string', enum: ['screen', 'client'] },
        durationMs: { type: 'integer', description: 'wait length, 0 to 60000 ms.' },
        kind: { type: 'string', enum: [...INPUT_ACTIONS] },
        actions: {
          type: 'array',
          description: `At most ${MAX_ACTIONS} steps, run in order.`,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['kind'],
            properties: {
              kind: { type: 'string', enum: [...INPUT_ACTIONS] },
              x: { type: 'integer', description: 'Target x; drag end.' },
              y: { type: 'integer', description: 'Target y; drag end.' },
              button: { type: 'string', enum: ['left', 'right', 'middle'], description: 'Defaults to left.' },
              count: { type: 'integer', description: 'Clicks, 1 to 5.' },
              keys: { type: 'array', items: { type: 'string' }, description: 'Key names, e.g. ["ctrl","s"].' },
              text: { type: 'string', description: 'Literal text to type.' },
              amount: { type: 'integer', description: 'Scroll units; 120 per notch, positive is up.' },
              durationMs: { type: 'integer' },
              holdMs: { type: 'integer', description: 'hold length in ms.' },
              fromX: { type: 'integer', description: 'Drag start x.' },
              fromY: { type: 'integer', description: 'Drag start y.' },
              steps: { type: 'integer', description: 'Drag samples, 2 to 60, default 12.' },
            },
          },
        },
        x: { type: 'integer' },
        y: { type: 'integer' },
        button: { type: 'string', enum: ['left', 'right', 'middle'] },
        count: { type: 'integer' },
        keys: { type: 'array', items: { type: 'string' } },
        text: { type: 'string' },
        amount: { type: 'integer' },
        holdMs: { type: 'integer' },
        fromX: { type: 'integer' },
        fromY: { type: 'integer' },
        steps: { type: 'integer' },
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['ok', 'actions', 'cursorX', 'cursorY'],
        properties: {
          ok: { type: 'boolean' },
          actions: { type: 'array', items: { type: 'string' } },
          cursorX: { type: 'integer' },
          cursorY: { type: 'integer' },
          heldKeys: { type: 'array', items: { type: 'string' } },
          heldButtons: { type: 'array', items: { type: 'string' } },
          // Backward-compatible receipt field; new executions never set it.
          dryRun: { type: 'boolean' },
        },
      },
      render: (_args, value) => {
        const lines = value.actions.map((entry) => `- ${entry}`)
        lines.push(`<cursor>${value.cursorX}, ${value.cursorY}</cursor>`)
        // Older conversation receipts must not be mistaken for real input.
        if (value.dryRun === true) lines.push('<note>Dry run: nothing was injected.</note>')
        if (Array.isArray(value.heldKeys) && value.heldKeys.length > 0) {
          lines.push(`<held-keys>${value.heldKeys.join(', ')} are still down; release them with keyup if that was not intended.</held-keys>`)
        }
        if (Array.isArray(value.heldButtons) && value.heldButtons.length > 0) {
          lines.push(`<held-buttons>${value.heldButtons.join(', ')} are still down; release them with up.</held-buttons>`)
        }
        return [{ type: 'text', text: lines.join('\n') }]
      },
    },
    isConcurrencySafe: () => false,
    async execute(args, exec) {
      const sources=['kind','actions','macro'].filter(k=>args[k]!==undefined).length
      if(!sources)throw new Error('Supply `kind`, `actions`, or `macro`.')
      if(sources!==1)throw new Error('Supply either kind or actions or macro, not both or multiple sources.')
      if(args.coordinateSpace!==undefined&&!['screen','client'].includes(args.coordinateSpace))throw new Error('Invalid coordinateSpace.')
      let raw,referenceSize
      if(args.macro!==undefined){
        if(typeof args.revision!=='string'||args.coordinateSpace!==undefined)throw new Error('Macro requires revision and uses fixed client coordinates.')
        const saved=await macros.get(args.macro)
        if(exec.signal?.aborted)throw new Error('Template read canceled.')
        if(saved.revision!==args.revision)throw new Error('Template revision mismatch.')
        raw=saved.actions;referenceSize=saved.referenceSize
      }else{
        if(args.revision!==undefined)throw new Error('revision is only valid with macro.')
        raw=args.actions!==undefined?args.actions:[args]
      }
      if(!Array.isArray(raw)||!raw.length)throw new Error('actions must not be empty.')
      if(raw.length>MAX_ACTIONS)throw new Error('At most 12 actions may run in one call.')
      const actions=raw.map(a=>normalize(a,options.maxHoldMs))
      const repeat=args.repeat??1, standalone=args.macro!==undefined||repeat>1
      validateBudget(actions,options.helperTimeoutMs??15000,repeat)
      if(standalone)validateBalanced(actions,options.maxHoldMs)
      const summary = actions.map(describeAction)

      if (exec.signal?.aborted) throw new Error('Input call canceled.')
      const result = await send({ op: 'input', actions, maxHoldMs: options.maxHoldMs, repeat, standalone, referenceSize, coordinateSpace:args.macro!==undefined?'client':(args.coordinateSpace??'screen') }, exec.signal, exec.agent)
      return {
        ok: true,
        actions: summary,
        cursorX: result.cursor?.x ?? 0,
        cursorY: result.cursor?.y ?? 0,
        heldKeys: Array.isArray(result.heldKeys) ? result.heldKeys : [],
        heldButtons: Array.isArray(result.heldButtons) ? result.heldButtons : [],
      }
    },
  }
}

