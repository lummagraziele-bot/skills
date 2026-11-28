// O .claude/settings.json do cofre: isola o cérebro (não lê os CLAUDE.md de outras pastas do computador), desliga os plugins da
// pessoa (menos ferramentas = menos gasto do plano) e bloqueia as ferramentas destrutivas. O "deny" vence qualquer liberação.
import { readFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const NATIVAS_FORA = ['Bash', 'NotebookEdit', 'CronCreate', 'CronDelete', 'CronList', 'DesignSync', 'EnterWorktree', 'ExitWorktree', 'ListAgents', 'LSP',
  'Monitor', 'PushNotification', 'RemoteTrigger', 'ReportFindings', 'ScheduleWakeup', 'SendMessage', 'TaskStop', 'Task', 'Agent']
const DESTRUTIVAS = [
  ...['delete_task', 'delete_tag', 'delete_comment', 'delete_focus', 'delete_project_group', 'assign_task', 'unassign_task'].map((t) => `mcp__claude_ai_TickTick__${t}`),
  ...['send_message', 'forward', 'reply', 'trash_message', 'trash_thread', 'delete_draft', 'delete_label', 'mark_message_spam', 'mark_thread_spam'].map((t) => `mcp__claude_ai_Gmail__${t}`),
  ...['delete_event', 'respond_to_event'].map((t) => `mcp__claude_ai_Google_Calendar__${t}`),
  ...['trash_file', 'share_file', 'update_file', 'create_file', 'copy_file', 'request_access'].map((t) => `mcp__claude_ai_Google_Drive__${t}`),
]
// conectores comuns da claude.ai que um assistente pessoal não usa (se a pessoa tiver algum, ele fica fora do cérebro)
const CONECTORES_FORA = ['Vercel', 'Notion', 'Canva', 'Supabase', 'Gamma', 'Cloudflare_Developer_Platform', 'Firecrawl', 'Wispr_Flow', 'Google_Sheets',
  'Claude_Docs', 'PubMed', 'Clinical_Trials', 'Google_Slides', 'Arca_FDA_Trials_PubMed', 'Tripadvisor', 'Claude_Academy', 'Google_Docs', 'ElevenLabs',
  'Lovable', 'Hugging_Face', 'Uber_Eats', 'Uber', 'Excalidraw', 'Booking_com', 'Spotify', 'Slack', 'Linear', 'Figma', 'Asana', 'Atlassian'].map((s) => `mcp__claude_ai_${s}`)

async function lerJson(arquivo) { try { return JSON.parse(await readFile(arquivo, 'utf8')) } catch { return {} } }

/** Os CLAUDE.md que o Claude Code carregaria para este cofre: o global e os das pastas acima (até a raiz). */
function claudeMdDeFora(cofre) {
  const fora = [path.join(os.homedir(), '.claude', 'CLAUDE.md')]
  for (let pasta = path.dirname(cofre); pasta !== path.dirname(pasta); pasta = path.dirname(pasta)) fora.push(path.join(pasta, 'CLAUDE.md'))
  return fora
}

/** Os plugins instalados no computador (todos desligados dentro do cérebro do assistente). */
async function pluginsDaPessoa() {
  const ajustes = await lerJson(path.join(os.homedir(), '.claude', 'settings.json'))
  const instalados = await lerJson(path.join(os.homedir(), '.claude', 'plugins', 'installed_plugins.json'))
  return [...new Set([...Object.keys(ajustes.enabledPlugins || {}), ...Object.keys(instalados.plugins || {})])]
}

export async function configuracaoDoCofre(cofre) {
  const plugins = await pluginsDaPessoa()
  return {
    claudeMdExcludes: claudeMdDeFora(cofre),
    enabledPlugins: Object.fromEntries(plugins.map((p) => [p, false])),
    permissions: { deny: [...NATIVAS_FORA, ...CONECTORES_FORA, ...DESTRUTIVAS] },
  }
}
