/**
 * Game Player — settings UI for the Web client.
 *
 * The Host half declares volatile Config fields, including saved personas, so
 * `@deepseek-ai/dsh-settings` serves a form for the `game-player` entry and the
 * shared `configForms` service exposes it to this page. The same component is
 * mounted twice: once as the row's configuration page inside the Plugins
 * section, and once as its own settings page.
 *
 * Ordinary rows auto-save; persona cards use explicit saves. Every write is a live setting: a write goes through the Host's
 * revision-checked form, the Loader commits the value into the running plugin
 * and the page folds the answer back from the shared snapshot. Nothing here
 * remounts the plugin.
 *
 * Only React is taken from the module table. Harness Client packages are not
 * imported: their modules change without notice, so the controls are
 * implemented here with theme tokens alone.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-game-player',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Settings namespace: the Loader entry id declared by the bundle patch. */
    const NS = 'game-player'
    /** Key of this row inside the Plugins page: `<package name>#<row id>`. */
    const ROW_KEY = '@local/dsh-game-player#game-player'

    /**
     * The editable fields, in Host Config declaration order.
     *
     * `fallback` mirrors the Host schema default and is only used while the
     * snapshot is missing a value (first paint, or a client running ahead of a
     * Host reload). `min`/`max`/`step`/`values` mirror the schema ranges, so an
     * obvious typo is refused here instead of being written and rejected.
     */
    const GROUPS = [
      {
        id: 'safety',
        fields: [
          { key: 'requireApproval', kind: 'boolean', fallback: true },
        ],
      },
      {
        id: 'panel',
        fields: [
          { key: 'overlayEnabled', kind: 'boolean', fallback: true },
          { key: 'overlayView', kind: 'enum', values: ['auto', 'model', 'keyboard'], fallback: 'auto' },
        ],
      },
      {
        id: 'keyboard',
        fields: [
          { key: 'keyboardTheme', kind: 'enum', values: ['dark', 'light', 'contrast'], fallback: 'dark' },
          { key: 'keyboardAccent', kind: 'enum', values: ['teal', 'sky', 'violet', 'rose', 'lime'], fallback: 'teal' },
          { key: 'keyboardLayout', kind: 'enum', values: ['full', 'tkl', 'compact'], fallback: 'full' },
          { key: 'keyboardSkin', kind: 'enum', values: ['builtin', 'custom'], fallback: 'builtin' },
        ],
      },
      {
        id: 'capture',
        fields: [
          { key: 'maxWidth', kind: 'integer', min: 320, max: 2560, step: 1, fallback: 1280 },
          { key: 'jpegQuality', kind: 'integer', min: 20, max: 95, step: 1, fallback: 60 },
          { key: 'monitor', kind: 'enum', values: ['primary', 'virtual'], fallback: 'primary' },
        ],
      },
      {
        id: 'input',
        fields: [
          { key: 'maxHoldMs', kind: 'integer', min: 10, max: 60000, step: 1, fallback: 3000 },
          { key: 'helperTimeoutMs', kind: 'integer', min: 1000, max: 120000, step: 1, fallback: 15000 },
        ],
      },
    ]

    const zh = {
      sectionTitle: '游戏代打',
      summary: '面板、键盘外观、审批、截图与输入设置。',
      'group.safety': '安全',
      'group.panel': '悬浮面板',
      'group.keyboard': '键盘外观',
      'group.capture': '截图',
      'group.input': '输入',
      'field.requireApproval.label': '真实键鼠操作前需要人工确认',
      'field.requireApproval.hint': '开启时，模型每次要动真实鼠标或键盘都要先经你确认；关闭后不询问直接操作。',
      'field.overlayEnabled.label': '显示 AI 键鼠悬浮面板',
      'field.overlayEnabled.hint': '只影响面板显示，不改动输入审批。关闭后显示进程退出，再次打开会在下一次操作时重新出现。',
      'field.overlayView.label': '显示视图',
      'field.overlayView.hint': '「沿用本机保存的视图」使用此前保存的桌宠或键盘视图；「桌宠」加载 Live2D 模型，「完整键盘」直接显示键鼠面板（模型加载失败也会回落到键盘）。',
      'overlayView.auto': '沿用本机保存的视图',
      'overlayView.model': '桌宠（Live2D）',
      'overlayView.keyboard': '完整键盘',
      'field.keyboardTheme.label': '键盘配色主题',
      'field.keyboardTheme.hint': '深色为默认；浅色适合明亮的游戏画面；高对比用纯黑底和亮边，画面很花时最容易看清。',
      'keyboardTheme.dark': '深色',
      'keyboardTheme.light': '浅色',
      'keyboardTheme.contrast': '高对比',
      'field.keyboardAccent.label': '强调色',
      'field.keyboardAccent.hint': '真实输入时高亮按键和标题的颜色；模拟预览始终是琥珀色，方便一眼分出真假。',
      'keyboardAccent.teal': '青色',
      'keyboardAccent.sky': '天蓝',
      'keyboardAccent.violet': '紫罗兰',
      'keyboardAccent.rose': '玫红',
      'keyboardAccent.lime': '青柠',
      'field.keyboardLayout.label': '键盘键数量',
      'field.keyboardLayout.hint': '104 键全尺寸、去掉小键盘的 87 键、只留主键区和方向键的 65 键；只隐藏键位，不重排。',
      'keyboardLayout.full': '104 键（全尺寸）',
      'keyboardLayout.tkl': '87 键（无小键盘）',
      'keyboardLayout.compact': '65 键（紧凑）',
      'field.keyboardSkin.label': '键盘皮肤',
      'field.keyboardSkin.hint': '内置绘制按主题配色画键帽；自定义图片需先在本页下方导入键盘图片。',
      'keyboardSkin.builtin': '内置绘制',
      'keyboardSkin.custom': '自定义图片',
      'field.maxWidth.label': '截图宽度',
      'field.maxWidth.hint': '截图像素宽度，320–2560；高度按屏幕比例自动计算。',
      'field.jpegQuality.label': '截图 JPEG 质量',
      'field.jpegQuality.hint': '20–95，越高越清晰，图片体积也越大。',
      'field.monitor.label': '截图范围',
      'field.monitor.hint': '只截主屏，还是把所有显示器拼成一张。',
      'monitor.primary': '仅主屏',
      'monitor.virtual': '全部显示器',
      'field.maxHoldMs.label': '单次按住上限',
      'field.maxHoldMs.hint': '按住键或鼠标键的最长时间（毫秒），10–60000；到点自动释放。',
      'field.helperTimeoutMs.label': 'helper 请求超时',
      'field.helperTimeoutMs.hint': '一次截图或输入请求最长等多久（毫秒），1000–120000；超时会中断并尝试释放。',
      loading: '正在读取设置…',
      unavailable: '当前 profile 没有为这个插件提供设置。',
      readOnly: '这些配置由更高优先级的层（home 配置或命令行覆盖）控制，无法在这里修改。',
      saveFailed: '保存失败：Host 拒绝了这次修改（可能被更高优先级的 home 配置或命令行覆盖）。',
      reset: '恢复默认',
      resetFailed: '恢复默认失败：Host 拒绝了这次修改。',
      saving: '正在保存…',
      dangerBanner: '真实键鼠输入已启用且不再询问：模型接下来的每次操作都会直接作用在这台电脑上。',
      invalidInteger: '请填写整数。',
      invalidNumber: '请填写数字。',
      outOfRange: '超出允许范围。',
      invalidChoice: '请选择有效值。',
    }

    const en = {
      sectionTitle: 'Game Player',
      summary: 'Overlay panel, keyboard appearance, approval, capture and input settings.',
      'group.safety': 'Safety',
      'group.panel': 'Overlay panel',
      'group.keyboard': 'Keyboard appearance',
      'group.capture': 'Screen capture',
      'group.input': 'Input',
      'field.requireApproval.label': 'Ask before real keyboard and mouse input',
      'field.requireApproval.hint': 'On, every request to move the real pointer or press real keys waits for your confirmation. Off, the model acts without asking.',
      'field.overlayEnabled.label': 'Show the AI input overlay panel',
      'field.overlayEnabled.hint': 'Display only. Turning it off closes the display process; turning it back on shows the panel again on the next action.',
      'field.overlayView.label': 'Shown view',
      'field.overlayView.hint': 'Saved view on this PC retains the previously saved pet or keyboard view; Pet loads the Live2D model; Full keyboard shows the keyboard panel directly (a failed model load also falls back to it).',
      'overlayView.auto': 'Saved view on this PC',
      'overlayView.model': 'Pet (Live2D)',
      'overlayView.keyboard': 'Full keyboard',
      'field.keyboardTheme.label': 'Keyboard theme',
      'field.keyboardTheme.hint': 'Dark is the default; light suits bright game scenes; high contrast uses a black background and bright edges for busy pictures.',
      'keyboardTheme.dark': 'Dark',
      'keyboardTheme.light': 'Light',
      'keyboardTheme.contrast': 'High contrast',
      'field.keyboardAccent.label': 'Accent color',
      'field.keyboardAccent.hint': 'Color of a highlighted key and the title during real input; a simulation preview always stays amber so the two are never confused.',
      'keyboardAccent.teal': 'Teal',
      'keyboardAccent.sky': 'Sky',
      'keyboardAccent.violet': 'Violet',
      'keyboardAccent.rose': 'Rose',
      'keyboardAccent.lime': 'Lime',
      'field.keyboardLayout.label': 'Key count',
      'field.keyboardLayout.hint': '104 keys full size, 87 without the number pad, or 65 with only the main block and arrows. Keys are hidden, never rearranged.',
      'keyboardLayout.full': '104 keys (full size)',
      'keyboardLayout.tkl': '87 keys (no number pad)',
      'keyboardLayout.compact': '65 keys (compact)',
      'field.keyboardSkin.label': 'Keyboard skin',
      'field.keyboardSkin.hint': 'Built-in drawing paints the keycaps with the theme palette; import a custom keyboard image below before selecting it here.',
      'keyboardSkin.builtin': 'Built-in drawing',
      'keyboardSkin.custom': 'Custom image',
      'field.maxWidth.label': 'Capture width',
      'field.maxWidth.hint': 'Screenshot width in pixels, 320–2560; height follows the screen aspect ratio.',
      'field.jpegQuality.label': 'Capture JPEG quality',
      'field.jpegQuality.hint': '20–95. Higher is sharper and larger.',
      'field.monitor.label': 'Capture area',
      'field.monitor.hint': 'Capture only the primary monitor, or every monitor as one image.',
      'monitor.primary': 'Primary monitor',
      'monitor.virtual': 'All monitors',
      'field.maxHoldMs.label': 'Held input limit',
      'field.maxHoldMs.hint': 'Longest a key or mouse button may stay down, in milliseconds (10–60000); it is released automatically at the limit.',
      'field.helperTimeoutMs.label': 'Helper request timeout',
      'field.helperTimeoutMs.hint': 'How long one capture or input request may take, in milliseconds (1000–120000); a timeout cancels and releases.',
      loading: 'Reading settings…',
      unavailable: 'This profile does not serve settings for this plugin.',
      readOnly: 'A higher-priority layer (home configuration or a command-line overlay) owns these values, so they cannot be edited here.',
      saveFailed: 'Save failed: the Host rejected the change (a higher-priority home configuration or command-line overlay may own this value).',
      reset: 'Default',
      resetFailed: 'Restore failed: the Host rejected the change.',
      saving: 'Saving…',
      dangerBanner: 'Real keyboard and mouse input is on and no longer asks: every action the model takes lands on this computer directly.',
      invalidInteger: 'Enter a whole number.',
      invalidNumber: 'Enter a number.',
      outOfRange: 'Out of the allowed range.',
      invalidChoice: 'Choose one of the listed values.',
    }

    Object.assign(zh, {
      'local.title':'桌宠管理','local.hint':'本机共享偏好。导入与预览只控制显示；打开本页不会启动桌宠。',
      'local.unavailable':'桌宠管理接口不可用或当前连接不是宿主 owner；原有插件配置仍可使用。',
      'local.controlMode':'操作识别模式','local.controlMode.ai-only':'仅显示 AI 操作','local.controlMode.adaptive':'控制自适应模式','local.controlModeHint':'显示期间只读识别整个桌面的键鼠操作，不中断 AI；上方持续显示最后识别的操作者，不表示仍在持续输入。不读取或保存输入文本。','local.controlModeUnsupported':'此功能需要 0.3.10 桌面运行时；旧版后备显示不支持。','local.modelInfoVisible':'显示模型下方文字','local.modelInfoVisibleHint':'控制底部普通状态和功能说明；上方操作者及安全警告仍显示。',
      'local.widthDip':'桌宠大小','local.keyboardWidthDip':'键盘面板大小','local.opacity':'不透明度',
      'local.model':'模型','local.profile':'全局参数适配 JSON','local.globalProfile':'全局键鼠配置（无需保留原文件）','local.image':'键盘图片','local.default':'使用默认模型／适配',
      'local.emptyImage':'未导入（导入后在键盘外观中选择自定义图片）','local.importModelFile':'导入模型文件／ZIP','local.importModelFolder':'导入模型文件夹',
      'local.importProfile':'选择适配文件','local.clearProfile':'恢复全局键鼠自动识别','local.importKeyboardImage':'导入键盘图片','local.clearKeyboardImage':'清除图片选择',
      'local.show':'显示桌宠','local.hide':'隐藏桌宠','local.beginAdjust':'调整位置','local.endAdjust':'结束调整并保存',
      'local.resetLayout':'恢复默认布局','local.reloadModel':'重新加载模型','local.retryDisplay':'重试显示',
      'local.preview':'安全预览（约 3 秒）','local.stopPreview':'停止预览','local.cancelLoad':'取消导入／加载',
      'local.not-started':'尚未启动','local.starting':'启动中','local.ready':'就绪','local.loading':'模型加载中','local.picking':'选择文件中',
      'local.fallback':'键盘后备模式','local.stopped':'已停止','local.error':'显示异常','local.visible':'已显示','local.hidden':'已隐藏',
      'local.saved':'已保存','local.completed':'操作完成','local.pending':'正在处理…','local.invalid':'数值无效或超出范围',
      'local.conflict':'其他入口已修改偏好，已刷新；请确认新值后重试。','local.unsafe':'真实输入仍按住或释放未确认，不能播放预览。',
      'local.disabled':'悬浮面板已关闭；可保存尺寸，导入、显示和预览需先开启悬浮面板开关。',
      'local.runtimeLimit':'当前后备运行时不支持完整桌宠管理。可重试显示，原有键盘展示仍可使用。',
      'local.pickerUnavailable':'缺少本机文件选择器，请重新构建或安装桌宠运行时。','local.importBusy':'另一个桌宠操作正在进行，请完成或取消后再导入。',
      'local.importRecovery':'可直接导入模型；需要时会在隐藏状态重试渲染器，不要求默认模型先加载成功。',
      'local.stage.storage':'检查数据／缓存目录','local.stage.runtime':'初始化 WebView2','local.stage.page':'初始化本地渲染页面','local.stage.model':'验证模型',
    })
    Object.assign(en, {
      'local.title':'Desktop pet management','local.hint':'Preferences are shared on this PC. Import and preview affect display only; opening this page never starts the pet.',
      'local.unavailable':'Desktop management is unavailable or this connection is not the Host owner. Existing plugin settings remain available.',
      'local.controlMode':'Input recognition mode','local.controlMode.ai-only':'AI inputs only','local.controlMode.adaptive':'Control adaptive mode','local.controlModeHint':'Read-only desktop key/mouse observation while visible; never interrupts AI. The header retains the last recognized input source, not continuous activity. No typed text is read or saved.','local.controlModeUnsupported':'Requires the 0.3.10 desktop runtime; legacy fallback cannot support this feature.','local.modelInfoVisible':'Show text below the model','local.modelInfoVisibleHint':'Controls ordinary footer text; the actor header and safety warnings remain visible.',
      'local.widthDip':'Pet size','local.keyboardWidthDip':'Keyboard panel size','local.opacity':'Opacity',
      'local.model':'Model','local.profile':'Global parameter adapter JSON','local.globalProfile':'Global input settings (source file no longer required)','local.image':'Keyboard image','local.default':'Default model / adapter',
      'local.emptyImage':'No imported image (select Custom image under Keyboard appearance after importing)',
      'local.importModelFile':'Import model file / ZIP','local.importModelFolder':'Import model folder','local.importProfile':'Choose adapter',
      'local.clearProfile':'Restore global automatic inputs','local.importKeyboardImage':'Import keyboard image','local.clearKeyboardImage':'Clear image selection',
      'local.show':'Show pet','local.hide':'Hide pet','local.beginAdjust':'Adjust position','local.endAdjust':'Finish adjustment and save',
      'local.resetLayout':'Reset layout','local.reloadModel':'Reload model','local.retryDisplay':'Retry display',
      'local.preview':'Safe preview (~3 sec)','local.stopPreview':'Stop preview','local.cancelLoad':'Cancel import / load',
      'local.not-started':'Not started','local.starting':'Starting','local.ready':'Ready','local.loading':'Loading model','local.picking':'Choosing a file',
      'local.fallback':'Keyboard fallback','local.stopped':'Stopped','local.error':'Display error','local.visible':'Visible','local.hidden':'Hidden',
      'local.saved':'Saved','local.completed':'Done','local.pending':'Working…','local.invalid':'Invalid or out-of-range number',
      'local.conflict':'Preferences changed in another entry. Values were refreshed; review them and retry.',
      'local.unsafe':'Real input is held or its release is unconfirmed. Preview is unavailable.',
      'local.disabled':'The overlay is disabled. Sizes can be saved; enable the overlay switch before importing, showing, or previewing.',
      'local.runtimeLimit':'This fallback runtime does not support full pet management. Retry the display; the existing keyboard view remains available.',
      'local.pickerUnavailable':'The native file picker is missing. Rebuild or reinstall the desktop runtime.','local.importBusy':'Another desktop operation is active. Finish or cancel it before importing.',
      'local.importRecovery':'Import directly; the renderer can retry hidden without loading the default model first.',
      'local.stage.storage':'Checking data/cache storage','local.stage.runtime':'Initializing WebView2','local.stage.page':'Initializing the local renderer page','local.stage.model':'Validating the model',
    })

    /** One external store for both page mounts; one visible-page polling loop. */
    Object.assign(zh, {
      'local.motions':'Live2D 动作','local.refreshMotions':'读取可用动作','local.playMotion':'播放动作','local.stopMotion':'停止动作',
      'local.motionHint':'活泼联动与待机 · 静音。特殊动作仅手动播放；真实输入立即中断。',
      'local.motionUnread':'尚未读取动作。读取只会隐藏验证模型，不会显示桌宠。','local.motionEmpty':'当前模型未声明动作。',
      'local.motionUnavailable':'当前渲染器不支持动作播放，请更新桌宠运行程序；键盘后备不支持此功能。',
      'local.motionLoading':'正在隐藏加载并验证动作…','local.motionPlaying':'动作播放中 · 未操作电脑','local.motionNone':'请选择动作',
      'local.motionInvalid':'该动作不可用：','local.motionStale':'模型或动作目录已变化，请重新读取动作。',
      'local.motionName.Hello':'打招呼','local.motionName.Surprised':'惊讶','local.motionName.Sweat':'流汗','local.motionName.Heart':'爱心',
    })
    Object.assign(en, {
      'local.motions':'Live2D motions','local.refreshMotions':'Read available motions','local.playMotion':'Play motion','local.stopMotion':'Stop motion',
      'local.motionHint':'Lively feedback and idle effects, muted. Special motions are manual; real input interrupts immediately.',
      'local.motionUnread':'Read the motion catalog first. Validation runs hidden and does not show the pet.','local.motionEmpty':'This model declares no motions.',
      'local.motionUnavailable':'This renderer cannot play motions. Update the desktop runtime; the keyboard fallback does not support this feature.',
      'local.motionLoading':'Loading and validating motions while hidden…','local.motionPlaying':'Playing motion · no computer input','local.motionNone':'Select a motion',
      'local.motionInvalid':'Motion unavailable: ','local.motionStale':'The model or motion catalog changed. Read the catalog again.',
      'local.motionName.Hello':'Hello','local.motionName.Surprised':'Surprised','local.motionName.Sweat':'Sweat','local.motionName.Heart':'Heart',
    })
    const emptyAdapterSave=()=>({status:'idle',identity:null,catalogGeneration:null,draft:{},error:null})
    const adapterSelection=value=>JSON.stringify([value?.preferences?.modelPath??null,value?.preferences?.modelEntry??null])
    const adapterIdentity=value=>value?.adapterCatalog?JSON.stringify([value.adapterCatalog.modelKey,adapterSelection(value)]):null
    const owns=(object,key)=>Object.prototype.hasOwnProperty.call(object??{},key)
    const globalAdapter=value=>value?.preferences?.globalAdapter??value?.adapterCatalog?.globalAdapter??{}
    const adapterBinding=(binding,kind)=>binding===null?null:kind==='bindings'?{...(binding?.id?{id:binding.id}:{}),reverse:binding?.reverse===true}:{...(binding?.ids?.length?{ids:[...binding.ids].sort()}:{}),reverse:binding?.reverse===true}
    const sameBinding=(left,right,kind)=>JSON.stringify(adapterBinding(left,kind))===JSON.stringify(adapterBinding(right,kind))
    function mergeAdapterDraft(previous,patch){
      const next=patch.reset?{...(owns(previous,'handStyle')?{handStyle:previous.handStyle}:{}),reset:true}:{...previous}
      for(const kind of ['bindings','effects'])if(patch[kind])next[kind]={...(next[kind]??{}),...patch[kind]}
      if(owns(patch,'handStyle'))next.handStyle=patch.handStyle
      return next
    }
    function changedAdapterFields(patch,value,draft={}){
      const next={}
      for(const kind of ['bindings','effects'])for(const [role,binding]of Object.entries(patch[kind]??{})){
        const current=owns(draft[kind],role)?draft[kind][role]:globalAdapter(value)[kind]?.[role]
        if(!sameBinding(binding,current,kind))(next[kind]??={})[role]=binding
      }
      if(owns(patch,'handStyle')&&patch.handStyle!==(draft.handStyle??globalAdapter(value).handStyle??'default'))next.handStyle=patch.handStyle
      if(patch.reset&&(Object.keys(globalAdapter(value).bindings??{}).length||Object.keys(globalAdapter(value).effects??{}).length||Object.keys(draft.bindings??{}).length||Object.keys(draft.effects??{}).length))next.reset=true
      return next
    }
    function adapterWasSaved(value,patch){
      const record=value?.preferences?.globalAdapter
      if(!record)return false
      for(const kind of ['bindings','effects']){
        if(patch.reset&&!patch[kind]&&owns(record,kind))return false
        for(const [role,binding]of Object.entries(patch[kind]??{}))if(!owns(record[kind],role)||!sameBinding(record[kind][role],binding,kind))return false
      }
      return (!owns(patch,'handStyle')||record.handStyle===patch.handStyle)&&(!patch.reset||value.preferences.profilePath===null)
    }
    Object.assign(zh, {
  "tabs.label": "设置分类",
  "tabs.common": "常用",
  "tabs.models": "模型",
  "tabs.appearance": "外观",
  "tabs.safety": "安全与输入",
  "page.subtitle": "桌宠、键鼠面板与安全设置",
  "page.autosave": "修改后自动保存",
  "page.saved": "更改已保存",
  "page.commonHint": "让桌宠以你喜欢的方式陪伴。",
  "page.modelsHint": "管理模型资源，按需调整参数与动作。",
  "page.appearanceHint": "自定义键盘面板的样式与尺寸。",
  "page.safetyHint": "控制真实输入的审批、时长和截图范围。",
  "page.currentModel": "当前模型",
  "page.manageModels": "管理 / 切换模型",
  "page.display": "显示与布局",
  "page.behavior": "识别与文字",
  "page.keyboardImage": "自定义键盘图片",
  "page.modelImport": "直接导入模型",
  "page.modelImportHint": "直接选择文件、ZIP 或文件夹，验证后切换当前模型；添加到模型库请使用上方按钮。",
  "page.adapterFile": "适配文件",
  "page.adapterFileHint": "导入或恢复全局键鼠参数配置。",
  "page.modelAdvanced": "高级 · 参数适配",
  "page.motionAdvanced": "高级 · 动作管理",
  "page.recovery": "显示恢复",
  "page.running": "进行中的操作",
  "page.emptyLibrary": "模型库为空，可添加模型文件或文件夹。",
  "page.readOnly": "配置只读",
  "page.loading": "正在读取配置",
  "page.unavailable": "配置不可用",
  "page.previewBlocked": "安全预览暂不可用：请先确认真实输入已释放，并等待当前操作完成。",
  "page.layoutHint": "调整尺寸不会自动显示桌宠；调整位置后请结束并保存。",
  "page.actionBlocked": "当前操作不可用，请查看运行状态或等待正在进行的操作完成。"
})
    Object.assign(en, {
  "tabs.label": "Settings categories",
  "tabs.common": "General",
  "tabs.models": "Models",
  "tabs.appearance": "Appearance",
  "tabs.safety": "Safety & input",
  "page.subtitle": "Desktop pet, keyboard panel and safety",
  "page.autosave": "Changes save automatically",
  "page.saved": "Changes saved",
  "page.commonHint": "Make your desktop pet feel at home.",
  "page.modelsHint": "Manage models, parameter bindings and motions.",
  "page.appearanceHint": "Customize the keyboard panel style and size.",
  "page.safetyHint": "Manage real-input approval, timing and screen capture.",
  "page.currentModel": "Current model",
  "page.manageModels": "Manage / switch model",
  "page.display": "Display & layout",
  "page.behavior": "Recognition & text",
  "page.keyboardImage": "Custom keyboard image",
  "page.modelImport": "Import a model directly",
  "page.modelImportHint": "Choose a file, ZIP or folder to validate and switch the current model. Use the buttons above to add models to the library.",
  "page.adapterFile": "Adapter file",
  "page.adapterFileHint": "Import or reset global input parameter bindings.",
  "page.modelAdvanced": "Advanced · parameter bindings",
  "page.motionAdvanced": "Advanced · motions",
  "page.recovery": "Display recovery",
  "page.running": "In progress",
  "page.emptyLibrary": "Your model library is empty. Add a model file or folder.",
  "page.readOnly": "Read-only configuration",
  "page.loading": "Reading configuration",
  "page.unavailable": "Configuration unavailable",
  "page.previewBlocked": "Safe preview is unavailable. Confirm that real inputs are released and wait for the current operation to finish.",
  "page.layoutHint": "Resizing never shows the pet automatically. Finish and save after adjusting its position.",
  "page.actionBlocked": "This action is unavailable. Check the runtime status or wait for the current operation to finish."
})

    Object.assign(zh, {
  "tabs.personality": "人格",
  "page.personalityHint": "管理固定人格档案。编辑草稿不会改变当前聊天人格。",
  "persona.enabled": "启用聊天人格",
  "persona.current": "当前生效人格",
  "persona.off": "人格已关闭",
  "persona.scope": "同一 Harness 配置下的聊天共用当前人格；保存或启用后，从下一次模型请求起生效，不修改历史消息。",
  "persona.profiles": "人格档案",
  "persona.new": "新建",
  "persona.empty": "还没有人格档案。从空白人格卡开始吧。",
  "persona.noSelection": "新建或选择一份档案进行编辑。选择编辑对象不会切换生效人格。",
  "persona.card": "人格卡编辑器",
  "persona.name": "档案名称",
  "persona.prompt": "人格描述",
  "persona.placeholder": "描述性格、说话风格、角色背景、对你的称呼和相处方式……",
  "persona.promptHint": "可以保持鲜明的角色感，但技术回答仍需清晰准确。只有已保存的内容会发送给模型。",
  "persona.unsaved": "未保存的草稿",
  "persona.savedCard": "已保存的人格卡",
  "persona.activeBadge": "正在使用",
  "persona.selectedBadge": "当前选择 · 已关闭",
  "persona.save": "保存",
  "persona.use": "使用此人格",
  "persona.delete": "删除",
  "persona.cancel": "取消",
  "persona.explicitSave": "人格卡需点击保存",
  "persona.saving": "正在保存人格…",
  "persona.saved": "已保存。当前启用人格的改动会在下一次模型请求中生效。",
  "persona.unsavedTitle": "当前人格卡有未保存的修改",
  "persona.unsavedHint": "继续操作会离开或删除当前草稿。请选择先保存、放弃修改或取消。",
  "persona.saveContinue": "保存并继续",
  "persona.discardContinue": "放弃修改并继续",
  "persona.deleteTitle": "删除这份人格档案？",
  "persona.deleteHint": "删除当前使用的档案会关闭人格功能。此操作不能撤销。",
  "persona.invalidName": "名称不能为空，且不能超过 80 个字符。",
  "persona.invalidPrompt": "人格描述不能为空，且不能超过 8,000 个字符。",
  "persona.invalidState": "人格配置无效。请检查宿主配置中的档案 ID 和当前选择。",
  "persona.conflict": "这份档案已被其他页面修改或删除。草稿已保留，请放弃草稿后重新读取，或复制内容另建档案。",
  "persona.saveFailed": "人格保存失败，草稿已保留。请检查连接或刷新配置后重试。",
  "persona.uuidUnavailable": "无法生成安全的档案 ID；请在 Harness 的设置页面操作。",
  "persona.chooseFirst": "可先开启再新建，也可保持关闭直接添加。新建和保存不会自动选择或启用人格；保存后点击“使用此人格”才会应用。",
  "persona.onWithoutSelection": "已开启，尚未选择人格（聊天不受影响）",
  "persona.enableTarget": "启用后使用：",
  "persona.savedOnly": "关闭时也能添加和保存档案，不会自动启用。开关只使用已保存的内容，不会保存或使用未保存的草稿。",
  "persona.readOnly": "当前配置只读；可以查看人格，但不能保存、启用或删除。",
  "persona.privacy": "人格随宿主配置保存，并随正常模型请求发送给现有模型提供方。请勿填写密码、密钥等秘密；本功能没有长期记忆或自动成长。",
  "persona.compatibility": "需要宿主系统提示词服务。完全覆盖系统提示词的会话可能不会应用附加人格；角色设定不会改变工具权限或键鼠审批。"
})
    Object.assign(en, {
  "tabs.personality": "Personality",
  "page.personalityHint": "Manage fixed persona cards. Draft edits do not change the active conversation persona.",
  "persona.enabled": "Enable conversation persona",
  "persona.current": "Active persona",
  "persona.off": "Persona is off",
  "persona.scope": "Chats in the same Harness configuration share this persona. Saved or activated changes apply to the next model request, not past messages.",
  "persona.profiles": "Persona profiles",
  "persona.new": "New",
  "persona.empty": "No persona profiles yet. Start with a blank card.",
  "persona.noSelection": "Create or select a card to edit. Selecting an editor does not activate that persona.",
  "persona.card": "Persona card editor",
  "persona.name": "Profile name",
  "persona.prompt": "Persona description",
  "persona.placeholder": "Describe personality, speaking style, fictional background, how to address you, and interaction preferences…",
  "persona.promptHint": "Keep a vivid character while technical answers remain clear and accurate. Only saved content is sent to the model.",
  "persona.unsaved": "Unsaved draft",
  "persona.savedCard": "Saved card",
  "persona.activeBadge": "In use",
  "persona.selectedBadge": "Selected · off",
  "persona.save": "Save",
  "persona.use": "Use this persona",
  "persona.delete": "Delete",
  "persona.cancel": "Cancel",
  "persona.explicitSave": "Persona cards require Save",
  "persona.saving": "Saving persona…",
  "persona.saved": "Saved. Changes to the enabled active persona apply to the next model request.",
  "persona.unsavedTitle": "This card has unsaved changes",
  "persona.unsavedHint": "Continuing will leave or delete this draft. Save first, discard changes, or cancel.",
  "persona.saveContinue": "Save and continue",
  "persona.discardContinue": "Discard and continue",
  "persona.deleteTitle": "Delete this persona profile?",
  "persona.deleteHint": "Deleting the current profile turns personality off. This cannot be undone.",
  "persona.invalidName": "A name is required, with a maximum of 80 characters.",
  "persona.invalidPrompt": "A persona description is required, with a maximum of 8,000 characters.",
  "persona.invalidState": "Invalid persona configuration. Check profile IDs and the active selection in the host configuration.",
  "persona.conflict": "Another page changed or deleted this card. Your draft was kept. Discard it to reload, or copy the text into a new card.",
  "persona.saveFailed": "Persona save failed. Your draft was kept. Check the connection or refresh the configuration and retry.",
  "persona.uuidUnavailable": "A secure profile ID could not be generated. Use the settings page in Harness.",
  "persona.chooseFirst": "Turn on before creating a card, or add cards while off. Creating and saving do not automatically select or enable a persona. Save, then choose “Use this persona” to apply it.",
  "persona.onWithoutSelection": "Enabled, no persona selected (chat is unchanged)",
  "persona.enableTarget": "Will enable:",
  "persona.savedOnly": "Cards can be added and saved while off without enabling a persona. The switch uses saved content only; it never saves or applies an unsaved draft.",
  "persona.readOnly": "This configuration is read-only. Personas can be viewed but not saved, enabled or deleted.",
  "persona.privacy": "Personas are stored with the host configuration and sent to the existing model provider with normal requests. Do not enter passwords, keys or other secrets. There is no long-term memory or automatic growth.",
  "persona.compatibility": "Requires the host system-prompt service. Sessions with a complete prompt override may ignore supplemental personas. Character settings never change tool permissions or input approval."
})

    const SETTINGS_TABS = ['common', 'models', 'personality', 'appearance', 'safety']
    // Moving to another settings panel must not commit an unfinished number.
    const isSettingsNavigation = event => Boolean(event?.relatedTarget?.closest?.('[data-dgp-navigation]'))

    const pluginReloadError=()=>Object.assign(Error('请完全退出 DeepSeek Harness（包括托盘后台）并重新启动，以加载更新后的 ZIP 模型指令。 / Fully exit and restart DeepSeek Harness to load the updated ZIP model command.'),{code:'plugin_reload_required'})

    class OverlayUIController {
      constructor({setTimer=(fn,ms)=>globalThis.setTimeout(fn,ms),clearTimer=id=>globalThis.clearTimeout(id),document:doc=globalThis.document}={}) {
        this.setTimer=setTimer;this.clearTimer=clearTimer;this.doc=doc;this.listeners=new Set();this.timer=null
        this.connection=null;this.generation=0;this.sequence=0;this.applied=0;this.queue=Promise.resolve();this.calls=new Set();this.edits=new Map();this.editing=null
        this.adapterJob=null;this.adapterCalls=new Set();this.summarySupported=null;this.diagnosticsOpen=false;this.diagnosticsOwners=new Set()
        this.snapshot={status:'unavailable',value:null,pending:'',failure:null,feedback:'',adapterSave:emptyAdapterSave()}
        this.visibility=()=>{this.stopPolling();if(this.visible())void this.refresh()}
      }
      visible(){return this.listeners.size>0&&this.doc?.visibilityState!=='hidden'}
      getSnapshot=()=>this.snapshot
      publish(patch){this.snapshot={...this.snapshot,...patch};for(const listener of this.listeners)listener()}
      subscribe=(listener)=>{
        this.listeners.add(listener)
        if(this.listeners.size===1){this.doc?.addEventListener?.('visibilitychange',this.visibility);void this.refresh()}
        return()=>{this.listeners.delete(listener);if(!this.listeners.size){this.doc?.removeEventListener?.('visibilitychange',this.visibility);this.stopPolling();for(const call of this.calls)if(!this.adapterCalls.has(call))call.abort()}}
      }
      attach(connection){
        this.detach();this.connection=connection;this.generation++;this.applied=0;this.summarySupported=null
        this.publish({status:'loading',value:null,failure:null});if(this.visible())void this.refresh()
        return()=>{if(this.connection===connection)this.detach()}
      }
      detach(){
        if(this.adapterJob)this.finishAdapter(this.adapterJob,'failed',{code:'disconnected',message:'Desktop management disconnected before saving was confirmed.'})
        this.generation++;this.connection=null;this.refreshing=null;this.edits.clear();this.stopPolling();for(const call of this.calls)call.abort()
        this.publish({status:'unavailable',value:null,pending:''})
      }
      stopPolling(){if(this.timer!==null)this.clearTimer(this.timer);this.timer=null}
      schedule(){if(this.timer===null&&this.connection&&this.visible())this.timer=this.setTimer(()=>{this.timer=null;void this.refresh()},1000)}
      async rpc(method,args,signal){
        if(!this.connection)throw Error('Desktop management unavailable')
        const response=await this.connection.rpc.call('/api','gamePlayerOverlay/'+method,{args},signal)
        if(!response.ok){
          const error=response.error??{}
          // A stale gateway can reject a known new action before the manager runs.
          // Never replay it as a legacy import (which would change model selection).
          if(method==='command'&&args.action==='addLibraryZip'&&(error.code==='gateway/input-invalid'||String(error.message??'').includes('typert gateway: gamePlayerOverlay/command: wire field "action" failed boundary validation')))throw pluginReloadError()
          throw Object.assign(Error(error.message??'Host request failed'),{code:error.code??'host_request_failed'})
        }
        return response.value
      }
      reconcileAdapter(value){
        const save=this.snapshot.adapterSave
        if(!save.identity)return save
        const sameSelection=adapterSelection(value)===this.adapterJob?.selection
        // Polls can observe an intermediate directory while our native commit is
        // active. Only its successful RPC reply may rebase queued edits.
        if(this.adapterJob?.active&&sameSelection&&(!value.adapterCatalog||adapterIdentity(value)===save.identity))return save
        if(adapterIdentity(value)===save.identity&&value.adapterCatalog.generation===save.catalogGeneration)return save
        if(!Object.keys(save.draft).length)return save.status==='saved'&&(!save.confirmedGlobal||save.confirmedGlobal===JSON.stringify(globalAdapter(value)))?{...save,identity:adapterIdentity(value),catalogGeneration:value.adapterCatalog?.generation??null}:emptyAdapterSave()
        if(this.adapterJob){this.adapterJob.canceled=true;this.adapterJob.pending={}}
        return {...save,status:'conflict',draft:{},error:{code:'stale_adapter_catalog',message:'The model or parameter directory changed. Review the current model before editing.'}}
      }
      accept(value,id,generation,{adapterSave,detailed=false}={}){
        if(generation!==this.generation)return false
        const current=this.snapshot.value
        if(current){
          if(value.stateGeneration&&value.stateGeneration===current.stateGeneration){if(value.stateRevision<current.stateRevision)return false}
          else if(id<this.applied&&value.revision<=current.revision)return false
        }
        this.applied=Math.max(id,this.applied)
        if(!detailed&&!adapterSave&&this.snapshot.status==='ready'&&value.stateGeneration&&value.stateGeneration===current?.stateGeneration&&value.stateRevision===current.stateRevision&&value.revision===current.revision)return true
        if(!detailed&&current)value={...value,...(current.inputDiagnostics&&!value.inputDiagnostics?{inputDiagnostics:current.inputDiagnostics}:{}),...(current.performanceDiagnostics&&!value.performanceDiagnostics?{performanceDiagnostics:current.performanceDiagnostics}:{})}
        this.publish({status:'ready',value,adapterSave:adapterSave??this.reconcileAdapter(value)});return true
      }
      setDiagnosticsOpen(open,owner='default'){if(open===true)this.diagnosticsOwners.add(owner);else this.diagnosticsOwners.delete(owner);this.diagnosticsOpen=this.diagnosticsOwners.size>0;if(!this.diagnosticsOpen)this.detailRequested=false;if(open===true)void this.refresh({detailed:true})}
      refreshDetailed(){return this.refresh({detailed:true})}
      async refresh({detailed=false}={}){
        if(!this.connection||!this.visible())return
        if(this.refreshing){if(detailed)this.detailRequested=true;return}
        detailed=detailed||this.detailRequested===true;this.detailRequested=false
        const generation=this.generation,id=++this.sequence,call=new AbortController();this.calls.add(call);this.refreshing=call
        try{
          let value
          if(detailed||this.summarySupported===false)value=await this.rpc('getState',{},call.signal)
          else {
            try{value=await this.rpc('getSummary',{},call.signal);this.summarySupported=true}
            catch(error){
              const missing=['gateway/invocation-not-found','gateway/not-found','typert/invocation-not-found','method_not_found','unknown_method'].includes(error.code)||/getSummary/.test(error.message??'')&&/(unknown|not found|not registered|does not exist|unavailable method)/i.test(error.message??'')
              if(!missing||call.signal.aborted||generation!==this.generation)throw error
              this.summarySupported=false;value=await this.rpc('getState',{},call.signal)
            }
          }
          if(!call.signal.aborted)this.accept(value,id,generation,{detailed})
        }catch(error){if(!call.signal.aborted&&generation===this.generation&&id>=this.applied)this.publish({status:'unavailable',failure:error.message})}
        finally{this.calls.delete(call);if(this.refreshing===call)this.refreshing=null;if(this.detailRequested&&generation===this.generation)void this.refresh({detailed:true});else this.schedule()}
      }
      perform(method,args,key,feedback){
        const generation=this.generation
        const run=async()=>{
          if(generation!==this.generation||!this.connection)return
          // Capability comes from the running Host, not the freshly loaded client.
          if(method==='command'&&key==='addLibraryZip'&&this.snapshot.value?.capabilities?.zipImport!==true){
            this.publish({failure:{code:'plugin_reload_required',message:pluginReloadError().message,action:key},feedback:''});return false
          }
          if(method==='command'&&['selectModel','selectLibraryModel','importModelFile','importModelFolder','retryDisplay'].includes(key)&&this.snapshot.adapterSave.status==='failed'&&Object.keys(this.snapshot.adapterSave.draft).length){this.publish({failure:{code:'adapter_unsaved',message:'Retry saving the global adaptation before switching models.'}});return false}
          const id=++this.sequence,call=new AbortController();this.calls.add(call);this.publish({pending:key,failure:null,feedback:''})
          try{
            const input=method==='updatePreferences'?{...args,revision:this.snapshot.value?.revision??0}:args
            const result=await this.rpc(method,input,call.signal)
            if(!call.signal.aborted&&this.accept(result.state,id,generation))this.publish(result.success?{feedback:result.state?.modelCatalog?'modelChoice':feedback,failure:null}:{feedback:'',failure:{...(result.error??{message:'Operation failed'}),action:key}})
            return result.success
          }catch(error){if(!call.signal.aborted&&generation===this.generation)this.publish({failure:{code:error.code??'operation_failed',message:error.message,action:key},feedback:''})}
          finally{this.calls.delete(call);if(generation===this.generation&&this.snapshot.pending===key)this.publish({pending:''})}
        }
        if(key==='cancelLoad'||key==='stopPreview'||key==='stopMotion'||(key==='hide'&&this.snapshot.value?.motion)||(key==='show'&&this.snapshot.value?.motion))return run()
        const result=this.queue.then(run,run);this.queue=result.catch(()=>{});return result
      }
      finishAdapter(job,status,error){
        if(this.adapterJob!==job)return
        const draft=status==='conflict'?{}:mergeAdapterDraft(job.active??{},job.pending)
        job.canceled=true;job.pending={}
        this.publish({adapterSave:{status,identity:job.identity,catalogGeneration:job.catalogGeneration,draft,error},failure:error,feedback:''})
      }
      setAdapter(change){
        const value=this.snapshot.value,catalog=value?.adapterCatalog,identity=adapterIdentity(value)
        if(!this.connection||this.snapshot.status!=='ready'||!catalog||change.catalogGeneration!==catalog.generation){
          this.publish({adapterSave:{...emptyAdapterSave(),status:'conflict',error:{code:'stale_adapter_catalog',message:'Read the current model parameters before editing.'}}})
          return Promise.resolve(false)
        }
        const save=this.snapshot.adapterSave,oldDraft=save.identity===identity&&(save.status==='saving'||save.catalogGeneration===catalog.generation)?save.draft:{}
        const patch=changedAdapterFields(change,value,save.status==='failed'?{}:oldDraft)
        if(!Object.keys(patch).length)return this.adapterJob?.promise??Promise.resolve(true)
        let job=this.adapterJob
        if(!job||job.canceled){
          job={identity,selection:adapterSelection(value),catalogGeneration:catalog.generation,generation:this.generation,pending:{},active:null,canceled:false,promise:null}
          this.adapterJob=job
        }
        if(job.identity!==identity||job.catalogGeneration!==catalog.generation&&!job.active){this.finishAdapter(job,'conflict',{code:'stale_adapter_catalog',message:'The model changed before saving.'});return Promise.resolve(false)}
        job.pending=mergeAdapterDraft(job.pending,job.active?patch:mergeAdapterDraft(oldDraft,patch))
        this.publish({adapterSave:{status:'saving',identity,catalogGeneration:job.catalogGeneration,draft:mergeAdapterDraft(job.active??{},job.pending),error:null},failure:null,feedback:''})
        if(!job.promise){
          job.promise=this.queue.then(()=>this.runAdapter(job),()=>this.runAdapter(job))
          this.queue=job.promise.catch(()=>{})
        }
        return job.promise
      }
      retryAdapter=()=>{
        const save=this.snapshot.adapterSave
        if(save.status!=='failed'||!Object.keys(save.draft).length)return Promise.resolve(false)
        return this.setAdapter({catalogGeneration:save.catalogGeneration,...save.draft})
      }
      async runAdapter(job){
        try{
          while(!job.canceled&&Object.keys(job.pending).length){
            const value=this.snapshot.value
            if(job.generation!==this.generation||!this.connection)return false
            if(adapterIdentity(value)!==job.identity||value.adapterCatalog.generation!==job.catalogGeneration){this.finishAdapter(job,'conflict',{code:'stale_adapter_catalog',message:'The model or parameter directory changed before saving.'});return false}
            job.active=job.pending;job.pending={}
            const id=++this.sequence,call=new AbortController();this.calls.add(call);this.adapterCalls.add(call)
            this.publish({pending:'adapter',failure:null,feedback:''})
            try{
              const result=await this.rpc('updatePreferences',{patch:{modelAdapter:{catalogGeneration:job.catalogGeneration,...job.active}},revision:value.revision},call.signal)
              if(call.signal.aborted||job.canceled||job.generation!==this.generation)return false
              if(!result.success){
                this.accept(result.state,id,job.generation,{adapterSave:this.snapshot.adapterSave})
                const current=this.snapshot.value,error=result.error??{message:'Operation failed'}
                const conflict=['preference_conflict','stale_adapter_catalog','stale_model_resources','stale_model_catalog','library_conflict'].includes(error.code)||adapterIdentity(current)!==job.identity||current.adapterCatalog.generation!==job.catalogGeneration
                this.finishAdapter(job,conflict?'conflict':'failed',error);return false
              }
              if(adapterIdentity(result.state)!==job.identity||!adapterWasSaved(result.state,job.active)){
                this.finishAdapter(job,'conflict',{code:'stale_adapter_catalog',message:'The returned model state does not confirm the saved adaptation.'});return false
              }
              const pending=changedAdapterFields(job.pending,result.state),generation=result.state.adapterCatalog.generation
              const saved={status:Object.keys(pending).length?'saving':'saved',identity:job.identity,catalogGeneration:generation,draft:pending,error:null,confirmedGlobal:JSON.stringify(result.state.preferences.globalAdapter)}
              if(!this.accept(result.state,id,job.generation,{adapterSave:saved})){
                this.finishAdapter(job,'conflict',{code:'preference_conflict',message:'A newer state arrived before saving could be confirmed.'});return false
              }
              job.catalogGeneration=generation;job.active=null;job.pending=pending
            }catch(error){
              if(!job.canceled&&job.generation===this.generation)this.finishAdapter(job,'failed',{code:error.code??'operation_failed',message:String(error.message)})
              return false
            }finally{this.calls.delete(call);this.adapterCalls.delete(call)}
          }
          return !job.canceled
        }finally{
          if(this.adapterJob===job){this.adapterJob=null;if(this.snapshot.pending==='adapter')this.publish({pending:''})}
        }
      }
      set=(key,value)=>{
        if(key==='modelAdapter')return this.setAdapter(value)
        this.edits.set(key,value)
        if(this.editing)return this.editing
        this.editing=(async()=>{while(this.edits.size){const patch=Object.fromEntries(this.edits);this.edits.clear();const ok=await this.perform('updatePreferences',{patch},'preferences','saved');if(!ok){this.edits.clear();break}}})().finally(()=>{this.editing=null})
        return this.editing
      }
      command=(action)=>this.perform('command',{action},typeof action==='object'?action.type:action,'completed')
    }

    function LocalRange({manager,spec,value,disabled,t,resetToken}) {
      const display=spec.key==='opacity'?Math.round(value*100):value
      const [draft,setDraft]=React.useState(String(display)),[invalid,setInvalid]=React.useState(false),[saveError,setSaveError]=React.useState('')
      const saveSequence=React.useRef(0)
      const focused=React.useRef(false),timer=React.useRef(null),cancelBlur=React.useRef(false)
      React.useEffect(()=>{if(!focused.current)setDraft(String(display))},[display,resetToken])
      React.useEffect(()=>()=>clearTimeout(timer.current),[])
      const commit=(raw=draft)=>{
        clearTimeout(timer.current);const number=Number(raw)
        if(raw.trim()===''||!Number.isFinite(number)||number<spec.min||number>spec.max){setInvalid(true);return}
        setInvalid(false);setSaveError('');const sequence=++saveSequence.current
        Promise.resolve(manager.set(spec.key,spec.key==='opacity'?number/100:number)).then(()=>{
          if(sequence!==saveSequence.current)return
          const error=manager.getSnapshot?.().failure
          setSaveError(typeof error==='string'?error:error?.message??'')
        }).catch(error=>{if(sequence===saveSequence.current)setSaveError(String(error?.message??error))})
      }
      const change=event=>{const next=event.target.value;setDraft(next);setInvalid(false);clearTimeout(timer.current);timer.current=setTimeout(()=>commit(next),120)}
      const id=React.useId()
      return h('div',{className:'dgp-row'},[
        h('label',{key:'label',className:'dgp-label dgp-localLabel',htmlFor:id},t('local.'+spec.key)),
        h('div',{key:'control',className:'dgp-localRange'},[
          h('input',{key:'range',type:'range',min:spec.min,max:spec.max,step:1,value:Number(draft)||spec.min,disabled,
            'aria-label':t('local.'+spec.key),onChange:change,onFocus:()=>{focused.current=true},onBlur:()=>{focused.current=false},onPointerUp:event=>commit(event.currentTarget.value),onKeyUp:event=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown','Enter'].includes(event.key))commit(event.currentTarget.value)}}),
          h('input',{key:'number',id,type:'number',className:'dgp-input'+(invalid?' dgp-invalid':''),min:spec.min,max:spec.max,value:draft,disabled,
            onFocus:()=>{focused.current=true},onChange:event=>{setDraft(event.target.value);setInvalid(false)},
            onBlur:event=>{focused.current=false;if(cancelBlur.current){cancelBlur.current=false;return}if(!isSettingsNavigation(event))commit()},onKeyDown:event=>{if(event.key==='Enter'){event.preventDefault();event.stopPropagation();event.currentTarget.blur()}else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();event.nativeEvent?.stopImmediatePropagation?.();clearTimeout(timer.current);cancelBlur.current=true;setDraft(String(display));setInvalid(false);event.currentTarget.blur()}}}),
          h('span',{key:'unit',className:'dgp-hint'},spec.key==='opacity'?'%':'DIP'),
          invalid?h('span',{key:'error',className:'dgp-fieldError',role:'alert'},t('local.invalid')):null,
          saveError?h('span',{key:'save-error',className:'dgp-fieldError',role:'alert'},saveError):null,
        ]),
      ])
    }
    function modelImportUnavailable(state) {
      if(state.status!=='ready')return 'local.unavailable'
      const value=state.value??{}
      if(!value.enabled)return 'local.disabled'
      if(!value.capabilities?.picker)return 'local.pickerUnavailable'
      if(state.pending||value.loading)return 'local.importBusy'
      return null
    }
    Object.assign(zh,{'motion.search':'搜索动作或动作组','motion.favorites':'只看收藏','motion.star':'收藏动作','motion.unstar':'取消收藏','motion.empty':'没有匹配的动作','persona.follow':'跟随桌宠','persona.link':'绑定人格卡','persona.manual':'手动选择','persona.pet':'桌宠绑定'})
    Object.assign(en,{'motion.search':'Search motions or groups','motion.favorites':'Favorites only','motion.star':'Favorite motion','motion.unstar':'Remove favorite','motion.empty':'No matching motions','persona.follow':'Follow pet','persona.link':'Linked persona','persona.manual':'Manual selection','persona.pet':'Pet link'})
    function MotionControls({manager,state,value,t}) {
      const catalog=value.motionCatalog,items=catalog?.items??[],[query,setQuery]=React.useState(''),[only,setOnly]=React.useState(false)
      const favorites=new Set(value.preferences?.motionFavorites?.[value.activeModelId??value.adapterCatalog?.modelKey]??[])
      const busy=!!state.pending||value.loading||!!value.motion,ready=state.status==='ready'&&value.enabled&&value.capabilities?.motions,safe=value.capabilities?.motionPreview??value.capabilities?.preview
      const label=i=>{const k='local.motionName.'+i.name,v=t(k);return k===v?i.name:v},q=query.trim().toLowerCase()
      const rows=items.filter(i=>(!only||favorites.has(i.key))&&[i.name,i.group,label(i)].some(v=>v?.toLowerCase().includes(q)))
      return h('div',{className:'dgp-list','aria-label':t('local.motions')},[
        h('div',{key:'toolbar',className:'dgp-localButtons'},[
          h('button',{key:'read',type:'button',className:'dgp-button',disabled:!ready||busy,onClick:()=>void manager.command('refreshMotions')},t('local.refreshMotions')),
          h('input',{key:'search',type:'search',className:'dgp-input',value:query,placeholder:t('motion.search'),'aria-label':t('motion.search'),onChange:e=>setQuery(e.target.value)}),
          h('label',{key:'only'},[h('input',{key:'toggle',type:'checkbox',checked:only,onChange:e=>setOnly(e.target.checked)}),t('motion.favorites')]),
          value.motion?h('button',{key:'stop',type:'button',className:'dgp-button',onClick:()=>void manager.command('stopMotion')},t('local.stopMotion')):null]),
        value.motion?h('p',{key:'playing',role:'status'},t(value.motion.phase==='playing'?'local.motionPlaying':'local.motionLoading')+' · '+value.motion.name):null,
        h('div',{key:'list',style:{maxHeight:'22rem',overflowY:'auto'}},rows.map(i=>{const star=favorites.has(i.key);return h('div',{key:i.id,className:'dgp-row'},[
          h('button',{key:'play',type:'button',className:'dgp-button',disabled:!ready||busy||!safe||!i.enabled,title:i.error??t('local.playMotion'),onClick:()=>void manager.command({type:'playMotion',catalogGeneration:catalog.generation,motionId:i.id})},'▷ '+label(i)),
          h('span',{key:'group',className:'dgp-hint'},i.error??(i.group!==i.name?i.group:'')),
          h('button',{key:'star',type:'button',className:'dgp-button',disabled:busy||!i.key,title:t(star?'motion.unstar':'motion.star'),'aria-label':t(star?'motion.unstar':'motion.star')+' '+label(i),'aria-pressed':star,onClick:()=>void manager.command({type:'favoriteMotion',catalogGeneration:catalog.generation,motionId:i.id,favorite:!star,revision:value.revision})},star?'★':'☆')])})),
        rows.length?null:h('p',{key:'empty',className:'dgp-hint'},t(!catalog?'local.motionUnread':items.length?'motion.empty':'local.motionEmpty'))])
    }
    Object.assign(zh, {
      'local.discovering':'读取模型包','local.selectingModel':'验证所选模型','local.readingAdapter':'读取模型参数',
      'local.modelChoice':'请选择要导入的模型','local.modelChoose':'确认导入所选模型','local.modelCancel':'取消选择',
      'local.modelCandidatesHint':'发现多个模型，请明确选择。旧模型会保留到新模型验证和保存成功。',
      'local.adapterTitle':'全局参数适配','local.adapterUnsaved':'全局适配尚未保存，请先重试保存，再切换模型。','local.adapterEffective':'当前模型生效：','local.adapterFallback':'全局选项不兼容，当前模型自动兜底：','local.refreshAdapter':'读取模型参数','local.adapterHint':'参数选择、反向和手部样式由所有模型共用。不兼容项目自动识别兜底，不会改写全局选择。读取参数不会显示桌宠。',
      'local.adapterUnavailable':'当前显示程序不支持参数适配，请更新并重启宿主；键盘后备不提供这些能力。',
      'local.adapterUnread':'尚未读取当前模型参数。','local.adapterSave':'保存适配','local.adapterReset':'恢复自动识别',
      'local.adapterNone':'不启用','local.adapterReverse':'反向','local.adapterAuto':'自动识别','local.adapterManual':'手动适配','local.adapterJson':'适配 JSON',
      'local.adapterMissing':'模型没有提供对应能力','local.adapterInvisible':'参数存在，但没有可见效果','local.adapterReserved':'该参数由键鼠联动使用',
      'local.adapterStyle':'手部图片样式','local.adapterStyle.default':'原包默认','local.adapterStyle.labels':'有按键显示','local.adapterStyle.no-labels':'无按键显示',
      'local.adapterInputs':'键鼠联动','local.adapterEffects':'自动效果','local.adapterDraft':'有未保存的适配修改。',
      'local.adapterChanged':'模型或参数目录已变化，未保存的修改已清除，请确认后重新设置。','local.adapterStale':'模型或参数目录已变化，请重新读取参数后再保存。',
      'local.adapterBounds':'范围／默认值','local.adapter.role.keyboard':'键盘按下','local.adapter.role.mouseX':'鼠标横向移动','local.adapter.role.mouseY':'鼠标纵向移动',
      'local.adapter.role.left':'鼠标左键','local.adapter.role.right':'鼠标右键','local.adapter.role.middle':'鼠标中键','local.adapter.role.wheel':'滚轮',
      'local.adapter.role.blink':'眨眼（可多选）','local.adapter.role.breath':'呼吸','local.adapter.role.headX':'头部左右','local.adapter.role.headY':'头部上下','local.adapter.role.headZ':'头部倾斜',
      'local.adapter.role.bodyX':'身体左右','local.adapter.role.bodyY':'身体反馈','local.adapter.role.bodyZ':'身体倾斜',
      'local.modelStale':'候选模型或资源已变化，请重新导入。','local.modelResourcesStale':'模型资源已变化，请重新读取或加载。',
    })
    Object.assign(en, {
      'local.discovering':'Reading model package','local.selectingModel':'Validating selected model','local.readingAdapter':'Reading model parameters',
      'local.modelChoice':'Choose a model to import','local.modelChoose':'Import selected model','local.modelCancel':'Cancel selection',
      'local.modelCandidatesHint':'Multiple models were found. Select explicitly; the previous model remains until validation and saving succeed.',
      'local.adapterTitle':'Global model adaptation','local.adapterUnsaved':'Global adaptation is not saved. Retry saving before switching models.','local.adapterEffective':'Effective on this model:','local.adapterFallback':'Global setting unavailable; model fallback:','local.refreshAdapter':'Read model parameters','local.adapterHint':'Bindings, reversal and hand artwork are shared by all models. Unsupported settings fall back without changing global preferences. Reading parameters never shows the pet.',
      'local.adapterUnavailable':'This display runtime does not provide adaptation. Update and restart the Host; keyboard fallback has no parameter catalog.',
      'local.adapterUnread':'Current model parameters have not been read.','local.adapterSave':'Save adaptation','local.adapterReset':'Restore automatic detection',
      'local.adapterNone':'Disabled','local.adapterReverse':'Reverse','local.adapterAuto':'Automatic','local.adapterManual':'Manual','local.adapterJson':'Adapter JSON',
      'local.adapterMissing':'Not provided by the model','local.adapterInvisible':'Parameter exists but has no visible effect','local.adapterReserved':'Parameter is owned by input',
      'local.adapterStyle':'Hand artwork','local.adapterStyle.default':'Original','local.adapterStyle.labels':'Key labels','local.adapterStyle.no-labels':'No key labels',
      'local.adapterInputs':'Input feedback','local.adapterEffects':'Automatic effects','local.adapterDraft':'Adaptation changes have not been saved.',
      'local.adapterChanged':'The model/catalog changed; unsaved changes were cleared. Review the current model before editing.','local.adapterStale':'The model/catalog changed. Read the parameters again before saving.',
      'local.adapterBounds':'Range / default','local.adapter.role.keyboard':'Keyboard press','local.adapter.role.mouseX':'Mouse horizontal','local.adapter.role.mouseY':'Mouse vertical',
      'local.adapter.role.left':'Left mouse button','local.adapter.role.right':'Right mouse button','local.adapter.role.middle':'Middle mouse button','local.adapter.role.wheel':'Wheel',
      'local.adapter.role.blink':'Blink (multiple parameters)','local.adapter.role.breath':'Breathing','local.adapter.role.headX':'Head left/right','local.adapter.role.headY':'Head up/down','local.adapter.role.headZ':'Head tilt',
      'local.adapter.role.bodyX':'Body left/right','local.adapter.role.bodyY':'Body feedback','local.adapter.role.bodyZ':'Body tilt',
      'local.modelStale':'Model candidates/resources changed. Import again.','local.modelResourcesStale':'Model resources changed. Read or reload them again.',
    })
    function ModelCandidateControls({manager,state,value,t}) {
      const catalog=value.modelCatalog,items=catalog?.items??[],[selection,setSelected]=React.useState({generation:null,id:''}),id=React.useId()
      const selected=selection.generation===catalog?.generation?selection.id:''
      React.useEffect(()=>setSelected({generation:catalog?.generation,id:''}),[catalog?.generation])
      if(!catalog)return null
      const busy=!!state.pending||value.loading,enabled=state.status==='ready'&&value.enabled&&value.capabilities?.picker,chosen=items.find(x=>x.id===selected)
      return h('div',{className:'dgp-list','aria-label':t('local.modelChoice')},[
        h('p',{key:'hint',className:'dgp-hint'},t('local.modelCandidatesHint')),
        h('div',{key:'choices',className:'dgp-row dgp-localButtons'},[
          h('label',{key:'label',className:'dgp-label',htmlFor:id},t('local.modelChoice')),
          h('select',{key:'model-select',id,className:'dgp-input',value:selected,disabled:!enabled||busy,onChange:event=>setSelected({generation:catalog.generation,id:event.target.value})},[
            h('option',{key:'empty',value:''},t('local.modelChoice')),...items.map(item=>h('option',{key:item.id,value:item.id,disabled:!item.enabled},item.name+(item.enabled?'':' · '+item.error))),
          ]),
          h('button',{key:'model-confirm',className:'dgp-button',type:'button',disabled:!enabled||busy||!chosen?.enabled,onClick:()=>void manager.command({type:'selectModel',catalogGeneration:catalog.generation,modelId:chosen.id,revision:value.revision})},t('local.modelChoose')),
          h('button',{key:'model-cancel',className:'dgp-button',type:'button',disabled:state.status!=='ready',onClick:()=>void manager.command('cancelLoad')},t('local.modelCancel')),
        ]),
      ])
    }
    Object.assign(zh,{
      'local.adapterAutoSave':'修改会自动应用并保存；看到“已保存”后可退出或重启。',
      'local.adapterPending':'待保存的适配修改','local.adapterSaving':'正在保存适配设置…','local.adapterSaved':'适配设置已保存。',
      'local.adapterSaveFailed':'适配设置保存失败，修改尚未保存。','local.adapterRetry':'重试保存',
      'local.adapterChanged':'模型或参数目录已变化，未保存的修改未重放。请确认当前模型后重新设置。',
    })
    Object.assign(en,{
      'local.adapterAutoSave':'Changes are applied and saved automatically. Wait for “Saved” before exiting or restarting.',
      'local.adapterPending':'Unsaved adaptation changes','local.adapterSaving':'Saving adaptation…','local.adapterSaved':'Adaptation saved.',
      'local.adapterSaveFailed':'Adaptation could not be saved. Your changes are not saved.','local.adapterRetry':'Retry saving',
      'local.adapterChanged':'The model or parameter directory changed. Unsaved edits were not replayed; review the current model before editing.',
    })
    function ModelAdapterControls({manager,state,value,t}) {
      const catalog=value.adapterCatalog,id=React.useId(),save=state.adapterSave??emptyAdapterSave()
      const desired=globalAdapter(value)
      const draft=save.identity===adapterIdentity(value)&&(save.status==='saving'||save.catalogGeneration===catalog?.generation)?save.draft:{}
      const supported=state.status==='ready'&&value.capabilities?.management&&value.capabilities?.adaptation,enabled=supported&&value.enabled
      const busy=!!state.pending&&state.pending!=='adapter'||value.loading||!!value.motion||!!value.previewing
      const reason=state.status!=='ready'?'local.unavailable':!value.enabled?'local.disabled':!supported?'local.adapterUnavailable':busy?'local.importBusy':null
      const setBinding=(kind,role,binding)=>void manager.set('modelAdapter',{catalogGeneration:catalog.generation,[kind]:{[role]:binding}})
      const changed=Object.keys(draft).length>0,parameters=catalog?.parameters??[],inputOwners=new Set()
      for(const input of catalog?.inputs??[]){const own=Object.prototype.hasOwnProperty.call(draft.bindings??{},input.role),binding=own?draft.bindings[input.role]:input;if(binding!==null&&(binding?.id??input.id))inputOwners.add(binding?.id??input.id)}
      const errorText=error=>error==='Parameter has no visible effect in this model'?t('local.adapterInvisible'):error==='Parameter is owned by input'?t('local.adapterReserved'):error?.startsWith('Model does not provide')?t('local.adapterMissing'):error
      const row=(kind,current)=>{
        const own=Object.prototype.hasOwnProperty.call(draft[kind]??{},current.role),binding=own?draft[kind][current.role]:desired[kind]?.[current.role],multiple=kind==='effects'&&current.role==='blink'
        const selected=kind==='bindings'?(binding?.id??''):(binding?.ids??[]),ids=Array.isArray(selected)?selected:selected?[selected]:[],reverse=binding?.reverse===true,automatic=binding!==null&&!ids.length,selectId=id+'-'+kind+'-'+current.role
        const label=parameter=>parameter.name===parameter.id?parameter.id:parameter.name+' ('+parameter.id+')'
        const choices=parameters.map(p=>h('option',{key:p.id,value:p.id,disabled:p.min===p.max||p.id==='Paramshuiying'||kind==='effects'&&inputOwners.has(p.id)},label(p)))
        for(const missing of ids.filter(pid=>!parameters.some(p=>p.id===pid)))choices.push(h('option',{key:missing,value:missing,disabled:true},missing+' · '+t('local.adapterMissing')))
        const change=event=>{const picks=multiple?Array.from(event.target.selectedOptions??[],o=>o.value):[event.target.value];const clean=picks.filter(Boolean);setBinding(kind,current.role,picks.includes('@auto')?{reverse}:picks.includes('')||!clean.length?null:kind==='bindings'?{id:clean[0],reverse}:{ids:clean,reverse})}
        const flip=event=>setBinding(kind,current.role,automatic?{reverse:event.target.checked}:!ids.length?null:kind==='bindings'?{id:ids[0],reverse:event.target.checked}:{ids:[...ids],reverse:event.target.checked})
        return h('div',{key:kind+'-'+current.role,className:'dgp-row dgp-adapterRow'},[
          h('div',{key:'text',className:'dgp-text'},[h('label',{key:'label',className:'dgp-label',htmlFor:selectId},t('local.adapter.role.'+current.role)),h('span',{key:'source',className:'dgp-hint'},own?t('local.adapterPending'):t('local.adapter'+(binding===null||binding?.id||binding?.ids?'Manual':'Auto'))),h('span',{key:'effective',className:'dgp-hint'},t('local.adapterEffective')+' '+(current.id??current.ids?.join(', ')??t('local.adapterNone'))),!own&&current.error?h('span',{key:'error',className:'dgp-hint'},errorText(current.error)):null]),
          h('div',{key:'actions',className:'dgp-actions dgp-adapterActions'},[
            h('select',{key:'parameter',id:selectId,className:'dgp-input',multiple,value:multiple?(automatic?['@auto']:ids.length?ids:['']):automatic?'@auto':ids[0]??'',disabled:!enabled||busy,onChange:change},[h('option',{key:'auto',value:'@auto'},t('local.adapterAuto')),h('option',{key:'none',value:''},t('local.adapterNone')),...choices]),
            h('label',{key:'reverse',className:'dgp-hint'},[h('input',{key:'check',type:'checkbox',checked:reverse,disabled:!enabled||busy||binding===null,onChange:flip}),t('local.adapterReverse')]),
          ]),
        ])
      }
      return h('div',{className:'dgp-list','aria-label':t('local.adapterTitle')},[
        h('h4',{key:'title',className:'dgp-groupTitle'},t('local.adapterTitle')),h('p',{key:'hint',className:'dgp-hint'},t('local.adapterHint')),
        h('div',{key:'buttons',className:'dgp-row dgp-localButtons'},[
          h('button',{key:'adapter-read',type:'button',className:'dgp-button',disabled:!enabled||busy||save.status==='saving',title:reason?t(reason):undefined,onClick:()=>void manager.command('refreshAdapter')},t('local.refreshAdapter')),
          save.status==='failed'&&changed?h('button',{key:'adapter-retry',type:'button',className:'dgp-button',disabled:!enabled||busy||!catalog,onClick:()=>void manager.retryAdapter()},t('local.adapterRetry')):null,
          h('button',{key:'adapter-reset',type:'button',className:'dgp-button',disabled:!enabled||busy||!catalog||save.status==='saving',onClick:()=>void manager.set('modelAdapter',{catalogGeneration:catalog.generation,reset:true})},t('local.adapterReset')),
        ]),
        reason?h('p',{key:'reason',className:'dgp-status'},t(reason)):null,
        !catalog?h('p',{key:'unread',className:'dgp-hint'},t('local.adapterUnread')):[
          h('div',{key:'hand-style',className:'dgp-row'},[h('label',{key:'label',className:'dgp-label',htmlFor:id+'-style'},t('local.adapterStyle')),h('select',{key:'style',id:id+'-style',className:'dgp-input',value:draft.handStyle??desired.handStyle??'default',disabled:!enabled||busy||!value.capabilities?.handStyles,onChange:event=>void manager.set('modelAdapter',{catalogGeneration:catalog.generation,handStyle:event.target.value})},['default','labels','no-labels'].map(style=>({id:style})).map(s=>h('option',{key:s.id,value:s.id,disabled:!(catalog.handStyles??[]).some(item=>item.id===s.id)},t('local.adapterStyle.'+s.id))))]),
          h('h4',{key:'inputs',className:'dgp-groupTitle'},t('local.adapterInputs')),...(catalog.inputs??[]).map(i=>row('bindings',i)),
          h('h4',{key:'effects',className:'dgp-groupTitle'},t('local.adapterEffects')),...(catalog.effects??[]).map(e=>row('effects',e)),
          ...(catalog.fallbacks??[]).map((fallback,i)=>h('p',{key:'fallback-'+i,className:'dgp-status'},t('local.adapterFallback')+' '+t(fallback.kind==='handStyle'?'local.adapterStyle':'local.adapter.role.'+fallback.role)+' → '+(Array.isArray(fallback.effective)?fallback.effective.join(', '):fallback.effective??t('local.adapterNone')))),
          ...(catalog.warnings??[]).map((warning,i)=>h('p',{key:'warning-'+i,className:'dgp-hint'},warning)),
        ],
        h('p',{key:'adapter-status',className:'dgp-status'+(['failed','conflict'].includes(save.status)?' dgp-error':''),'aria-live':'polite',role:['failed','conflict'].includes(save.status)?'alert':'status'},
          save.status==='saving'?t('local.adapterSaving'):save.status==='saved'?t('local.adapterSaved'):save.status==='conflict'?t('local.adapterChanged'):save.status==='failed'?t('local.adapterSaveFailed')+' '+(save.error?.message??''):t('local.adapterAutoSave')),
      ])
    }
    Object.assign(zh,{
      'local.library':'我的桌宠','local.libraryHint':'添加的模型复制到本机模型库。点击选择立即显示，重启自动恢复。',
      'local.pluginReloadRequired':'主程序仍在使用旧版插件。请完全退出 DeepSeek Harness（包括托盘后台），再重新启动后添加 ZIP 模型。','local.discoveringModels':'正在扫描 ZIP 中的模型…','local.addLibraryZip':'添加 ZIP 模型','local.zipHint':'ZIP 内需包含 .model3.json 及配套模型资源；添加不会切换当前桌宠。','local.addLibraryFile':'添加模型／ZIP','local.addLibraryFolder':'添加模型文件夹','local.libraryChoose':'选择并显示','local.libraryCurrent':'当前桌宠',
      'local.libraryDisplaying':'正在显示','local.libraryRemove':'移除','local.libraryRemoveConfirm':'从模型库移除？原始模型文件不会被删除：',
      'local.libraryAddSelected':'添加勾选模型','local.libraryCandidates':'选择要加入模型库的模型','local.libraryCandidateHint':'默认勾选有效模型；添加不会替换当前桌宠。',
      'local.libraryLimit':'最多 32 个桌宠，包含默认模型。','local.libraryUnavailable':'模型库功能需要 0.3.0 运行时，请更新并重启宿主。',
      'local.libraryHidden':'已选中 · 未显示','local.libraryMissing':'托管资源缺失，请重新添加','local.libraryConflict':'模型库已被其他操作更新，请刷新后重试。',
      'local.libraryAdvanced':'高级：手动参数、动作与显示','local.copyingModels':'正在复制并校验模型…','local.selectingLibrary':'正在切换桌宠…',
      'local.removingModel':'正在移除桌宠…','local.libraryModelView':'桌宠视图','local.libraryKeyboardView':'键盘视图',
    })
    Object.assign(en,{
      'local.library':'My desktop pets','local.libraryHint':'Models are copied into a local library. Select to show immediately; your last pet returns after restart.',
      'local.pluginReloadRequired':'The Host is still using an older plugin. Fully exit DeepSeek Harness, including the tray background process, then restart it before adding ZIP models.','local.discoveringModels':'Scanning models in the ZIP…','local.addLibraryZip':'Add ZIP model','local.zipHint':'Include .model3.json and its resources in the ZIP. Adding does not switch the current pet.','local.addLibraryFile':'Add model / ZIP','local.addLibraryFolder':'Add model folder','local.libraryChoose':'Select and show','local.libraryCurrent':'Current pet',
      'local.libraryDisplaying':'Showing','local.libraryRemove':'Remove','local.libraryRemoveConfirm':'Remove from the library? Original files will not be deleted:',
      'local.libraryAddSelected':'Add checked models','local.libraryCandidates':'Choose models to add','local.libraryCandidateHint':'Valid models are checked by default. Adding does not replace your current pet.',
      'local.libraryLimit':'Up to 32 pets including the default model.','local.libraryUnavailable':'The library requires the 0.3.0 runtime. Update and restart the Host.',
      'local.libraryHidden':'Selected · hidden','local.libraryMissing':'Managed files are missing; add the model again','local.libraryConflict':'The library changed elsewhere. Refresh and retry.',
      'local.libraryAdvanced':'Advanced: manual parameters, motions and display','local.copyingModels':'Copying and validating models…','local.selectingLibrary':'Switching desktop pet…',
      'local.removingModel':'Removing desktop pet…','local.libraryModelView':'Pet view','local.libraryKeyboardView':'Keyboard view',
    })
    function LibraryCandidateControls({manager,state,value,t}) {
      const catalog=value.libraryCatalog,[draft,setDraft]=React.useState({generation:null,ids:[]})
      if(!catalog)return null
      const items=catalog.items??[],ids=draft.generation===catalog.generation?draft.ids:items.filter(i=>i.enabled).slice(0,31).map(i=>i.id)
      const busy=!!state.pending||value.loading,ready=state.status==='ready'
      const toggle=(id,checked)=>setDraft({generation:catalog.generation,ids:checked?[...ids.filter(x=>x!==id),id]:ids.filter(x=>x!==id)})
      return h('fieldset',{className:'dgp-libraryCandidates'},[
        h('legend',{key:'title',className:'dgp-label'},t('local.libraryCandidates')),
        h('p',{key:'hint',className:'dgp-hint'},t('local.libraryCandidateHint')),
        ...items.map(item=>h('label',{key:item.id,className:'dgp-libraryCandidate'},[
          h('input',{key:'check',type:'checkbox',checked:ids.includes(item.id),disabled:!ready||busy||!item.enabled,onChange:e=>toggle(item.id,e.target.checked)}),
          h('span',{key:'name',className:'dgp-text'},[h('span',{key:'label'},item.name),h('span',{key:'detail',className:'dgp-hint'},item.error??item.entry)]),
        ])),
        h('div',{key:'actions',className:'dgp-localButtons'},[
          h('button',{key:'library-add-confirm',type:'button',className:'dgp-button',disabled:!ready||busy||!ids.length||ids.length>31,onClick:()=>void manager.command({type:'addLibraryModels',catalogGeneration:catalog.generation,modelIds:ids,libraryRevision:value.modelLibrary?.revision??0})},t('local.libraryAddSelected')),
          h('button',{key:'library-cancel',type:'button',className:'dgp-button',disabled:!ready,onClick:()=>void manager.command('cancelLoad')},t('local.modelCancel')),
        ]),
      ])
    }
    Object.assign(zh,{'local.watermarkTitle':'作者授权水印','local.watermarkHint':'仅对已获许可并验证过的清宵、达妮娅生效；原模型资源保持不变。','local.watermarkHidden':'水印已隐藏','local.watermarkDefault':'作者默认水印','local.watermarkHide':'隐藏水印','local.watermarkRestore':'恢复作者默认','local.watermarkUnsupported':'此模型没有获授权并验证的水印开关。','local.watermarkReason.not_authorized':'该模型版本不在本次许可和验证范围内。','local.watermarkReason.parameter_mismatch':'水印参数定义与已验证版本不一致。','local.watermarkReason.validation_failed':'水印开关验证未通过，保持作者默认。','local.watermarkOld':'需要支持作者授权水印的显示程序；重新加载插件或重启宿主后生效。','local.watermarkBlocked':'请先结束动作、预览、调整或恢复已确认的输入状态。'})
    Object.assign(en,{'local.watermarkTitle':'Authorized watermark','local.watermarkHint':'Only verified, author-permitted Qingxiao and Daniya models. Original assets stay unchanged.','local.watermarkHidden':'Watermark hidden','local.watermarkDefault':'Author default watermark','local.watermarkHide':'Hide watermark','local.watermarkRestore':'Restore author default','local.watermarkUnsupported':'No authorized and verified watermark switch for this model.','local.watermarkReason.not_authorized':'These model bytes are outside the authorized and verified list.','local.watermarkReason.parameter_mismatch':'Watermark parameter definition differs from the verified version.','local.watermarkReason.validation_failed':'Watermark validation failed; author defaults are retained.','local.watermarkOld':'Requires a watermark-capable display runtime. Reload the plugin or restart the Host.','local.watermarkBlocked':'Finish motion, preview or adjustment, or restore confirmed input state.'})
    function ModelWatermarkControls({manager,state,value,t}){
      const catalog=value.adapterCatalog,w=catalog?.watermark,supported=value.capabilities?.watermark===true;
      const busy=!!state.pending||value.loading||!!value.motion||!!value.previewing||value.watermarkBlocked;
      const enabled=state.status==='ready'&&supported&&value.enabled&&value.modelLoaded&&!busy&&w?.supported;
      return h('div',{className:'dgp-list dgp-watermarkCard',role:'group','aria-label':t('local.watermarkTitle')},[
        h('h4',{key:'title',className:'dgp-groupTitle'},t('local.watermarkTitle')),
        h('p',{key:'hint',className:'dgp-hint'},t('local.watermarkHint')),
        h('p',{key:'status',className:'dgp-status','aria-live':'polite'},t(!supported?'local.watermarkOld':!catalog?'local.adapterUnread':!w?.supported?(w?.reason?'local.watermarkReason.'+w.reason:'local.watermarkUnsupported'):w.mode==='hidden'?'local.watermarkHidden':'local.watermarkDefault')),
        supported&&!catalog?h('button',{key:'read',type:'button',className:'dgp-button',disabled:!value.enabled||busy,onClick:()=>void manager.command('refreshAdapter')},t('local.refreshAdapter')):null,
        w?.supported?h('div',{key:'buttons',className:'dgp-localButtons'},[
          h('button',{key:'hide',type:'button',className:'dgp-button',disabled:!enabled||w.mode==='hidden',onClick:()=>void manager.set('modelWatermark',{catalogGeneration:catalog.generation,mode:'hidden'})},t('local.watermarkHide')),
          h('button',{key:'restore',type:'button',className:'dgp-button',disabled:!enabled||w.mode==='default',onClick:()=>void manager.set('modelWatermark',{catalogGeneration:catalog.generation,mode:'default'})},t('local.watermarkRestore')),
        ]):null,
        value.watermarkBlocked?h('p',{key:'blocked',className:'dgp-hint'},t('local.watermarkBlocked')):null,
      ])
    }
    function PetBinding({config,id,t}){
      const [error,setError]=React.useState(''),[saving,setSaving]=React.useState(false),controller=config.controller,state=config.state,p=readPersona(state.value?.persona)
      const set=async target=>{setError('');setSaving(true);const previous=personaWrites.get(controller),before=p.petLinks?.[id];const commit=async()=>{const s=controller.getSnapshot();if(s.status!=='ready'||s.writable===false)throw Error(t('persona.readOnly'));const v=validatePersona(s.value?.persona??emptyPersona());if(v.petLinks?.[id]!==before||target&&!v.profiles.some(c=>c.id===target))throw Error(t('persona.conflict'));const links={...v.petLinks};if(target)links[id]=target;else delete links[id];if(!await controller.set('persona',validatePersona({...v,petLinks:links})))throw Error(t('persona.saveFailed'))};const task=previous?previous.catch(()=>{}).then(commit):commit();personaWrites.set(controller,task);try{await task}catch(e){setError(e.message)}finally{if(personaWrites.get(controller)===task)personaWrites.delete(controller);setSaving(false)}}
      return h('label',{className:'dgp-text'},[t('persona.link'),h('select',{key:'select',className:'dgp-input',disabled:saving||state.writable===false||state.status!=='ready',value:p.petLinks?.[id]??'',onChange:e=>void set(e.target.value)},[h('option',{key:'none',value:''},t('persona.manual')),...p.profiles.map(c=>h('option',{key:c.id,value:c.id},c.name))]),error?h('span',{key:'error',role:'alert'},error):null])
    }
    function ModelLibraryControls({manager,state,value,t,config}) {
      const library=value.modelLibrary??{revision:0,items:[]},ready=state.status==='ready',busy=!!state.pending||value.loading||!!value.motion
      const addUnavailable=!ready?'local.unavailable':!value.capabilities?.library?'local.libraryUnavailable':value.capabilities?.picker===false?'local.pickerUnavailable':value.capabilities?.zipImport!==true?'local.pluginReloadRequired':busy?'local.importBusy':value.libraryError?'local.libraryConflict':null
      const canAdd=!addUnavailable
      const select=item=>void manager.command({type:'selectLibraryModel',modelId:item.id,libraryRevision:library.revision,revision:value.revision})
      const remove=item=>{if(globalThis.confirm?.(t('local.libraryRemoveConfirm')+' '+item.name)===true)void manager.command({type:'removeLibraryModel',modelId:item.id,libraryRevision:library.revision,revision:value.revision})}
      return h('div',{className:'dgp-library'},[
        h('div',{key:'heading',className:'dgp-row'},[
          h('div',{key:'text',className:'dgp-text'},[h('h4',{key:'title',className:'dgp-label'},t('local.library')),h('p',{key:'hint',className:'dgp-hint'},t('local.libraryHint'))]),
          h('div',{key:'add',className:'dgp-localButtons'},[h('button',{key:'addLibraryZip',type:'button',className:'dgp-button dgp-primary',disabled:!canAdd,title:addUnavailable?t(addUnavailable):undefined,onClick:()=>void manager.command('addLibraryZip')},t('local.addLibraryZip'))]),
        ]),
        ready&&!value.capabilities?.library?h('p',{key:'unsupported',className:'dgp-status'},t('local.libraryUnavailable')):null,
        h('p',{key:'zip-hint',className:'dgp-hint'},t('local.zipHint')),
        addUnavailable?h('p',{key:'add-reason',className:'dgp-status'},t(addUnavailable)):null,
        !library.items.length?h('p',{key:'empty',className:'dgp-empty'},t('page.emptyLibrary')):null,
        ['addLibraryZip','addLibraryModels'].includes(state.pending)?h('p',{key:'add-progress',className:'dgp-status','aria-live':'polite'},t(value.phase==='copyingModels'||state.pending==='addLibraryModels'?'local.copyingModels':value.phase==='discovering'?'local.discoveringModels':'local.picking')):null,
        state.failure&&['addLibraryZip','addLibraryModels'].includes(state.failure.action)?h('p',{key:'add-failure',className:'dgp-status dgp-error',role:'alert'},state.failure.code==='plugin_reload_required'?t('local.pluginReloadRequired'):state.failure.message):null,
        h('div',{key:'items',className:'dgp-libraryItems','aria-label':t('local.library')},library.items.map(item=>{
          const active=value.activeModelId===item.id,showing=active&&value.visible&&value.view!=='keyboard'&&value.modelLoaded===true&&value.renderer==='live2d'
          return h('article',{key:item.id,className:'dgp-row dgp-libraryItem'+(active?' dgp-libraryActive':'')},[
            h('span',{key:'avatar',className:'dgp-libraryAvatar','aria-hidden':true},'🐾'),
            h('div',{key:'text',className:'dgp-text'},[
              h('span',{key:'name',className:'dgp-label',title:item.name},item.name),
              h('span',{key:'status',className:'dgp-hint'},!item.available?t('local.libraryMissing'):active?t(showing?'local.libraryDisplaying':'local.libraryHidden'):item.entry??t('local.default')),
              active?h('span',{key:'badge',className:'dgp-libraryBadge'},t('local.libraryCurrent')):null,
            ]),
            h('div',{key:'actions',className:'dgp-localButtons'},[
              config?h(PetBinding,{key:'persona',id:item.id,config,t}):null,
              h('button',{key:'library-select-'+item.id,type:'button',className:'dgp-button',disabled:!ready||!value.enabled||!value.capabilities?.library||busy||!item.available||!!value.libraryError||showing,'aria-pressed':active,title:!value.enabled?t('local.disabled'):!item.available?t('local.libraryMissing'):undefined,onClick:()=>select(item)},t(showing?'local.libraryDisplaying':'local.libraryChoose')),
              !item.builtin?h('button',{key:'library-remove-'+item.id,type:'button',className:'dgp-button',disabled:!ready||busy||!!value.libraryError,onClick:()=>remove(item)},t('local.libraryRemove')):null,
            ]),
          ])
        })),
        h(LibraryCandidateControls,{key:'candidates',manager,state,value,t}),
        (!value.libraryCatalog&&(value.loading||['selectLibraryModel','addLibraryModels','addLibraryFile','addLibraryFolder','addLibraryZip','show','retryDisplay'].includes(state.pending)))?h('button',{key:'library-stop-load',type:'button',className:'dgp-button',disabled:!ready,onClick:()=>void manager.command('cancelLoad')},t('local.modelCancel')):null,
        value.libraryError?h('p',{key:'error',className:'dgp-status dgp-error',role:'alert'},value.libraryError):null,
        h('p',{key:'limit',className:'dgp-hint'},t('local.libraryLimit')),
      ])
    }
    function ControlDisplaySettings({manager,state,value,t}) {
      const id=React.useId(),modeId=id+'-mode',modeLabel=id+'-mode-label',infoLabel=id+'-info-label'
      const prefs=value.preferences??{},pending=Boolean(state.pending)||value.loading,ready=state.status==='ready'
      const modeSupported=ready&&value.capabilities?.adaptiveControl===true,textSupported=ready&&value.capabilities?.modelInfoVisibility===true
      return h('div',{className:'dgp-controlDisplay'},[
        h('div',{key:'mode',className:'dgp-row'},[
          h('div',{key:'text',className:'dgp-text'},[h('label',{key:'label',id:modeLabel,htmlFor:modeId,className:'dgp-label'},t('local.controlMode')),h('span',{key:'hint',className:'dgp-hint'},t(modeSupported?'local.controlModeHint':'local.controlModeUnsupported'))]),
          h('select',{key:'select',id:modeId,className:'dgp-select',value:prefs.controlMode??'ai-only',disabled:!ready||pending||(!modeSupported&&prefs.controlMode!=='adaptive'),'aria-labelledby':modeLabel,onChange:e=>void manager.set('controlMode',e.target.value)},['ai-only','adaptive'].map(mode=>h('option',{key:mode,value:mode,disabled:mode==='adaptive'&&!modeSupported},t('local.controlMode.'+mode)))),
        ]),
        h('div',{key:'textVisible',className:'dgp-row'},[
          h('div',{key:'text',className:'dgp-text'},[h('span',{key:'label',id:infoLabel,className:'dgp-label'},t('local.modelInfoVisible')),h('span',{key:'hint',className:'dgp-hint'},t('local.modelInfoVisibleHint'))]),
          h(SwitchControl,{key:'switch',checked:prefs.modelInfoVisible??true,disabled:!textSupported||pending,labelId:infoLabel,onChange:visible=>void manager.set('modelInfoVisible',visible)}),
        ]),
      ])
    }

    function OverlayControls({manager,t,section='all',onManageModels,config}) {
      const state=React.useSyncExternalStore(manager.subscribe,manager.getSnapshot,manager.getSnapshot)
      const value=state.value??{},prefs=value.preferences??{},ready=state.status==='ready',supported=ready&&value.capabilities?.management
      const enabled=supported&&value.enabled,processing=Boolean(state.pending)||value.loading
      const command=action=>void manager.command(action),importUnavailable=modelImportUnavailable(state)
      const button=(action,disabled=false,reason,primary=false)=>h('button',{key:action,type:'button',className:'dgp-button'+(primary?' dgp-primary':''),disabled:!ready||disabled,title:reason?t(reason):undefined,onClick:()=>command(action)},t('local.'+action))
      const error=state.failure?.code==='adapter_unsaved'?t('local.adapterUnsaved'):state.failure?.code==='stale_adapter_catalog'?t('local.adapterStale'):state.failure?.code==='stale_model_catalog'?t('local.modelStale'):state.failure?.code==='stale_model_resources'?t('local.modelResourcesStale'):state.failure?.code==='stale_motion_catalog'?t('local.motionStale'):state.failure?.code==='library_conflict'?t('local.libraryConflict'):state.failure?.code==='preference_conflict'?t('local.conflict'):state.failure?.code==='unsafe_preview'?t('local.unsafe'):(typeof state.failure==='string'?state.failure:state.failure?.message)
      const file=(label,path,actions)=>h('div',{key:label,className:'dgp-row dgp-localFile'},[
        h('div',{key:'text',className:'dgp-text'},[h('span',{key:'label',className:'dgp-label'},t('local.'+label)),h('span',{key:'path',className:'dgp-path',title:path??''},path??t(label==='image'?'local.emptyImage':'local.default'))]),
        h('div',{key:'actions',className:'dgp-localButtons'},actions),
      ])
      const card=(key,title,children,hint)=>h('section',{key,className:'dgp-group','aria-label':t(title)},[
        h('h3',{key:'title',className:'dgp-groupTitle'},t(title)),
        hint?h('p',{key:'hint',className:'dgp-hint'},t(hint)):null,
        h('div',{key:'body',className:'dgp-list'},children),
      ])
      const ranges=keys=>keys.map(key=>{
        const spec={widthDip:{min:220,max:1000,fallback:420},keyboardWidthDip:{min:450,max:1350,fallback:900},opacity:{min:45,max:100,fallback:1}}[key]
        return h(LocalRange,{key,manager,spec:{key,...spec},value:prefs[key]??spec.fallback,disabled:!supported||value.loading,t,resetToken:JSON.stringify(state.failure)})
      })
      const cancelable=value.loading||Boolean(value.modelCatalog)||Boolean(value.libraryCatalog)||['importProfile','importKeyboardImage','importModelFile','importModelFolder','selectModel','selectLibraryModel','addLibraryModels','addLibraryFile','addLibraryFolder','addLibraryZip','show','retryDisplay','reloadModel'].includes(state.pending)
      const currentName=value.modelName??value.modelLibrary?.items?.find(item=>item.id===value.activeModelId)?.name??t('local.default')
      const status=h('section',{key:'runtime',className:'dgp-runtime','aria-label':t('local.title')},[
        h('div',{key:'heading',className:'dgp-runtimeHeading'},[
          h('div',{key:'identity',className:'dgp-text'},[
            h('span',{key:'eyebrow',className:'dgp-eyebrow'},t('page.currentModel')),
            h('strong',{key:'model',className:'dgp-modelName',title:value.modelPath??prefs.modelPath??''},currentName),
          ]),
          h('div',{key:'state',className:'dgp-state','aria-live':'polite'},[
            h('span',{key:'phase',className:'dgp-badge'},ready?t('local.'+(value.phase??'not-started')):t('local.unavailable')),
            ready?h('span',{key:'visible',className:'dgp-hint'},[value.renderer??'—',' · ',t(value.visible?'local.visible':'local.hidden')]):null,
          ]),
        ]),
        h('p',{key:'feedback',className:'dgp-status','aria-live':'polite'},state.pending||value.loading||value.motion||value.previewing||value.adjusting
          ?[t('page.running'),' · ',state.pending?t('local.pending'):value.motion?t('local.motionPlaying'):value.previewing?t('local.preview'):value.adjusting?t('local.beginAdjust'):t('local.loading'),value.stage?' · '+t('local.stage.'+value.stage):'']
          :state.feedback?t('local.'+state.feedback):t('local.hint')),
        h('div',{key:'interrupts',className:'dgp-localButtons'},[
          cancelable?button('cancelLoad'):null,
          value.previewing&&!value.motion?button('stopPreview'):null,
          value.motion?button('stopMotion'):null,
          value.adjusting?button('endAdjust',!enabled||processing):null,
        ]),
        h('details',{key:'recovery',className:'dgp-recovery',open:Boolean(value.error||value.preferenceError)},[
          h('summary',{key:'title'},t('page.recovery')),
          h('div',{key:'actions',className:'dgp-localButtons'},[button('reloadModel',!enabled||!value.capabilities?.model||processing),button('retryDisplay',!value.enabled||processing)]),
          (!enabled||processing||!value.capabilities?.model)?h('p',{key:'reason',className:'dgp-hint'},t(!ready?'local.unavailable':!value.enabled?'local.disabled':processing?'local.importBusy':'local.runtimeLimit')):null,
        ]),
        !ready?h('p',{key:'unavailable',className:'dgp-status'},t('local.unavailable')):null,
        ready&&!value.enabled?h('p',{key:'disabled',className:'dgp-status'},t('local.disabled')):null,
        ready&&!supported?h('p',{key:'limit',className:'dgp-status'},t('local.runtimeLimit')):null,
        value.preferenceError||value.error?h('p',{key:'runtimeError',className:'dgp-status dgp-error',role:'alert'},value.preferenceError||value.error):null,
        error&&!['addLibraryZip','addLibraryModels'].includes(state.failure?.action)?h('p',{key:'error',className:'dgp-status dgp-error',role:'alert'},error):null,
      ])
      const common=h('div',{key:'common',className:'dgp-sectionStack'},[
        h('div',{key:'model-link',className:'dgp-modelShortcut'},[
          h('div',{key:'text',className:'dgp-text'},[h('span',{className:'dgp-eyebrow'},t('page.currentModel')),h('strong',{className:'dgp-label'},currentName)]),
          h('button',{key:'manage-models',type:'button',className:'dgp-button','data-dgp-navigation':true,onClick:()=>onManageModels?.()},t('page.manageModels')),
        ]),
        card('layout','page.display',[
          h('div',{key:'buttons',className:'dgp-row dgp-localButtons'},[
            button(value.visible?'hide':'show',!enabled||(processing&&!value.motion),null,true),
            !value.adjusting?button('beginAdjust',!enabled||processing):null,
            button('resetLayout',!supported||processing),
            button('preview',!value.enabled||!value.capabilities?.preview||processing),
          ]),
          (!enabled||processing)?h('p',{key:'operation-reason',className:'dgp-inlineHint'},t(!ready?'local.unavailable':!value.enabled?'local.disabled':processing?'local.importBusy':'local.runtimeLimit')):null,
          !value.capabilities?.preview?h('p',{key:'preview-reason',className:'dgp-inlineHint'},t('page.previewBlocked')):null,
          ...ranges(['widthDip','opacity']),
        ],'page.layoutHint'),
        card('control-display','page.behavior',[h(ControlDisplaySettings,{key:'controlDisplay',manager,state,value,t})]),
      ])
      const models=h('div',{key:'models',className:'dgp-sectionStack'},[
        h('section',{key:'library-card',className:'dgp-list','aria-label':t('local.library')},[h(ModelLibraryControls,{key:'library',manager,state,value,t,config})]),
        h('details',{key:'advanced',className:'dgp-libraryAdvanced'},[
          h('summary',{key:'summary'},t('page.modelAdvanced')),
          h(ModelAdapterControls,{key:'adapter',manager,state,value,t}),
        ]),
        h('details',{key:'adapter-file',className:'dgp-libraryAdvanced'},[
          h('summary',{key:'summary'},t('page.adapterFile')),
          h('p',{key:'hint',className:'dgp-inlineHint'},t('page.adapterFileHint')),
          file('profile',Object.keys(globalAdapter(value).bindings??{}).length?t('local.globalProfile'):prefs.profilePath,[button('importProfile',Boolean(importUnavailable),importUnavailable),button('clearProfile',!enabled||(!prefs.profilePath&&!Object.keys(globalAdapter(value).bindings??{}).length)||processing)]),
          importUnavailable?h('p',{key:'reason',className:'dgp-inlineHint'},t(importUnavailable)):null,
        ]),
        h('details',{key:'motion-advanced',className:'dgp-libraryAdvanced'},[
          h('summary',{key:'summary'},t('page.motionAdvanced')),
          h(MotionControls,{key:'motions',manager,state,value,t}),
        ]),
      ])
      const appearance=card('keyboard-image','page.keyboardImage',[
        file('image',prefs.keyboardImage,[button('importKeyboardImage',!enabled||processing),button('clearKeyboardImage',!enabled||!prefs.keyboardImage||processing)]),
        !enabled||processing?h('p',{key:'reason',className:'dgp-inlineHint'},t(!ready?'local.unavailable':!value.enabled?'local.disabled':processing?'local.importBusy':'local.runtimeLimit')):null,
        ...ranges(['keyboardWidthDip']),
      ])
      const sections={status,common,models,appearance}
      return section==='all'?h('div',{className:'dgp-sectionStack'},Object.values(sections)):sections[section]??null
    }

    Object.assign(zh, {"page.captureAdvanced":"截图设置","page.inputAdvanced":"输入时限与超时","page.diagnostics":"按需诊断","page.diagnosticsHint":"首次展开读取快照，点击刷新获取当前诊断。日常轮询保持轻量；样本不含画面、按键身份或输入文本。","page.refreshDiagnostics":"刷新诊断","page.noDiagnostics":"暂无样本；执行截图后刷新。","page.personaHelp":"生效范围与隐私","page.watermarkAdvanced":"作者授权水印","page.samples":"样本","page.duration":"耗时（毫秒）"})
    Object.assign(en, {"page.captureAdvanced":"Screenshot settings","page.inputAdvanced":"Input limits and timeouts","page.diagnostics":"On-demand diagnostics","page.diagnosticsHint":"A snapshot is read on opening; use Refresh for current diagnostics. Routine polling stays lightweight. Samples contain no images, key identities or input text.","page.refreshDiagnostics":"Refresh diagnostics","page.noDiagnostics":"No samples yet; capture a frame and refresh.","page.personaHelp":"Scope and privacy","page.watermarkAdvanced":"Author-authorized watermark","page.samples":"Samples","page.duration":"Duration (ms)"})
    const CSS = `
.dgp-advanced{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}.dgp-advanced>summary{padding:14px 16px;cursor:pointer;font-weight:600;font-size:13px}.dgp-advanced[open]>summary{border-bottom:1px solid var(--dsw-alias-border-l1)}.dgp-advanced>summary:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-3px}.dgp-advanced>.dgp-group{border:0;margin:0}.dgp-diagnostics{padding:16px;display:flex;flex-direction:column;gap:12px}.dgp-diagnostics pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:240px;overflow:auto;font-size:12px}.dgp-timings{width:100%;font-size:12px;border-collapse:collapse}.dgp-timings th,.dgp-timings td{text-align:left;padding:7px 4px;border-bottom:1px solid var(--dsw-alias-border-l1);overflow-wrap:anywhere}

.dgp-persona{display:flex;flex-direction:column;gap:14px;min-width:0}.dgp-persona p,.dgp-persona h3,.dgp-persona h4{margin:0}.dgp-personaActivation{display:flex;align-items:center;gap:16px;padding:16px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}.dgp-personaLayout{display:grid;grid-template-columns:minmax(180px,240px) minmax(0,1fr);gap:16px;min-width:0}.dgp-personaList,.dgp-personaCard{display:flex;flex-direction:column;gap:12px;padding:16px;min-width:0;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}.dgp-personaListHeading{display:flex;align-items:center;justify-content:space-between;gap:8px}.dgp-personaItems{display:flex;flex-direction:column;gap:6px;max-height:420px;overflow:auto}.dgp-personaItem{display:flex;flex-direction:column;gap:4px;align-items:flex-start;text-align:left;font:inherit;font-size:13px;color:var(--dsw-alias-label-primary);background:transparent;border:1px solid transparent;border-radius:8px;padding:10px;cursor:pointer;overflow-wrap:anywhere}.dgp-personaSelected{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}.dgp-personaItem:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}.dgp-personaItem:disabled{opacity:.6;cursor:default}.dgp-persona .dgp-personaName{width:100%;text-align:left;padding:8px 10px}.dgp-personaPrompt{width:100%;min-height:220px;resize:vertical;padding:10px;font:inherit;font-size:13px;line-height:1.6;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);box-sizing:border-box}.dgp-personaPrompt:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}.dgp-personaPrompt:disabled{opacity:.6}.dgp-personaEditorStatus{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary)}.dgp-personaConfirm{padding:16px;border:1px solid var(--dsw-alias-brand-primary);border-radius:12px;background:var(--dsw-alias-bg-layer-2);display:flex;flex-direction:column;gap:12px}.dgp-personaPrivacy{padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px}.dgp-persona [data-persona-action=save],.dgp-persona [data-persona-action=use]{border-color:var(--dsw-alias-brand-primary)}.dgp-persona [data-persona-action=delete]{color:var(--dsw-alias-state-error-primary)}
@container dgp (max-width:640px){.dgp-personaLayout{grid-template-columns:minmax(0,1fr)}.dgp-personaItems{max-height:200px}.dgp-personaCard,.dgp-personaList{padding:12px}.dgp-personaEditorStatus{flex-wrap:wrap}}

.dgp-button{font:inherit;font-size:12px;padding:6px 10px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:8px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);cursor:pointer}.dgp-button:disabled{opacity:.5;cursor:default}.dgp-button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}.dgp-localButtons{display:flex;flex-wrap:wrap;gap:8px}.dgp-path{font-size:12px;line-height:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;color:var(--dsw-alias-label-secondary)}.dgp-localFile{align-items:center;flex-wrap:wrap}.dgp-localFile .dgp-text{min-width:200px}.dgp-localRange{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end;flex:1;min-width:240px}.dgp-localRange input[type=range]{flex:1;min-width:100px;max-width:280px;accent-color:var(--dsw-alias-brand-primary)}.dgp-localLabel{min-width:130px}.dgp-localStatus{align-items:center;flex-wrap:wrap}.dgp-adapterRow{flex-wrap:wrap}.dgp-adapterActions{flex-wrap:wrap;max-width:100%}.dgp-adapterActions select{max-width:400px;min-width:180px}.dgp-adapterActions select[multiple]{min-height:70px}.dgp-page{display:flex;flex-direction:column;gap:18px;max-width:960px;box-sizing:border-box;color:var(--dsw-alias-label-primary)}
.dgp-group{display:flex;flex-direction:column;gap:6px}
.dgp-library{padding:4px 0}.dgp-libraryItems{margin:0 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;overflow:hidden}.dgp-libraryItem{align-items:center;flex-wrap:wrap}.dgp-libraryActive{background:var(--dsw-alias-bg-layer-2)}.dgp-libraryAvatar{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:12px;background:var(--dsw-alias-bg-layer-2);font-size:23px}.dgp-libraryBadge{font-size:11px;color:var(--dsw-alias-brand-primary)}.dgp-libraryCandidates{margin:12px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px}.dgp-libraryCandidate{display:flex;align-items:flex-start;gap:10px;margin:10px 0;overflow-wrap:anywhere}.dgp-libraryAdvanced{margin:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px}.dgp-libraryAdvanced>summary{padding:12px;cursor:pointer}.dgp-library h4,.dgp-library p{margin:0}.dgp-library>.dgp-hint{padding:6px 16px}.dgp-library .dgp-localButtons{flex-wrap:wrap}.dgp-libraryItem .dgp-label{overflow-wrap:anywhere}.dgp-libraryCandidates{min-width:0}.dgp-groupTitle{font-size:13px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-secondary);margin:0}
.dgp-list{border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-1);overflow:hidden}
.dgp-row{display:flex;align-items:flex-start;gap:16px;padding:14px 16px;box-sizing:border-box}
.dgp-row + .dgp-row{border-top:0.5px solid var(--dsw-alias-border-l1)}
.dgp-text{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.dgp-label{font-size:14px;font-weight:500;line-height:22px;color:var(--dsw-alias-label-primary)}
.dgp-hint{font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dgp-actions{flex:none;display:flex;align-items:center;gap:10px;padding-top:2px}
.dgp-number{display:flex;flex-direction:column;align-items:flex-end;gap:4px}
.dgp-fieldError{font-size:12px;line-height:16px;max-width:190px;text-align:right;color:var(--dsw-alias-state-error-primary)}
.dgp-switch{flex:none;appearance:none;border:0.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);border-radius:999px;width:40px;height:22px;padding:2px;margin:0;cursor:pointer;display:inline-flex;align-items:center;transition:background .16s ease,border-color .16s ease;box-sizing:border-box}
.dgp-switch.dgp-on{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}
.dgp-knob{width:17px;height:17px;border-radius:999px;background:var(--dsw-alias-bg-base);box-shadow:0 1px 2px rgba(0,0,0,.24);transition:transform .16s ease;transform:translateX(0)}
.dgp-switch.dgp-on .dgp-knob{transform:translateX(18px)}
.dgp-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dgp-input,.dgp-select{font:inherit;font-size:13px;line-height:18px;padding:4px 8px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);border:0.5px solid var(--dsw-alias-border-l2);border-radius:8px;box-sizing:border-box}
.dgp-input{width:100px;text-align:right}
.dgp-select{width:150px;cursor:pointer}
.dgp-input:focus-visible,.dgp-select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.dgp-input.dgp-invalid{border-color:var(--dsw-alias-state-error-primary)}
.dgp-switch:disabled,.dgp-input:disabled,.dgp-select:disabled{opacity:.5;cursor:default}
.dgp-reset{font:inherit;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);background:none;border:0;padding:0;margin:0;cursor:pointer;text-decoration:underline}
.dgp-reset:hover{color:var(--dsw-alias-label-primary)}
.dgp-reset:disabled{opacity:.5;cursor:default;text-decoration:none}
.dgp-status{font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-secondary);margin:0}
.dgp-status.dgp-error{color:var(--dsw-alias-state-error-primary)}
.dgp-danger{display:flex;align-items:flex-start;gap:8px;padding:10px 14px;box-sizing:border-box;border:0.5px solid var(--dsw-alias-state-error-primary);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-error-primary);font-size:12.5px;line-height:18px}
.dgp-page{container-type:inline-size;container-name:dgp;width:100%;gap:20px;min-width:0;padding:2px 0 20px}
.dgp-page *{box-sizing:border-box}.dgp-page [hidden]{display:none!important}
.dgp-pageHeading,.dgp-runtimeHeading,.dgp-modelShortcut{display:flex;align-items:center;justify-content:space-between;gap:16px;min-width:0}
.dgp-pageHeading h2{margin:0;font-size:22px;line-height:30px;font-weight:650;letter-spacing:-.4px}.dgp-pageHeading p{margin:4px 0 0}
.dgp-saveState{font-size:12px;color:var(--dsw-alias-label-secondary);text-align:right;max-width:40%;flex-shrink:0}
.dgp-runtime{padding:18px 20px;display:flex;flex-direction:column;gap:10px;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);min-width:0}
.dgp-runtime .dgp-localButtons:empty{display:none}.dgp-eyebrow{font-size:11px;line-height:18px;color:var(--dsw-alias-label-secondary);letter-spacing:.4px}
.dgp-modelName{font-size:17px;line-height:24px;overflow-wrap:anywhere}.dgp-state{display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex-shrink:0;max-width:45%}
.dgp-badge{padding:3px 9px;border-radius:6px;font-size:12px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l1)}
.dgp-recovery{border-top:1px solid var(--dsw-alias-border-l1);padding-top:8px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dgp-recovery summary{cursor:pointer;width:fit-content}.dgp-recovery .dgp-localButtons{padding-top:10px}.dgp-recovery p{margin:8px 0 0}
.dgp-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:4px;border-radius:11px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1)}
.dgp-tab{font:inherit;font-size:13px;line-height:20px;border:1px solid transparent;border-radius:8px;padding:9px 8px;cursor:pointer;background:transparent;color:var(--dsw-alias-label-secondary);min-width:0;overflow-wrap:anywhere}
.dgp-tab[aria-selected=true]{color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.dgp-tab:hover{color:var(--dsw-alias-label-primary)}.dgp-tab:focus-visible,.dgp-tabPanel:focus-visible,.dgp-page summary:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dgp-tabPanel,.dgp-sectionStack{display:flex;flex-direction:column;gap:20px;min-width:0}.dgp-panelHint{margin:0;font-size:13px;color:var(--dsw-alias-label-secondary);line-height:20px}
.dgp-group{gap:9px;min-width:0}.dgp-groupTitle{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dgp-group>.dgp-hint{margin:0}.dgp-modelShortcut{border-left:3px solid var(--dsw-alias-brand-primary);padding:4px 0 4px 14px}
.dgp-primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);font-weight:600}
.dgp-button{min-height:34px;line-height:20px;max-width:100%;overflow-wrap:anywhere}.dgp-button:not(:disabled):hover{filter:brightness(.95)}
.dgp-label{overflow-wrap:anywhere}.dgp-row{min-width:0}.dgp-actions{flex-wrap:wrap;justify-content:flex-end;max-width:55%}.dgp-fieldError{overflow-wrap:anywhere}
.dgp-localFile .dgp-text{min-width:min(200px,100%)}.dgp-localRange{min-width:0}.dgp-localRange input[type=range]{min-width:80px}
.dgp-localLabel{min-width:110px}.dgp-select{max-width:100%}.dgp-path{overflow-wrap:anywhere}.dgp-inlineHint{margin:0;padding:0 16px 12px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.dgp-empty{margin:8px 16px;padding:18px;border:1px dashed var(--dsw-alias-border-l2);border-radius:10px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dgp-libraryAdvanced{margin:0;border-radius:12px;background:var(--dsw-alias-bg-layer-1);min-width:0}.dgp-libraryAdvanced>summary{font-size:13px;font-weight:500;line-height:22px;color:var(--dsw-alias-label-primary)}
.dgp-libraryAdvanced .dgp-list{border:0;border-radius:0}.dgp-libraryAdvanced .dgp-groupTitle,.dgp-libraryAdvanced .dgp-list>.dgp-hint{margin:10px 16px}
.dgp-libraryAdvanced .dgp-status{padding:8px 16px}.dgp-libraryAdvanced>.dgp-list{margin-bottom:12px}.dgp-adapterActions select{width:100%;min-width:0}
@container dgp (max-width:640px){
 .dgp-row:not(.dgp-localButtons):not(.dgp-libraryItem){flex-direction:column;gap:10px}
 .dgp-actions{max-width:100%;align-self:stretch;justify-content:flex-start}.dgp-number{align-items:flex-start}
 .dgp-localRange{width:100%;justify-content:flex-start}.dgp-localRange input[type=range]{max-width:none}
 .dgp-adapterActions{width:100%}.dgp-fieldError{text-align:left;max-width:100%}.dgp-libraryItem>.dgp-localButtons{width:100%;padding-left:58px}
}
@container dgp (max-width:480px){
 .dgp-tabs{grid-template-columns:repeat(5,minmax(0,1fr));gap:2px}.dgp-tab{padding:9px 2px;font-size:12px}.dgp-pageHeading{align-items:flex-start}
 .dgp-pageHeading h2{font-size:20px}.dgp-saveState{max-width:34%}.dgp-runtime{padding:14px}
 .dgp-runtimeHeading,.dgp-modelShortcut{flex-direction:column;align-items:stretch;gap:10px}.dgp-state{flex-direction:row;flex-wrap:wrap;align-items:center;max-width:100%}
 .dgp-row{padding:12px}.dgp-libraryItem>.dgp-localButtons{padding-left:0}.dgp-localRange input[type=range]{width:100%;flex-basis:100%}
 .dgp-modelShortcut>.dgp-button{align-self:flex-start}.dgp-libraryItems{margin:0 8px}
}
@media (prefers-reduced-motion:reduce){.dgp-page *{transition:none!important}}

`

    /** Subscribe to one namespace's shared configuration form. */
    function useConfigForm(controller) {
      return React.useSyncExternalStore(
        React.useCallback((listener) => controller.subscribe(listener), [controller]),
        () => controller.getSnapshot(),
      )
    }

    // This self-contained client only imports React. The validator mirrors src/persona.js;
    // regression tests cross-check both implementations and their limits.
    const PERSONA_LIMITS = Object.freeze({ name: 80, prompt: 8000 })
    const emptyPersona = () => ({ enabled: false, activeId: null, profiles: [] })
    const SPECIAL_FIELDS = [{ key: 'persona', kind: 'persona', fallback: emptyPersona() }]
    const personaError = key => Object.assign(new Error(key), { personaKey: key })
    const profileKey = profile => JSON.stringify(profile)
    // Both settings mounts share a controller. Re-read and validate each operation
    // inside this queue, rather than queuing stale replacement objects.
    const personaWrites = new WeakMap()
    function validatePersona(value) {
      const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      if (!value || typeof value !== 'object' || Array.isArray(value) || typeof value.enabled !== 'boolean' || !Array.isArray(value.profiles)) throw personaError('invalidState')
      if (value.activeId !== null && (typeof value.activeId !== 'string' || !uuid.test(value.activeId))) throw personaError('invalidState')
      const ids = new Set()
      const profiles = value.profiles.map(profile => {
        if (!profile || typeof profile !== 'object' || Array.isArray(profile) || typeof profile.id !== 'string' || !uuid.test(profile.id) || ids.has(profile.id.toLowerCase())) throw personaError('invalidState')
        if (typeof profile.name !== 'string' || !profile.name.trim() || profile.name.length > PERSONA_LIMITS.name) throw personaError('invalidName')
        if (typeof profile.prompt !== 'string' || !profile.prompt.trim() || profile.prompt.length > PERSONA_LIMITS.prompt) throw personaError('invalidPrompt')
        ids.add(profile.id.toLowerCase())
        return { id: profile.id, name: profile.name.trim(), prompt: profile.prompt }
      })
      if (value.activeId !== null && !profiles.some(profile => profile.id === value.activeId)) throw personaError('invalidState')
      // Enabled-without-selection is allowed; creation and activation are separate.
      const extra={};if(value.followPet!==undefined){if(typeof value.followPet!=='boolean')throw personaError('invalidState');extra.followPet=value.followPet}
  if(value.petLinks!==undefined){if(!value.petLinks||typeof value.petLinks!=='object'||Array.isArray(value.petLinks)||Object.keys(value.petLinks).length>128)throw personaError('invalidState');extra.petLinks={};for(const [key,id] of Object.entries(value.petLinks)){if(!/^(?:builtin-default|[0-9a-f]{64})$/.test(key)||typeof id!=='string'||!uuid.test(id))throw personaError('invalidState');if(profiles.some(p=>p.id===id))extra.petLinks[key]=id}}
  return { enabled: value.enabled, activeId: value.activeId, profiles, ...extra }
    }
    function readPersona(value) {
      try { return value === undefined ? emptyPersona() : validatePersona(value) }
      catch { return emptyPersona() }
    }

    /** Draft selection is deliberately separate from the saved active persona. */
    function PersonaControls({ controller, state, t, modelId }) {
      const persona = readPersona(state.value?.persona)
      const ready = state.status === 'ready', writable = state.writable !== false
      const [editor, setEditor] = React.useState(null), [baseline, setBaseline] = React.useState(null)
      const [busy, setBusy] = React.useState(false), [error, setError] = React.useState(''), [notice, setNotice] = React.useState('')
      const [dialog, setDialog] = React.useState(null)
      const lock = React.useRef(false), id = React.useId()
      const dirty = editor !== null && (baseline === null || profileKey(editor) !== baseline)
      const blocked = !ready || busy || dialog !== null
      const load = profile => { setEditor(profile ? { ...profile } : null); setBaseline(profile ? profileKey(profile) : null); setError(''); setNotice('') }
      const linked=persona.followPet&&persona.petLinks?.[modelId],active=persona.profiles.find(profile=>profile.id===(linked||persona.activeId))
      // Saving a card does not activate it. An explicit toggle may choose a saved
      // target without requiring a prior click on "Use this persona".
      const toggleProfile = value => value.profiles.find(profile => profile.id === value.activeId)
        ?? value.profiles.find(profile => profile.id === editor?.id)
        ?? value.profiles[0]
      const activationTarget = toggleProfile(persona)
      // Clean editors follow external writes. Dirty drafts keep their original baseline,
      // so a stale save cannot silently overwrite another mounted editor's changes.
      React.useEffect(() => {
        if (!editor || dirty || busy) return
        const latest = persona.profiles.find(profile => profile.id === editor.id)
        if (!latest || profileKey(latest) !== baseline) load(latest ?? null)
      }, [JSON.stringify(persona), editor?.id, dirty, busy, baseline])
      const failure = problem => setError(problem?.personaKey ? t('persona.' + problem.personaKey) : String(problem?.message ?? problem))
      const current = () => {
        const snapshot = controller.getSnapshot()
        if (snapshot.status !== 'ready' || snapshot.writable === false) throw personaError('readOnly')
        return snapshot.value?.persona === undefined ? emptyPersona() : validatePersona(snapshot.value.persona)
      }
      const persist = async (change, after) => {
        if (lock.current || !ready || !writable) return false
        lock.current = true; setBusy(true); setError(''); setNotice('')
        const commit = async () => {
          const next = validatePersona(change(current()))
          const saved = await controller.set('persona', next)
          if (!saved) throw personaError('saveFailed')
          after?.(next); setNotice(t('persona.saved'))
        }
        const previous = personaWrites.get(controller)
        const task = previous ? previous.catch(() => {}).then(commit) : commit()
        personaWrites.set(controller, task)
        try { await task; return true }
        catch (problem) { failure(problem); return false }
        finally {
          if (personaWrites.get(controller) === task) personaWrites.delete(controller)
          lock.current = false; setBusy(false)
        }
      }
      const save = async () => {
        if (!editor) return false
        let profile
        try { profile = validatePersona({ enabled: false, activeId: null, profiles: [editor] }).profiles[0] }
        catch (problem) { failure(problem); return false }
        return persist(value => {
          const previous = value.profiles.find(item => item.id === profile.id)
          if (baseline === null ? previous !== undefined : !previous || profileKey(previous) !== baseline) throw personaError('conflict')
          return { ...value, profiles: previous ? value.profiles.map(item => item.id === profile.id ? profile : item) : [...value.profiles, profile] }
        }, () => load(profile))
      }
      const remove = async target => {
        if (baseline === null && !persona.profiles.some(profile => profile.id === target)) { load(null); return true }
        return persist(value => {
          const previous = value.profiles.find(profile => profile.id === target)
          if (previous && baseline !== null && profileKey(previous) !== baseline) throw personaError('conflict')
          return { ...value, enabled: value.activeId === target ? false : value.enabled, activeId: value.activeId === target ? null : value.activeId, profiles: value.profiles.filter(profile => profile.id !== target) }
        }, () => load(null))
      }
      const execute = action => {
        if (action.type === 'delete') return remove(action.id)
        if (action.type === 'new') {
          try {
            const uuid = globalThis.crypto?.randomUUID?.()
            if (!uuid) throw personaError('uuidUnavailable')
            setEditor({ id: uuid, name: '', prompt: '' }); setBaseline(null); setError(''); setNotice('')
          } catch (problem) { failure(problem) }
        } else {
          const value = readPersona(controller.getSnapshot().value?.persona)
          load(value.profiles.find(profile => profile.id === action.id) ?? null)
        }
      }
      const request = action => {
        if (blocked || lock.current) return
        if (action.type === 'select' && action.id === editor?.id && !dirty) return
        if (dirty) setDialog({ kind: 'unsaved', action })
        else if (action.type === 'delete') setDialog({ kind: 'delete', action })
        else execute(action)
      }
      const proceed = async saveFirst => {
        const action = dialog?.action
        if (!action) return
        if (saveFirst && !await save()) return
        setDialog(null)
        // A successful save has a new baseline. Deleting that saved card must not
        // compare against the pre-save draft; its ID is still unchanged.
        if (saveFirst && action.type === 'delete') {
          await persist(value => {
            const expected = validatePersona({ enabled: false, activeId: null, profiles: [editor] }).profiles[0]
            const saved = value.profiles.find(profile => profile.id === action.id)
            if (!saved || profileKey(saved) !== profileKey(expected)) throw personaError('conflict')
            return { ...value, enabled: value.activeId === action.id ? false : value.enabled, activeId: value.activeId === action.id ? null : value.activeId, profiles: value.profiles.filter(profile => profile.id !== action.id) }
          }, () => load(null))
        } else await execute(action)
      }
      const use = () => {
        if (!editor || dirty || baseline === null) return
        return persist(value => {
          if (!value.profiles.some(profile => profile.id === editor.id)) throw personaError('conflict')
          return { ...value, enabled: true, activeId: editor.id }
        })
      }
      const toggle = () => persist(value => {
        if (value.enabled) return { ...value, enabled: false }
        // Resolve inside the shared write queue against the latest saved state;
        // never copy the editor draft into the persisted or effective persona.
        const target = toggleProfile(value)
        return { ...value, enabled: true, activeId: target?.id ?? null }
      })
      const button = (action, label, onClick, disabled = false) => h('button', { key: action, type: 'button', className: 'dgp-button', 'data-persona-action': action, disabled, onClick }, t('persona.' + label))
      return h('div', { className: 'dgp-persona', 'data-persona-editor': true }, [
        h('div', { key: 'activation', className: 'dgp-personaActivation' }, [
          h('div', { className: 'dgp-text', key: 'info' }, [h('h3', { id: id + '-enabled', className: 'dgp-label', key: 'label' }, t('persona.enabled')), h('p', { className: 'dgp-hint', key: 'current' }, persona.enabled ? (active ? t('persona.current') + ' · ' + active.name + ' (' + t(linked?'persona.pet':'persona.manual') + ')' : t('persona.onWithoutSelection')) : t('persona.off') + (activationTarget ? ' · ' + t('persona.enableTarget') + ' ' + activationTarget.name : '')), h('p', { id: id + '-activationHint', className: 'dgp-hint', key: 'hint' }, t(activationTarget ? 'persona.savedOnly' : 'persona.chooseFirst'))]),
          h('button', { key: 'toggle', type: 'button', role: 'switch', className: 'dgp-switch' + (persona.enabled ? ' dgp-on' : ''), 'aria-checked': persona.enabled, 'aria-labelledby': id + '-enabled', 'aria-describedby': id + '-activationHint', 'data-persona-action': 'toggle', disabled: blocked || !writable, onClick: toggle }, h('span', { className: 'dgp-knob' })),
        ]),
        h('label',{key:'follow',className:'dgp-row'},[t('persona.follow'),h('input',{key:'check',type:'checkbox',checked:persona.followPet===true,disabled:blocked||!writable,onChange:event=>{const checked=event.target.checked;void persist(v=>({...v,followPet:checked}))}})]),
        h('div', { key: 'layout', className: 'dgp-personaLayout' }, [
          h('section', { key: 'list', className: 'dgp-personaList', 'aria-labelledby': id + '-list' }, [
            h('div', { key: 'heading', className: 'dgp-personaListHeading' }, [h('h3', { key: 'label', id: id + '-list', className: 'dgp-groupTitle' }, t('persona.profiles')), button('new', 'new', () => request({ type: 'new' }), blocked || !writable)]),
            persona.profiles.length ? h('div', { key: 'items', className: 'dgp-personaItems' }, persona.profiles.map(profile => h('button', {
              key: profile.id, type: 'button', className: 'dgp-personaItem' + (editor?.id === profile.id ? ' dgp-personaSelected' : ''), 'data-persona-action': 'select', 'data-persona-id': profile.id, 'aria-pressed': editor?.id === profile.id, disabled: blocked, onClick: () => request({ type: 'select', id: profile.id }),
            }, [h('span', { key: 'name' }, profile.name), profile.id === (linked||persona.activeId) ? h('small', { key: 'current', className: 'dgp-libraryBadge' }, t(persona.enabled ? 'persona.activeBadge' : 'persona.selectedBadge')) : null]))) : h('p', { key: 'empty', className: 'dgp-hint' }, t('persona.empty')),
          ]),
          h('section', { key: 'card', className: 'dgp-personaCard', 'aria-label': t('persona.card') }, editor ? [
            h('label', { key: 'nameLabel', htmlFor: id + '-name', className: 'dgp-label' }, t('persona.name')),
            h('input', { key: 'name', id: id + '-name', className: 'dgp-input dgp-personaName', value: editor.name, maxLength: PERSONA_LIMITS.name, readOnly: !writable, disabled: blocked, 'data-persona-field': 'name', onChange: event => { setEditor({ ...editor, name: event.target.value }); setError(''); setNotice('') } }),
            h('label', { key: 'promptLabel', htmlFor: id + '-prompt', className: 'dgp-label' }, t('persona.prompt')),
            h('textarea', { key: 'prompt', id: id + '-prompt', className: 'dgp-personaPrompt', value: editor.prompt, maxLength: PERSONA_LIMITS.prompt, rows: 12, readOnly: !writable, disabled: blocked, 'data-persona-field': 'prompt', 'aria-describedby': id + '-promptHint', placeholder: t('persona.placeholder'), onChange: event => { setEditor({ ...editor, prompt: event.target.value }); setError(''); setNotice('') } }),
            h('div', { key: 'editorStatus', className: 'dgp-personaEditorStatus' }, [h('span', { key: 'draft' }, t(dirty ? 'persona.unsaved' : 'persona.savedCard')), h('span', { key: 'count' }, editor.prompt.length + ' / ' + PERSONA_LIMITS.prompt)]),
            h('p', { key: 'promptHint', id: id + '-promptHint', className: 'dgp-hint' }, t('persona.promptHint')),
            h('div', { key: 'buttons', className: 'dgp-localButtons' }, [button('save', 'save', save, blocked || !writable || !dirty), button('use', 'use', use, blocked || !writable || dirty || baseline === null), button('delete', 'delete', () => request({ type: 'delete', id: editor.id }), blocked || !writable)]),
          ] : h('p', { className: 'dgp-hint' }, t('persona.noSelection'))),
        ]),
        dialog ? h('div', { key: 'dialog', role: 'alertdialog', 'aria-labelledby': id + '-confirmTitle', 'aria-describedby': id + '-confirmHint', className: 'dgp-personaConfirm', onKeyDown: event => { if (event.key === 'Escape' && !busy) { event.preventDefault(); event.stopPropagation(); setDialog(null) } } }, [
          h('h4', { key: 'title', id: id + '-confirmTitle' }, t(dialog.kind === 'unsaved' ? 'persona.unsavedTitle' : 'persona.deleteTitle')),
          h('p', { key: 'hint', id: id + '-confirmHint', className: 'dgp-hint' }, t(dialog.kind === 'unsaved' ? 'persona.unsavedHint' : 'persona.deleteHint')),
          h('div', { key: 'actions', className: 'dgp-localButtons' }, [dialog.kind === 'unsaved' ? button('confirm-save', 'saveContinue', () => proceed(true), busy) : null, button('confirm-discard', dialog.kind === 'unsaved' ? 'discardContinue' : 'delete', () => proceed(false), busy), h('button', { key: 'cancel', type: 'button', className: 'dgp-button', 'data-persona-action': 'cancel', autoFocus: true, disabled: busy, onClick: () => setDialog(null) }, t('persona.cancel'))]),
        ]) : null,
        h('p', { key: 'status', role: error ? 'alert' : 'status', className: 'dgp-status' + (error ? ' dgp-error' : ''), 'aria-live': 'polite' }, error || (busy ? t('persona.saving') : notice)),
        !writable ? h('p', { key: 'readOnly', className: 'dgp-hint' }, t('persona.readOnly')) : null,
        h('details',{key:'help',className:'dgp-advanced'},[
          h('summary',{key:'title'},t('page.personaHelp')),
          h('div',{key:'body',className:'dgp-diagnostics'},[h('p',{key:'scope',className:'dgp-hint'},t('persona.scope')),h('p',{key:'privacy',className:'dgp-hint'},t('persona.privacy')),h('p',{key:'compatibility',className:'dgp-hint'},t('persona.compatibility'))]),
        ]),
      ])
    }

    /** The value a control edits, falling back to the schema default. */
    function fieldValue(spec, values) {
      const value = values[spec.key]
      return value === undefined ? spec.fallback : value
    }

    /** Render a value into a control. */
    function formatValue(spec, value) {
      if (spec.kind === 'boolean') return value !== false
      if (spec.kind === 'enum') return value === undefined ? spec.fallback : value
      return String(value === undefined ? spec.fallback : value)
    }

    /**
     * Validate one text field against its declared range before the Host sees
     * it. The Host validates again against the plugin schema; this only keeps
     * an obvious typo from becoming a rejected write.
     * @param {object} spec - the field description from GROUPS.
     * @param {unknown} text - the control's raw value.
     * @returns {{ok: true, value: unknown} | {ok: false, message: string}}
     */
    function parseField(spec, text) {
      if (spec.kind === 'boolean') {
        if (typeof text === 'boolean') return { ok: true, value: text }
        if (text === 'true') return { ok: true, value: true }
        if (text === 'false') return { ok: true, value: false }
        return { ok: false, message: 'invalidChoice' }
      }
      if (spec.kind === 'enum') {
        return spec.values.includes(text) ? { ok: true, value: text } : { ok: false, message: 'invalidChoice' }
      }
      const raw = typeof text === 'string' ? text.trim() : text
      const message = spec.kind === 'integer' ? 'invalidInteger' : 'invalidNumber'
      if (raw === '' || raw === null || raw === undefined) return { ok: false, message }
      const value = Number(raw)
      if (!Number.isFinite(value)) return { ok: false, message }
      if (spec.kind === 'integer' && !Number.isInteger(value)) return { ok: false, message }
      if (value < spec.min || value > spec.max) return { ok: false, message: 'outOfRange' }
      return { ok: true, value }
    }

    /** One switch control. */
    function SwitchControl({ checked, disabled, labelId, onChange }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-labelledby': labelId,
        disabled,
        className: checked ? 'dgp-switch dgp-on' : 'dgp-switch',
        onClick: () => onChange(!checked),
      }, h('span', { className: 'dgp-knob' }))
    }

    /**
     * One number control: commits on blur or Enter, reverts on Escape.
     *
     * The draft only re-syncs when the committed value itself changes, so an
     * in-flight write never snaps the field back to the old number before the
     * Host answer arrives.
     */
    function NumberControl({ spec, value, disabled, labelId, t, onCommit }) {
      const [draft, setDraft] = React.useState(() => formatValue(spec, value))
      const [editing, setEditing] = React.useState(false)
      const [error, setError] = React.useState('')
      const lastValue = React.useRef(value)
      // Enter and Escape blur the field themselves; that blur must not commit a
      // second time (a duplicate write) or repeat the error they just handled.
      const skipBlur = React.useRef(false)
      React.useEffect(() => {
        if (editing || Object.is(lastValue.current, value)) return
        lastValue.current = value
        setDraft(formatValue(spec, value))
        setError('')
      }, [value, editing])

      const commit = () => {
        const parsed = parseField(spec, draft)
        if (!parsed.ok) { setError(t(parsed.message)); return false }
        setError('')
        if (parsed.value !== value) onCommit(parsed.value)
        return true
      }

      return h('div', { className: 'dgp-number' }, [
        h('input', {
          key: 'input',
          type: 'number',
          inputMode: 'numeric',
          className: error === '' ? 'dgp-input' : 'dgp-input dgp-invalid',
          min: spec.min,
          max: spec.max,
          step: spec.step ?? 1,
          value: draft,
          disabled,
          'aria-labelledby': labelId,
          'aria-invalid': error !== '',
          onChange: (event) => { setDraft(event.target.value); setError('') },
          onFocus: () => setEditing(true),
          onBlur: (event) => {
            setEditing(false)
            if (skipBlur.current) { skipBlur.current = false; return }
            if (!isSettingsNavigation(event)) commit()
          },
          onKeyDown: (event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              skipBlur.current = true
              event.currentTarget.blur()
              commit()
            }
            if (event.key === 'Escape') {
              event.preventDefault()
              skipBlur.current = true
              event.currentTarget.blur()
              setDraft(formatValue(spec, value))
              setError('')
            }
          },
        }),
        error === '' ? null : h('span', { key: 'error', className: 'dgp-fieldError', role: 'alert' }, error),
      ])
    }

    /** One enumerated control: commits immediately. */
    function SelectControl({ spec, value, disabled, labelId, t, onCommit }) {
      return h('select', {
        className: 'dgp-select',
        value: formatValue(spec, value),
        disabled,
        'aria-labelledby': labelId,
        onChange: (event) => onCommit(event.target.value),
      }, spec.values.map((choice) => h('option', { key: choice, value: choice }, t(spec.key + '.' + choice))))
    }

    /** One editable row: label, hint, control, and a reset when it overrides. */
    function FieldRow({ spec, values, overrides, ready, writable, pendingKey, failure, t, onSet, onReset }) {
      const labelId = React.useId()
      const value = fieldValue(spec, values)
      const disabled = !ready || !writable || pendingKey === spec.key
      const control = spec.kind === 'boolean'
        ? h(SwitchControl, { checked: value !== false, disabled, labelId, onChange: (next) => onSet(spec.key, next) })
        : spec.kind === 'enum'
          ? h(SelectControl, { spec, value, disabled, labelId, t, onCommit: (next) => onSet(spec.key, next) })
          : h(NumberControl, { spec, value, disabled, labelId, t, onCommit: (next) => onSet(spec.key, next) })

      return h('div', { className: 'dgp-row' }, [
        h('div', { className: 'dgp-text' }, [
          h('div', { className: 'dgp-label', id: labelId }, t('field.' + spec.key + '.label')),
          h('div', { className: 'dgp-hint' }, t('field.' + spec.key + '.hint')),
          failure?.key === spec.key ? h('span', { className: 'dgp-fieldError', role: 'alert' }, failure.message) : null,
        ]),
        h('div', { className: 'dgp-actions' }, [
          control,
          overrides[spec.key] === undefined || disabled
            ? null
            : h('button', { key: 'reset', className: 'dgp-reset', type: 'button', onClick: () => onReset(spec.key) }, t('reset')),
          pendingKey === spec.key
            ? h('span', { key: 'pending', className: 'dgp-status' }, t('saving'))
            : null,
        ]),
      ])
    }

    /**
     * The settings form.
     *
     * `summary` is the one-liner the plugin-row page shows next to the row;
     * every other mount renders the editable page. The write path is the
     * Host-owned form: `set` queues a revision-checked mutation and folds the
     * answer back into the shared configuration snapshot.
     */
    function DiagnosticsControls({manager,t,active}) {
      const state=React.useSyncExternalStore(manager.subscribe,manager.getSnapshot,manager.getSnapshot)
      const [open,setOpen]=React.useState(false)
      const owner=React.useRef({}).current
      React.useEffect(()=>{if(!active){setOpen(false);manager.setDiagnosticsOpen?.(false,owner)}return()=>manager.setDiagnosticsOpen?.(false,owner)},[manager,active,owner])
      const samples=Object.entries(state.value?.performanceDiagnostics??{})
      return h('details',{className:'dgp-advanced',open,onToggle:event=>{const next=active&&event.currentTarget.open;setOpen(next);manager.setDiagnosticsOpen?.(next,owner)}},[
        h('summary',{key:'summary'},t('page.diagnostics')),
        open?h('div',{key:'body',className:'dgp-diagnostics'},[
          h('p',{key:'hint',className:'dgp-hint'},t('page.diagnosticsHint')),
          h('button',{key:'refresh',type:'button',className:'dgp-button',disabled:state.status!=='ready',onClick:()=>void manager.refreshDetailed?.()},t('page.refreshDiagnostics')),
          samples.length?h('table',{key:'timings',className:'dgp-timings'},[
            h('thead',{key:'head'},h('tr',null,[h('th',{key:'stage'},t('page.duration')),h('th',{key:'count'},t('page.samples')),h('th',{key:'p50'},'p50'),h('th',{key:'p95'},'p95')])),
            h('tbody',{key:'rows'},samples.map(([stage,stats])=>h('tr',{key:stage},[h('td',{key:'stage'},stage),...['count','p50','p95'].map(key=>h('td',{key},String(stats[key]??'—')))]))),
          ]):h('p',{key:'empty',className:'dgp-hint'},t('page.noDiagnostics')),
          state.value?.inputDiagnostics?h('pre',{key:'input'},JSON.stringify(state.value.inputDiagnostics,null,2)):null,
        ]):null,
      ])
    }
    function GamePlayerSettings(props) {
      const t=typeof props.t==='function'?props.t:key=>key
      return props.view==='summary'?h('span',null,t('summary')):h(GamePlayerSettingsPage,props)
    }
    function GamePlayerSettingsPage(props) {
      const controller=props.controller,t=typeof props.t==='function'?props.t:key=>key
      const state=useConfigForm(controller)
      const desktop=props.overlay?React.useSyncExternalStore(props.overlay.subscribe,props.overlay.getSnapshot,props.overlay.getSnapshot):null
      const [pendingKey,setPendingKey]=React.useState(''),[failure,setFailure]=React.useState(null),[savedKey,setSavedKey]=React.useState('')
      const [activeTab,setActiveTab]=React.useState('common'),[focusTab,setFocusTab]=React.useState('common')
      const tabs=React.useRef({}),id=React.useId()
      const ready=state.status==='ready',writable=state.writable!==false
      const rawValues=ready&&state.value!==null&&typeof state.value==='object'?state.value:{}
      const values=desktop?.value?{...rawValues,overlayView:desktop.value.view??desktop.value.preferences?.view??rawValues.overlayView}:rawValues
      const overrides=ready&&state.user!==null&&typeof state.user==='object'?state.user:{}
      const perform=async(key,task,restoring)=>{
        setFailure(null);setSavedKey('');setPendingKey(key)
        try{const saved=await task();if(!saved)setFailure({key,message:t(restoring?'resetFailed':'saveFailed')});else setSavedKey(key)}
        catch(error){setFailure({key,message:String(error?.message??error)})}
        finally{setPendingKey(current=>current===key?'':current)}
      }
      const set=(key,value)=>perform(key,()=>key==='overlayView'&&props.overlay&&value!=='auto'?props.overlay.command({type:'setDisplayView',view:value,revision:props.overlay.getSnapshot().value?.revision??0}):controller.set(key,value),false)
      const reset=key=>perform(key,()=>controller.unset(key),true)
      const groups=Object.fromEntries(GROUPS.map(group=>[group.id,h('section',{key:group.id,className:'dgp-group'},[
        h('h3',{key:'title',className:'dgp-groupTitle'},t('group.'+group.id)),
        h('div',{key:'list',className:'dgp-list'},group.fields.map(spec=>h(FieldRow,{key:spec.key,spec,values,overrides,ready,writable,pendingKey,failure,t,onSet:set,onReset:reset}))),
      ])]))
      const activate=key=>{setActiveTab(key);setFocusTab(key)}
      const manageModels=()=>{activate('models');tabs.current.models?.focus()}
      const keyboard=(event,key)=>{
        const index=SETTINGS_TABS.indexOf(key)
        const next=event.key==='Home'?0:event.key==='End'?SETTINGS_TABS.length-1:['ArrowRight','ArrowDown'].includes(event.key)?(index+1)%SETTINGS_TABS.length:['ArrowLeft','ArrowUp'].includes(event.key)?(index+SETTINGS_TABS.length-1)%SETTINGS_TABS.length:-1
        if(next>=0){event.preventDefault();event.stopPropagation();setFocusTab(SETTINGS_TABS[next]);tabs.current[SETTINGS_TABS[next]]?.focus()}
        else if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();activate(key)}
      }
      const overlay=section=>props.overlay?h(OverlayControls,{key:'desktop-'+section,section,manager:props.overlay,t,config:{controller,state},onManageModels:manageModels}):null
      const advanced=(key,title,body)=>h('details',{key,className:'dgp-advanced'},[h('summary',{key:'title'},t(title)),body])
      const content={common:[overlay('common'),groups.panel],models:[overlay('models')],personality:[h(PersonaControls,{key:'persona',controller,state,t,modelId:desktop?.value?.committedModelId})],appearance:[groups.keyboard,overlay('appearance')],safety:[groups.safety,advanced('capture','page.captureAdvanced',groups.capture),advanced('input','page.inputAdvanced',groups.input),props.overlay?h(DiagnosticsControls,{key:'diagnostics',manager:props.overlay,t,active:activeTab==='safety'}):null]}
      const dangerous=ready&&values.requireApproval===false
      const status=!ready?t(state.status==='unavailable'?'unavailable':'loading'):!writable?t('readOnly'):failure?.message??''
      return h('div',{className:'dgp-page'},[
        h('style',{key:'style'},CSS),
        h('header',{key:'heading',className:'dgp-pageHeading'},[
          h('div',{key:'text',className:'dgp-text'},[h('h2',{key:'title'},t('sectionTitle')),h('p',{key:'subtitle',className:'dgp-hint'},t('page.subtitle'))]),
          h('span',{key:'save',className:'dgp-saveState','aria-live':'polite'},pendingKey?t('saving'):failure?t('saveFailed'):!ready?t('page.'+(state.status==='unavailable'?'unavailable':'loading')):!writable?t('page.readOnly'):activeTab==='personality'?t('persona.explicitSave'):savedKey?t('page.saved'):t('page.autosave')),
        ]),
        dangerous?h('div',{key:'danger',className:'dgp-danger',role:'alert'},t('dangerBanner')):null,
        status?h('p',{key:'status',className:failure?'dgp-status dgp-error':'dgp-status',role:failure?'alert':undefined},status):null,
        overlay('status'),
        h('div',{key:'tabs',className:'dgp-tabs',role:'tablist','aria-label':t('tabs.label')},SETTINGS_TABS.map(key=>h('button',{
          key,id:id+'-tab-'+key,type:'button',role:'tab',className:'dgp-tab','aria-selected':activeTab===key,'aria-controls':id+'-panel-'+key,
          tabIndex:focusTab===key?0:-1,'data-dgp-navigation':true,ref:node=>{tabs.current[key]=node},onFocus:()=>setFocusTab(key),onKeyDown:event=>keyboard(event,key),onClick:()=>activate(key),
        },t('tabs.'+key)))),
        // Panels remain mounted: tab navigation is presentation-only, never a command.
        ...SETTINGS_TABS.map(key=>h('section',{key,id:id+'-panel-'+key,role:'tabpanel','aria-labelledby':id+'-tab-'+key,hidden:activeTab!==key,className:'dgp-tabPanel',tabIndex:0},[
          h('p',{key:'intro',className:'dgp-panelHint'},t('page.'+key+'Hint')),
          ...content[key],
        ])),
      ])
    }

    return {
      // The field table, the dictionaries and the client-side validator are
      // exported so the test suite can cross-check them against the Host Config
      // schema without a browser; the module loader only reads `inject` and
      // `apply`.
      GROUPS, SPECIAL_FIELDS, PERSONA_LIMITS, validatePersona, PersonaControls, SETTINGS_TABS, GamePlayerSettings, NumberControl,
      OverlayUIController,
      LocalRange,
      OverlayControls, ControlDisplaySettings,
      modelImportUnavailable, MotionControls, ModelCandidateControls, ModelAdapterControls, ModelLibraryControls, ModelWatermarkControls, LibraryCandidateControls,
      locales: { zh, en },
      parseField,
      inject: ['slots', 'locale', 'configForms'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }))
        const t = ctx.locale.bind(NS)
        // One form instance per namespace: the row page and the settings page
        // share the same values, revision and write queue.
        const controller = ctx.configForms.get(NS)
        const overlay = new OverlayUIController()
        const face = { controller, overlay }
        if (typeof ctx.inject === 'function') ctx.inject(['connection'], child => child.effect(() => overlay.attach(child.connection)))
        ctx.effect(() => () => overlay.detach())

        // Register only while the Host actually serves this namespace, so a
        // profile without the settings plugin (or with the row removed) shows
        // no dead page.
        ctx.effect(() => ctx.configForms.whileServed([NS], () => {
          const disposers = [
            ctx.slots.inject('settings.section', () => ctx.slots.register({
              name: 'settings.section',
              id: NS,
              order: 25,
              label: () => t('sectionTitle'),
              locale: NS,
              inject: () => face,
            }, GamePlayerSettings)),
            ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
              name: 'plugins.row.config',
              key: ROW_KEY,
              locale: NS,
              inject: () => face,
            }, GamePlayerSettings)),
          ]
          return () => {
            for (const dispose of disposers) dispose?.()
          }
        }))
      },
    }
  },
})
