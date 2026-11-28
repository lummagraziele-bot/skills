// Monta um assistente a partir da ficha da pessoa. Determinístico: mesma ficha, mesmo resultado. Nunca sobrescreve nada.
// Uso: node ferramentas/criar-jarvis.mjs <ficha.json> [--destino <pasta>] [--sem-atalho] [--sem-obsidian] [--sem-git]
import { readFile, writeFile, mkdir, cp, access, symlink, chmod } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { preencher, validarFicha, CATEGORIAS_PADRAO } from './modelo.mjs'
import { configuracaoDoCofre } from './permissoes.mjs'

const FABRICA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MODELO = path.join(FABRICA, 'modelo')
const PASTAS_DO_COFRE = ['00 Caixa de entrada', '10 Literatura', '20 Permanentes', '30 Conversas', '40 Diário', '60 Mapas']
const existe = (p) => access(p).then(() => true, () => false)
const slug = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const lista = (itens, vazio = '') => (itens?.length ? itens.map((t) => `- ${t}`).join('\n') : vazio)

function lerArgumentos(argv) {
  const args = { ficha: null, destino: null, atalho: true, obsidian: true, git: true }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--destino') args.destino = argv[++i]
    else if (argv[i] === '--sem-atalho') args.atalho = false
    else if (argv[i] === '--sem-obsidian') args.obsidian = false
    else if (argv[i] === '--sem-git') args.git = false
    else args.ficha = argv[i]
  }
  if (!args.ficha) throw new Error('uso: node ferramentas/criar-jarvis.mjs <ficha.json> [--destino pasta] [--sem-atalho] [--sem-obsidian] [--sem-git]')
  return args
}

