import { createContext, useContext, useState, useCallback } from 'react'

export type Lang = 'en' | 'zh'

const T = {
  // Nav
  'nav.library':    { en: 'Library',    zh: '素材库' },
  'nav.highlights': { en: 'Highlights', zh: '精彩片段' },
  'nav.search':     { en: 'Search',     zh: '搜索' },
  'nav.speakers':   { en: 'Speakers',   zh: '说话人' },
  'nav.tasks':      { en: 'Tasks',      zh: '任务' },
  'nav.settings':   { en: 'Settings',   zh: '设置' },

  // Common actions
  'common.cancel':  { en: 'Cancel',  zh: '取消' },
  'common.save':    { en: 'Save',    zh: '保存' },
  'common.saved':   { en: 'Saved',   zh: '已保存' },
  'common.saving':  { en: 'Saving…', zh: '保存中…' },
  'common.delete':  { en: 'Delete',  zh: '删除' },
  'common.confirm': { en: 'Confirm', zh: '确认' },
  'common.back':    { en: 'Back',    zh: '返回' },
  'common.edit':    { en: 'Edit',    zh: '编辑' },
  'common.rename':  { en: 'Rename',  zh: '重命名' },
  'common.loading': { en: 'Loading…', zh: '加载中…' },
  'common.allProjects': { en: 'All projects', zh: '所有项目' },
  'common.reprocess':   { en: 'Reprocess',    zh: '重新处理' },
  'common.noTranscript': { en: 'No transcript yet.', zh: '暂无转录内容' },
  'common.noSummary':    { en: 'No summary yet.',    zh: '暂无摘要' },

  // Status labels
  'status.scanned':                { en: 'Scanned',                zh: '已扫描' },
  'status.audio_extracted':        { en: 'Audio Extracted',        zh: '音频提取' },
  'status.transcribed':            { en: 'Transcribed',            zh: '转录完成' },
  'status.diarized':               { en: 'Diarized',               zh: '说话人分离' },
  'status.speaker_matched':        { en: 'Speakers Matched',       zh: '说话人匹配' },
  'status.summarized':             { en: 'Summarized',             zh: '摘要完成' },
  'status.interactions_extracted': { en: 'Interactions Extracted', zh: '互动提取完成' },
  'status.completed':              { en: 'Completed',              zh: '处理完成' },
  'status.failed':                 { en: 'Failed',                 zh: '处理失败' },

  // Roles
  'role.host':    { en: 'Host',    zh: '主播' },
  'role.guest':   { en: 'Guest',   zh: '嘉宾' },
  'role.unknown': { en: 'Unknown', zh: '未知' },

  // Library
  'library.title':         { en: 'Media Library',       zh: '素材库' },
  'library.exportZip':     { en: 'Export ZIP',          zh: '导出 ZIP' },
  'library.scan':          { en: 'Scan',                zh: '扫描' },
  'library.scanning':      { en: 'Scanning…',           zh: '扫描中…' },
  'library.scanDiscovering': { en: 'Discovering files…', zh: '正在发现文件…' },
  'library.browse':        { en: 'Browse',              zh: '选择' },
  'library.scanNeedProject': { en: 'Please select a project first', zh: '请先选择一个项目' },
  'library.scanNeedDir':     { en: 'Please select a folder first',  zh: '请先选择文件夹' },
  'library.browseFolder':  { en: 'Choose a folder',     zh: '选择文件夹' },
  'library.browseError':   { en: 'Could not open folder picker', zh: '无法打开文件夹选择器' },
  'library.filterByName':  { en: 'Filter by filename…', zh: '按文件名筛选…' },
  'library.filterAll':     { en: 'All',        zh: '全部' },
  'library.filterFav':     { en: 'Favorites',  zh: '收藏' },
  'library.filterProc':    { en: 'Processing', zh: '处理中' },
  'library.filterDone':    { en: 'Completed',  zh: '已完成' },
  'library.filterFailed':  { en: 'Failed',     zh: '失败' },
  'library.sortNewest':    { en: 'Added (newest)',        zh: '最新添加' },
  'library.sortOldest':    { en: 'Added (oldest)',        zh: '最早添加' },
  'library.sortDuration':  { en: 'Duration (longest)',    zh: '时长（最长）' },
  'library.sortClipScore': { en: 'Clip Score (highest)',  zh: '精彩分（最高）' },
  'library.colFile':     { en: 'File',     zh: '文件' },
  'library.colStatus':   { en: 'Status',   zh: '状态' },
  'library.colDuration': { en: 'Duration', zh: '时长' },
  'library.colSize':     { en: 'Size',     zh: '大小' },
  'library.empty':       { en: 'No media files yet. Scan a directory to get started.', zh: '暂无媒体文件，扫描目录以开始使用' },
  'library.noMatch':     { en: 'No files match the current filter.', zh: '没有符合当前筛选条件的文件' },
  'library.addFav':      { en: 'Add to favorites',      zh: '添加到收藏' },
  'library.removeFav':   { en: 'Remove from favorites', zh: '取消收藏' },
  'library.deleteTitle': { en: 'Remove from archive?', zh: '从档案库移除？' },
  'library.deleteBody':  { en: 'and all its transcripts, summaries, and interactions will be permanently deleted. This cannot be undone.', zh: '及其所有转录、摘要和互动记录将被永久删除，此操作不可撤销。' },
  'library.processBtn':  { en: 'Process', zh: '处理' },
  'library.files':       { en: 'file',    zh: '个文件' },
  'library.scanDone':    { en: 'Scan complete', zh: '扫描完成' },
  'library.scanNew':     { en: 'new',     zh: '新增' },
  'library.scanMoved':   { en: 'moved',   zh: '已移动' },
  'library.scanSkipped': { en: 'skipped', zh: '已跳过' },

  // Search
  'search.title':      { en: 'Search',      zh: '搜索' },
  'search.all':        { en: 'All',         zh: '全部' },
  'search.transcript': { en: 'Transcript',  zh: '转录' },
  'search.media':      { en: 'Media',       zh: '媒体' },
  'search.speaker':    { en: 'Speaker',     zh: '说话人' },
  'search.interaction':{ en: 'Interaction', zh: '互动' },
  'search.allSpeakers':{ en: 'All speakers', zh: '所有说话人' },
  'search.placeholder':{ en: 'Search transcripts, filenames, speakers, topics…', zh: '搜索转录文本、文件名、说话人、互动话题…' },
  'search.hint':       { en: 'Type at least 2 characters to search', zh: '输入至少 2 个字符开始搜索' },
  'search.noResults':  { en: 'No results for', zh: '未找到与' },
  'search.noResultsEnd': { en: '', zh: '相关的内容' },

  // Setup
  'setup.welcome':       { en: 'Welcome to Stream Archive', zh: '欢迎使用 Stream Archive' },
  'setup.step1Title':    { en: 'Create your first project', zh: '创建第一个项目' },
  'setup.step1Hint':     { en: 'Projects group your media files together.', zh: '项目用于管理和组织媒体文件。' },
  'setup.step1Placeholder': { en: 'e.g. My Stream Archive', zh: '例如：我的直播档案' },
  'setup.createProject': { en: 'Create Project', zh: '创建项目' },
  'setup.step2Title':    { en: 'Configure LLM provider', zh: '配置 LLM 提供商' },
  'setup.step2Hint':     { en: 'The LLM generates summaries and extracts interactions.', zh: 'LLM 用于生成摘要和提取互动事件。' },
  'setup.testConn':      { en: 'Test Connection', zh: '测试连接' },
  'setup.connected':     { en: 'Connected', zh: '已连接' },
  'setup.continue':      { en: 'Continue', zh: '继续' },
  'setup.stubHint':      { en: 'Stub mode generates fake output — useful for testing the UI without an API key.', zh: 'Stub 模式生成假数据，适合无 API 密钥时测试界面。' },
  'setup.step3Title':    { en: 'Scan your media directory', zh: '扫描媒体目录' },
  'setup.step3Hint':     { en: 'Enter the path to a folder containing video or audio files.', zh: '输入包含视频或音频文件的文件夹路径。' },
  'setup.scanDir':       { en: 'Scan Directory', zh: '扫描目录' },
  'setup.foundFiles':    { en: 'Found', zh: '发现' },
  'setup.newFiles':      { en: 'new file', zh: '个新文件' },
  'setup.skipped':       { en: 'skipped (already in archive).', zh: '个已跳过（已在档案中）。' },
  'setup.goLibrary':     { en: 'Go to Library', zh: '进入素材库' },
  'setup.skipForNow':    { en: 'Skip for Now', zh: '暂时跳过' },

  // Settings
  'settings.title':          { en: 'Settings',                 zh: '设置' },
  'settings.llmSection':     { en: 'LLM Provider',             zh: 'LLM 提供商' },
  'settings.provider':       { en: 'Provider',                 zh: '提供商' },
  'settings.apiKey':         { en: 'API Key',                  zh: 'API 密钥' },
  'settings.apiKeyHint':     { en: 'Write-only. Leave blank to keep current value.', zh: '只写字段，留空则保留当前值。' },
  'settings.model':          { en: 'Model',                    zh: '模型' },
  'settings.baseUrl':        { en: 'Base URL',                 zh: '服务地址' },
  'settings.costMode':       { en: 'Cost Mode',                zh: '成本模式' },
  'settings.economy':        { en: 'Economy — shorter summaries, fewer tokens',       zh: '经济模式 — 摘要更短，消耗 token 更少' },
  'settings.standard':       { en: 'Standard',                 zh: '标准模式' },
  'settings.highQuality':    { en: 'High Quality — detailed, slower, more expensive', zh: '高质量 — 更详细，速度更慢，成本更高' },
  'settings.asrSection':     { en: 'Speech Recognition (ASR)', zh: '语音识别（ASR）' },
  'settings.device':         { en: 'Device',                   zh: '设备' },
  'settings.restartHint':    { en: 'Restart required after changing.', zh: '更改后需重启后端。' },
  'settings.computeType':    { en: 'Compute Type',             zh: '计算精度' },
  'settings.defaultLang':    { en: 'Default Language',         zh: '默认语言' },
  'settings.systemSection':  { en: 'System',                   zh: '系统信息' },
  'settings.envLabel':       { en: 'Environment',              zh: '运行环境' },
  'settings.dataDir':        { en: 'Data Directory',           zh: '数据目录' },
  'settings.diarization':    { en: 'Diarization',              zh: '说话人分离' },
  'settings.persistHint':    { en: 'Settings are persisted to .env. Changes to ASR model/device require a backend restart.', zh: '设置保存至 .env 文件，ASR 模型/设备变更需重启后端。' },
  'settings.testLlm':        { en: 'LLM',                      zh: 'LLM' },
  'settings.testAsr':        { en: 'ASR',                      zh: 'ASR' },
  'settings.test':           { en: 'Test',                     zh: '测试' },
  'settings.restartWarning': { en: 'Restart the backend for changes to take effect:', zh: '以下设置需重启后端才能生效：' },
  'settings.projectsSection':{ en: 'Projects',     zh: '项目' },
  'settings.newProject':     { en: 'New Project',  zh: '新建项目' },
  'settings.projectName':    { en: 'Project name…', zh: '项目名称…' },
  'settings.deleteAllData':  { en: 'Delete all data?', zh: '删除所有数据？' },
  'settings.deleteProject':  { en: 'Delete project',  zh: '删除项目' },

  // Tasks
  'tasks.title':    { en: 'Processing Tasks', zh: '处理任务' },
  'tasks.empty':    { en: 'No tasks yet.',    zh: '暂无任务' },
  'tasks.active':   { en: 'Active',           zh: '进行中' },
  'tasks.history':  { en: 'History',          zh: '历史记录' },
  'tasks.colType':  { en: 'Type',             zh: '类型' },
  'tasks.colStatus':{ en: 'Status',           zh: '状态' },
  'tasks.colProgress': { en: 'Progress',      zh: '进度' },
  'tasks.colError': { en: 'Error',            zh: '错误' },

  // Highlights
  'highlights.title':     { en: 'Highlights',                                       zh: '精彩片段' },
  'highlights.minScore':  { en: 'Min clip score',                                   zh: '最低精彩分' },
  'highlights.empty':     { en: 'No highlights found at this threshold.',            zh: '此阈值下未找到精彩片段' },
  'highlights.emptyHint': { en: 'Process more media files, or lower the clip score slider.', zh: '处理更多媒体文件，或降低精彩分阈值' },
  'highlights.above':     { en: 'above threshold',                                  zh: '个文件超过阈值' },
  'highlights.file':      { en: 'file',                                             zh: '' },

  // Media Detail
  'media.tabTranscript':    { en: 'Transcript', zh: '转录' },
  'media.tabSummary':       { en: 'Summary',    zh: '摘要' },
  'media.tabInteractions':  { en: 'Interactions', zh: '互动' },
  'media.resummarize':      { en: 'Re-summarize', zh: '重新摘要' },
  'media.noInteractions':   { en: 'No interactions extracted yet.', zh: '尚未提取互动事件' },
  'media.interactionCount': { en: 'interaction event', zh: '个互动事件' },
  'media.reextract':        { en: 'Re-extract',  zh: '重新提取' },
  'media.extracting':       { en: 'Extracting…', zh: '提取中…' },
  'media.notes':            { en: 'Notes',       zh: '备注' },
  'media.notesPlaceholder': { en: 'Add notes about this media file…', zh: '为此媒体文件添加备注…' },
  'media.clipScore':        { en: 'Clip score',  zh: '精彩分' },
  'media.editInteraction':  { en: 'Edit Interaction', zh: '编辑互动' },
  'media.topic':            { en: 'Topic',        zh: '话题' },
  'media.summary':          { en: 'Summary',      zh: '摘要' },
  'media.tone':             { en: 'Tone',         zh: '语气' },
  'media.clipScoreInput':   { en: 'Clip Score (0–10)', zh: '精彩分（0–10）' },
  'media.markdown':         { en: 'Markdown',     zh: 'Markdown' },

  // Speakers
  'speakers.title':        { en: 'Speaker Archive', zh: '说话人档案' },
  'speakers.empty':        { en: 'No speakers yet. Process media files to discover speakers.', zh: '暂无说话人，处理媒体文件后将自动发现说话人' },
  'speakers.colName':      { en: 'Name', zh: '名称' },
  'speakers.colRole':      { en: 'Role', zh: '角色' },
  'speakers.colHost':      { en: 'Host', zh: '主播' },
  'speakers.markHost':     { en: 'Mark as primary host', zh: '标记为主播' },
  'speakers.mergeTo':      { en: 'Merge into another speaker', zh: '合并到其他说话人' },
  'speakers.renameModal':  { en: 'Rename Speaker', zh: '重命名说话人' },
  'speakers.mergeModal':   { en: 'Merge Speaker',  zh: '合并说话人' },
  'speakers.mergeDesc':    { en: 'All utterances and appearances will be reassigned. This cannot be undone.', zh: '所有发言和出场记录将被重新分配，此操作不可撤销。' },
  'speakers.mergeInto':    { en: 'Merge', zh: '合并' },
  'speakers.mergeTarget':  { en: 'Select target speaker…', zh: '选择目标说话人…' },
  'speakers.merging':      { en: 'Merging…', zh: '合并中…' },
  'speakers.suggestedMerges': { en: 'Suggested Merges', zh: '建议合并' },
  'speakers.runAnalysis':     { en: 'Run Analysis', zh: '运行分析' },
  'speakers.queuing':         { en: 'Queuing…',     zh: '排队中…' },
  'speakers.analysisQueued':  { en: 'Analysis queued — check Tasks page for progress. Results will appear here when complete.', zh: '分析已排队，请在任务页面查看进度，完成后结果将显示在此处。' },
  'speakers.noSuggestions':   { en: 'No suggestions yet. Click "Run Analysis" to scan for probable duplicate speakers.', zh: '暂无建议，点击"运行分析"扫描可能重复的说话人。' },
  'speakers.acceptMerge':     { en: 'Accept Merge', zh: '接受合并' },
  'speakers.reject':          { en: 'Reject',        zh: '拒绝' },
  'speakers.confirmMergeInto':{ en: 'Merge into',    zh: '合并到' },
  'speakers.match':           { en: '% match',        zh: '% 匹配' },
  'speakers.appearances':     { en: 'appearances',    zh: '次出场' },

  // Speaker Detail
  'speakerDetail.back':          { en: 'Speakers',           zh: '说话人' },
  'speakerDetail.appearances':   { en: 'appearances',        zh: '次出场' },
  'speakerDetail.speakingTime':  { en: 'speaking time',      zh: '发言时长' },
  'speakerDetail.notes':         { en: 'Notes',              zh: '备注' },
  'speakerDetail.noNotes':       { en: 'No notes yet.',      zh: '暂无备注' },
  'speakerDetail.notesPh':       { en: 'Add notes about this speaker…', zh: '为此说话人添加备注…' },
  'speakerDetail.aiProfile':     { en: 'AI Profile',         zh: 'AI 画像' },
  'speakerDetail.generate':      { en: 'Generate AI Profile', zh: '生成 AI 画像' },
  'speakerDetail.regenerate':    { en: 'Regenerate',         zh: '重新生成' },
  'speakerDetail.noProfile':     { en: 'No profile yet. Click "Generate AI Profile" to analyze this speaker\'s utterances.', zh: '暂无画像，点击"生成 AI 画像"分析该说话人的发言内容。' },
  'speakerDetail.appearancesSection': { en: 'Appearances', zh: '出场记录' },
  'speakerDetail.noAppearances': { en: 'No appearances recorded.', zh: '暂无出场记录' },
  'speakerDetail.selectToSplit': { en: 'Select to split', zh: '选择要拆分' },
  'speakerDetail.splitSelected': { en: 'Split selected', zh: '拆分选中' },
  'speakerDetail.confirmSplit':  { en: 'Confirm split', zh: '确认拆分' },
  'speakerDetail.recentInteractions': { en: 'Recent Interactions', zh: '近期互动' },
  'speakerDetail.noInteractions': { en: 'No interactions found.', zh: '暂无互动记录' },
} as const

export type TKey = keyof typeof T

interface LangContextValue {
  lang: Lang
  toggle: () => void
  t: (key: TKey) => string
}

const LangContext = createContext<LangContextValue>({
  lang: 'zh',
  toggle: () => {},
  t: (key) => T[key]['zh'],
})

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('lang')
    return (saved === 'en' || saved === 'zh') ? saved : 'zh'
  })

  const toggle = useCallback(() => {
    setLang(l => {
      const next = l === 'zh' ? 'en' : 'zh'
      localStorage.setItem('lang', next)
      return next
    })
  }, [])

  const t = useCallback((key: TKey) => T[key][lang], [lang])

  return (
    <LangContext.Provider value={{ lang, toggle, t }}>
      {children}
    </LangContext.Provider>
  )
}

export function useLang() {
  return useContext(LangContext)
}
