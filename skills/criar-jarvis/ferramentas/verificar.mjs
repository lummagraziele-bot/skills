// Confere se o Mac está pronto para receber um assistente. Não instala nem muda nada: só verifica e diz como resolver.
// Uso: node ferramentas/verificar.mjs        (o teste do Claude gasta uma mensagem curta do plano da pessoa)
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, mkdtempSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const rodar = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return null } }

function ambienteLimpo() {
  const amb = { ...process.env }
  for (const k of Object.keys(amb)) if (k === 'ANTHROPIC_API_KEY' || k === 'CLAUDECODE' || k.startsWith('CLAUDE_CODE_') || k === 'CLAUDE_PID' || k === 'CLAUDE_EFFORT') delete amb[k]
  return amb
}

/** Uma mensagem curta ao Claude: prova que ele responde, que cobra do plano (sem chave de API) e quais conectores existem. */
function testarClaude() {
  const pasta = mkdtempSync(path.join(os.tmpdir(), 'assistente-teste-'))
  const r = spawnSync('claude', ['-p', 'Responda só: ok', '--output-format', 'stream-json', '--verbose', '--model', 'haiku'], { cwd: pasta, env: ambienteLimpo(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 180000 })
  const eventos = (r.stdout || '').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l) } catch { return {} } })
  const inicio = eventos.find((e) => e.type === 'system' && e.subtype === 'init') || {}, fim = eventos.find((e) => e.type === 'result') || {}
  const conectores = (inicio.mcp_servers || []).filter((s) => s.name?.startsWith('claude.ai ')).map((s) => `${s.name.slice(10)}:${s.status}`)
  return { responde: fim.is_error === false, cobraDoPlano: inicio.apiKeySource === 'none', conectores, erro: fim.is_error ? fim.result : (r.stderr || '').slice(-300) }
}

const chaveNosArquivos = () => ['.zshrc', '.zprofile', '.bash_profile', '.bashrc', '.env'].map((a) => path.join(os.homedir(), a)).filter((a) => existsSync(a) && /ANTHROPIC_API_KEY\s*=/.test(readFileSync(a, 'utf8')))

function verificar() {
  const node = Number((process.versions.node || '0').split('.')[0]), claude = rodar('claude', ['--version'])
  const itens = [
    ['Node 20 ou mais', node >= 20, 'instale: brew install node'],
    ['Git', Boolean(rodar('git', ['--version'])), 'instale: xcode-select --install'],
    ['Claude Code instalado', Boolean(claude), 'instale: https://claude.com/claude-code (e faça login com a conta Claude da pessoa)'],
    ['Obsidian instalado', existsSync('/Applications/Obsidian.app'), 'instale: brew install --cask obsidian'],
    ['Sem ANTHROPIC_API_KEY no ambiente', !process.env.ANTHROPIC_API_KEY && chaveNosArquivos().length === 0, `remova a chave de: ${chaveNosArquivos().join(', ') || 'variável de ambiente'} (senão cobra da API, não do plano)`],
  ]
  const claudeOk = Boolean(claude) && testarClaude()
  if (claudeOk) {
    itens.push(['Claude responde', claudeOk.responde, `faça login: claude (e depois /login). Erro: ${claudeOk.erro}`])
    itens.push(['Cobra do plano (sem chave de API)', claudeOk.cobraDoPlano, 'o Claude está usando chave de API: remova ANTHROPIC_API_KEY e faça login com a assinatura'])
  }
  return { pronto: itens.every(([, ok]) => ok), itens: itens.map(([nome, ok, comoResolver]) => ({ nome, ok, ...(ok ? {} : { comoResolver }) })), conectores: claudeOk ? claudeOk.conectores : [] }
}

process.stdout.write(`${JSON.stringify(verificar(), null, 2)}\n`)
