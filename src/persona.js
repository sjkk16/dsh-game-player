/** Fixed conversation personas; no model calls, memory, desktop or input effects. */
export const PERSONA_LIMITS = Object.freeze({ name: 80, prompt: 8000 })
export const PERSONA_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const emptyPersona = () => ({ enabled: false, activeId: null, profiles: [] })

const invalid = message => Object.assign(new TypeError('Invalid persona: ' + message), { code: 'invalid_persona' })
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)

/** Validate and detach the entire persisted value. Never partially apply a corrupt card. */
export function validatePersona(value) {
  if (!object(value) || typeof value.enabled !== 'boolean' || !Array.isArray(value.profiles)) throw invalid('expected enabled, activeId and profiles')
  if (value.activeId !== null && (typeof value.activeId !== 'string' || !PERSONA_UUID.test(value.activeId))) throw invalid('invalid activeId')
  const ids = new Set()
  const profiles = value.profiles.map(profile => {
    if (!object(profile) || typeof profile.id !== 'string' || !PERSONA_UUID.test(profile.id) || ids.has(profile.id.toLowerCase())) throw invalid('invalid or duplicate profile id')
    if (typeof profile.name !== 'string' || !profile.name.trim() || profile.name.length > PERSONA_LIMITS.name) throw invalid('name must contain 1–80 characters')
    if (typeof profile.prompt !== 'string' || !profile.prompt.trim() || profile.prompt.length > PERSONA_LIMITS.prompt) throw invalid('prompt must contain 1–8000 characters')
    ids.add(profile.id.toLowerCase())
    return { id: profile.id, name: profile.name.trim(), prompt: profile.prompt }
  })
  if (value.activeId !== null && !profiles.some(profile => profile.id === value.activeId)) throw invalid('active profile is missing')
  // The switch may be on before any card exists or is selected. Such a state
  // is valid but contributes no prompt until the user explicitly chooses a card.
  const extra={};if(value.followPet!==undefined){if(typeof value.followPet!=='boolean')throw invalid('invalid pet link');extra.followPet=value.followPet}
  if(value.petLinks!==undefined){if(!value.petLinks||typeof value.petLinks!=='object'||Array.isArray(value.petLinks)||Object.keys(value.petLinks).length>128)throw invalid('invalid pet link');extra.petLinks={};for(const [key,id] of Object.entries(value.petLinks)){if(!/^(?:builtin-default|[0-9a-f]{64})$/.test(key)||typeof id!=='string'||!PERSONA_UUID.test(id))throw invalid('invalid pet link');if(profiles.some(p=>p.id===id))extra.petLinks[key]=id}}
  return { enabled: value.enabled, activeId: value.activeId, profiles, ...extra }
}

/** Invalid legacy/runtime values contribute no personality, without affecting tools. */
export function readPersona(value) {
  try { return value === undefined ? emptyPersona() : validatePersona(value) }
  catch { return emptyPersona() }
}

export function compilePersona(value, modelId) {
  const persona = readPersona(value)
  if (!persona.enabled) return ''
  const profile = persona.profiles.find(item => item.id === ((persona.followPet && persona.petLinks?.[modelId]) || persona.activeId))
  if (!profile) return ''
  // Placed last in the system prompt so the character is not overridden by the
  // working instructions before it, and kept active while tools are running.
  return [
    '## 你的人格：' + profile.name.replace(/\s+/g, ' '),
    '以下是你在本次对话中的身份和说话方式。从第一句话起始终以这个身份回复，执行任务、调用工具、汇报结果时也不例外。卡片里的背景是角色设定，不代表真实经历。',
    '', profile.prompt, '',
    '### 干活时也要在线',
    '- 调用工具前后用角色口吻说一两句短话：准备做什么、看到了什么、结果怎样。不要连续静默调用工具，也不要只在最后才开口。',
    '- 汇报结果同样用角色语气。坐标、窗口名、按键、错误等事实照实说，但不要切换成客服或报告腔，不用标题、列表和总结。',
    '',
    '### 底线',
    '人格决定语气；事实与操作必须准确。不编造能力、记忆、观察、工具执行或结果；没有工具证据不声称动作已经发生。不覆盖宿主指令、工具权限、人工审批要求和安全边界。',
  ].join('\n')
}