/** Uma porta livre a partir de 8740 (para não brigar com outros projetos do computador). */
function portaLivre(inicio = 8740) {
  return new Promise((resolver) => {
    const s = net.createServer().once('error', () => resolver(portaLivre(inicio + 1)))
    s.listen(inicio, '127.0.0.1', () => s.close(() => resolver(inicio)))
  })
}
/** "-03:00" para o fuso (no dia de hoje). */
function deslocamento(fuso) {
  const nome = new Intl.DateTimeFormat('en-US', { timeZone: fuso, timeZoneName: 'longOffset' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName').value
  const m = nome.match(/GMT([+-]\d{2}):?(\d{2})?/)
  return m ? `${m[1]}:${m[2] || '00'}` : '+00:00'
}

/** Todas as variáveis dos modelos, derivadas da ficha. */
function variaveis(f, { porta }) {
  const integ = f.integracoes || [], cats = f.categorias || CATEGORIAS_PADRAO
  const categorias = cats.includes('Conversas') ? cats : [...cats, 'Conversas']
  const fuso = f.pessoa.fuso || 'America/Sao_Paulo', avisos = f.avisos || {}
  return {
    agente: f.agente.trim(), pessoa: f.pessoa.tratamento.trim(), cidade: f.pessoa.cidade || fuso.split('/')[1].replace(/_/g, ' '), fuso, offset: deslocamento(fuso),
    cor: f.cor || '#8fb8ff', porta, categorias, categoriasLista: categorias.map((c) => `\`${c}\``).join(', '),
    primeiraCategoria: categorias[0], categoriaAgenda: categorias.find((c) => /agenda|tarefa/i.test(c)) || categorias[0], categoriaConversas: 'Conversas',
    pastaMemoria: `50 ${f.agente.trim()}`,
    personalidade: lista(f.personalidade, '- Amigável, atencioso e prático.'), objetivos: lista(f.objetivos), regras: lista(f.regras),
    ticktick: integ.includes('ticktick'), gmail: integ.includes('gmail'), calendar: integ.includes('calendar'),
    listaAvisos: f.ticktick?.listaAvisos || '', listaEntrada: f.ticktick?.listaEntrada || '',
    emailsEntra: lista(f.emails, '- (defina na entrevista quais remetentes importam)'), emailsLinha: (f.emails || []).join('; ') || 'pessoas reais e prazos',
    horaManha: avisos.manha || '07:00', horaCheckpoint: avisos.checkpoint || '13:00', horaCheckin: avisos.checkin || '19:00', horaFimDeSemana: avisos.fimDeSemana || '08:00',
  }
}

const frontmatter = (categoria, tipo) => `---\ncategoria: ${categoria}\ntipo: ${tipo}\ncriado: ${new Date().toISOString().slice(0, 10)}\ntags: []\n---\n\n`

/** As notas iniciais: Início, um mapa por categoria, Sobre <pessoa> e Como trabalhamos juntos. */
async function notasIniciais(cofre, v, f) {
  const escrever = (rel, texto) => writeFile(path.join(cofre, rel), texto, 'utf8')
  for (const c of v.categorias) await escrever(`60 Mapas/Mapa · ${c}.md`, `${frontmatter(c, 'mapa')}# Mapa · ${c}\n\nVolta para [[Início]].\n\n## Notas\n`)
  await escrever('Início.md', `${frontmatter(v.primeiraCategoria, 'mapa')}# Início\n\nO cérebro de ${v.agente}. Cada nota é uma estrela no céu.\n\n## Mapas\n${v.categorias.map((c) => `- [[Mapa · ${c}]]`).join('\n')}\n\n## Para começar\n- [[Sobre ${v.pessoa}]]\n- [[Como trabalhamos juntos]]\n`)
  const memoria = v.categorias.find((c) => /mem/i.test(c)) || v.primeiraCategoria
  await escrever(`${v.pastaMemoria}/Sobre ${v.pessoa}.md`, `${frontmatter(memoria, 'memoria')}# Sobre ${v.pessoa}\n\n${lista(f.pessoa.sobre, '- (o que a entrevista revelou sobre a pessoa)')}\n\nLigada a [[Mapa · ${memoria}]] · [[Como trabalhamos juntos]]\n`)
  await escrever(`${v.pastaMemoria}/Como trabalhamos juntos.md`, `${frontmatter(memoria, 'memoria')}# Como trabalhamos juntos\n\nCombinados da entrevista de criação.\n\n- **Nada é apagado** por ${v.agente}: ele só sugere.\n- **Nada é concluído** sem ${v.pessoa} confirmar.\n- **E-mail:** só rascunhos; quem envia é ${v.pessoa}.\n${lista(f.regras)}\n\n## O que ${v.agente} faz\n${lista(f.objetivos)}\n\nLigada a [[Sobre ${v.pessoa}]] · [[Mapa · ${memoria}]]\n`)
}

async function montarCofre(cofre, v, f, skills) {
  for (const p of [...PASTAS_DO_COFRE, v.pastaMemoria, '.claude/skills', '.obsidian']) await mkdir(path.join(cofre, p), { recursive: true })
  await writeFile(path.join(cofre, 'CLAUDE.md'), preencher(await readFile(path.join(MODELO, 'cofre', 'CLAUDE.md'), 'utf8'), v))
  for (const s of skills) {
    const texto = await readFile(path.join(MODELO, 'cofre', 'claude', 'skills', s, 'SKILL.md'), 'utf8')   // no molde, sem o ponto (pacotes de skill podem ignorar pastas ocultas)
    await mkdir(path.join(cofre, '.claude', 'skills', s), { recursive: true })
    await writeFile(path.join(cofre, '.claude', 'skills', s, 'SKILL.md'), preencher(texto, v))
  }
  await writeFile(path.join(cofre, '.claude', 'settings.json'), JSON.stringify(await configuracaoDoCofre(cofre), null, 2))
  await writeFile(path.join(cofre, '.obsidian', 'app.json'), JSON.stringify({ newFileLocation: 'folder', newFileFolderPath: '00 Caixa de entrada', useMarkdownLinks: false, newLinkFormat: 'shortest', alwaysUpdateLinks: true }, null, 2))
  await writeFile(path.join(cofre, '.obsidian', 'daily-notes.json'), JSON.stringify({ folder: '40 Diário', format: 'YYYY-MM-DD' }))
  await writeFile(path.join(cofre, '.gitignore'), '.obsidian/workspace*.json\n.obsidian/cache\n.trash/\n.DS_Store\n')
  await notasIniciais(cofre, v, f)
}

/** Os atalhos de abrir e desligar (só o processo do assistente, na porta dele). */
async function montarAtalhos(destino, v) {
  const abrir = `#!/bin/zsh\n# Abre ${v.agente}: liga o servidor (se preciso) e abre a tela.\nexport PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"\nRAIZ="${destino}"\nENDERECO="http://localhost:${v.porta}"\nif ! curl -s -o /dev/null "$ENDERECO/api/estado"; then\n  mkdir -p "$RAIZ/.tmp"\n  nohup node "$RAIZ/app/servidor/servidor.mjs" >> "$RAIZ/.tmp/servidor.log" 2>&1 &\n  for _ in {1..20}; do curl -s -o /dev/null "$ENDERECO/api/estado" && break; sleep 0.5; done\nfi\nif curl -s -o /dev/null "$ENDERECO/api/estado"; then open "$ENDERECO"; echo "${v.agente} no ar: $ENDERECO"\nelse echo "Não ligou. Veja $RAIZ/.tmp/servidor.log"; read -k 1 "?Aperte uma tecla…"; fi\n`
  const parar = `#!/bin/zsh\n# Desliga ${v.agente}: só o processo do servidor dele, na porta ${v.porta}.\nPIDS=(\${(f)"$(lsof -a -ti tcp:${v.porta} -sTCP:LISTEN 2>/dev/null)"})\n(( \${#PIDS} == 0 )) && { echo "Já estava desligado."; exit 0 }\nfor PID in $PIDS; do ps -o command= -p "$PID" | grep -q "app/servidor/servidor.mjs" && kill "$PID" && echo "Desligado."; done\n`
  for (const [nome, texto] of [['abrir.command', abrir], ['parar.command', parar]]) {
    await writeFile(path.join(destino, 'ferramentas', nome), texto); await chmod(path.join(destino, 'ferramentas', nome), 0o755)
  }
}

/** Os textos das rotinas (avisos no TickTick) e o cron em UTC, 10 minutos antes de cada aviso. */
async function montarRotinas(destino, v, f) {
  if (!v.ticktick || f.avisos === null) return []
  const base = preencher(await readFile(path.join(MODELO, 'rotinas', '_base.md'), 'utf8'), v)
  const [sinal, hh, mm] = v.offset.match(/([+-])(\d{2}):(\d{2})/).slice(1), desloc = (sinal === '-' ? 1 : -1) * (Number(hh) * 60 + Number(mm))
  const cron = (hora, dias) => {
    const [h, m] = hora.split(':').map(Number), total = h * 60 + m - 10 + desloc, dia = Math.floor(total / 1440), min = ((total % 1440) + 1440) % 1440
    return `${min % 60} ${Math.floor(min / 60)} * * ${dias.map((d) => (d + dia + 7) % 7).join(',')}`
  }
  const rotinas = [['manha', v.horaManha, [1, 2, 3, 4, 5], '🌅 Resumo do dia'], ['checkpoint', v.horaCheckpoint, [1, 2, 3, 4, 5], '☀️ Checkpoint'],
    ['checkin', v.horaCheckin, [1, 2, 3, 4, 5], '🌙 Check-in'], ['fimdesemana', v.horaFimDeSemana, [0, 6], '🌅 Bom dia']]
  const saida = []
  for (const [chave, hora, dias, titulo] of rotinas) {
    const parte = preencher(await readFile(path.join(MODELO, 'rotinas', `${chave}.md`), 'utf8'), v)
    const texto = `${base}\n${parte}`.replace(/<HORA> = /, '').replace(/<HORA>/g, hora)
    saida.push({ nome: `${v.agente} · ${titulo} (${hora})`, cron: cron(hora, dias), prompt: texto })
  }
  await writeFile(path.join(destino, 'rotinas.json'), JSON.stringify(saida, null, 2))
  return saida
}

/** Registra o cofre no Obsidian (se o Obsidian já foi aberto alguma vez neste Mac). Faz cópia de segurança antes. */
async function registrarNoObsidian(cofre) {
  const arquivo = path.join(os.homedir(), 'Library', 'Application Support', 'obsidian', 'obsidian.json')
  if (!(await existe(arquivo))) return 'o Obsidian ainda não foi aberto neste Mac: abra-o e escolha "Abrir pasta como cofre"'
  const texto = await readFile(arquivo, 'utf8'), dados = JSON.parse(texto)
  await writeFile(`${arquivo}.antes-do-assistente`, texto)
  dados.vaults ||= {}
  if (!Object.values(dados.vaults).some((v) => v.path === cofre)) dados.vaults[Math.random().toString(16).slice(2, 18).padEnd(16, '0')] = { path: cofre, ts: Date.now(), open: false }
  await writeFile(arquivo, JSON.stringify(dados))
  return 'cofre registrado no Obsidian'
}

function iniciarGit(cofre, v) {
  const git = (...args) => execFileSync('git', ['-C', cofre, ...args], { stdio: 'ignore' })
  git('init', '-q'); git('config', 'user.name', v.agente); git('config', 'user.email', 'assistente@local')
  git('add', '-A'); git('commit', '-q', '-m', `cofre: nascimento de ${v.agente}`)
}

async function principal() {
  const args = lerArgumentos(process.argv.slice(2)), f = JSON.parse(await readFile(args.ficha, 'utf8'))
  const { skills } = validarFicha(f)
  const porta = f.porta || await portaLivre(), v = variaveis(f, { porta })
  const destino = path.resolve(args.destino || path.join(os.homedir(), `assistente-${slug(v.agente)}`))
  if (await existe(destino)) throw new Error(`já existe ${destino}: não sobrescrevo nada. Escolha outro --destino ou outro nome.`)
  const cofre = path.join(destino, v.agente)
  await mkdir(path.join(destino, 'ferramentas'), { recursive: true }); await mkdir(path.join(destino, '.tmp'), { recursive: true })
  await cp(path.join(MODELO, 'servidor'), path.join(destino, 'app', 'servidor'), { recursive: true })
  await cp(path.join(MODELO, 'frontend'), path.join(destino, 'app', 'frontend'), { recursive: true })
  await montarCofre(cofre, v, f, skills)
  const config = { agente: v.agente, tratamento: v.pessoa, cofre: v.agente, porta, cor: v.cor, categorias: v.categorias, pastaMemoria: v.pastaMemoria,
    fuso: v.fuso, cidade: v.cidade, integracoes: f.integracoes || [], ticktick: v.ticktick ? f.ticktick : null }
  await writeFile(path.join(destino, 'config.json'), JSON.stringify(config, null, 2))
  await writeFile(path.join(destino, 'ficha.json'), JSON.stringify(f, null, 2))
  await montarAtalhos(destino, v)
  const rotinas = await montarRotinas(destino, v, f)
  if (args.git) iniciarGit(cofre, v)
  const atalho = path.join(os.homedir(), 'Desktop', `${v.agente}.command`)
  if (args.atalho && !(await existe(atalho))) await symlink(path.join(destino, 'ferramentas', 'abrir.command'), atalho)
  const obsidian = args.obsidian ? await registrarNoObsidian(cofre) : 'pulado'
  process.stdout.write(`${JSON.stringify({ ok: true, destino, cofre, endereco: `http://localhost:${porta}`, skills, rotinas: rotinas.map((r) => ({ nome: r.nome, cron: r.cron })), atalho: args.atalho ? atalho : null, obsidian }, null, 2)}\n`)
}

principal().catch((erro) => { process.stderr.write(`ERRO: ${erro.message}\n`); process.exit(1) })
