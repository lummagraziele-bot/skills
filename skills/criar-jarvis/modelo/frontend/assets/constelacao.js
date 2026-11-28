// O céu do assistente: cada categoria é uma constelação em volta do núcleo (o próprio assistente). Cada estrela é uma nota do
// cofre, e as linhas são os [[links]]. O céu gira devagar; quando o assistente fala, o núcleo pulsa e as estrelas cintilam;
// as notas que ele lê ou escreve acendem. Roda do mouse aproxima, arrastar move, duplo clique volta ao centro.
const TONS = ['#f2c46d', '#9a86e8', '#e8836b', '#4fc3b9', '#e07b98', '#7f9be8', '#f0a97a', '#c9d36a', '#b6a3e0', '#8fb8c9', '#d9a0e0', '#7fd1a0']

function semente(texto) { let h = 2166136261; for (const c of texto) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0 }
function aleatorio(s) { let x = s >>> 0; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296) }
export const corDaCategoria = (i) => TONS[((i % TONS.length) + TONS.length) % TONS.length]

/** A posição de cada nota (em unidades do céu: 1 = metade do menor lado da tela), estável pelo caminho da nota. */
function posicionar(notas, nCategorias) {
  const porCategoria = new Map()
  for (const n of notas) porCategoria.set(n.cat, (porCategoria.get(n.cat) || 0) + 1)
  return notas.map((n, i) => {
    const r = aleatorio(semente(n.nome)), ang = -Math.PI / 2 + (n.cat / Math.max(1, nCategorias)) * Math.PI * 2
    const raio = 0.13 + 0.05 * Math.sqrt(porCategoria.get(n.cat) || 1), d = Math.sqrt(r()) * raio, t = r() * Math.PI * 2
    return { ...n, i, x: Math.cos(ang) * 0.62 + Math.cos(t) * d, y: Math.sin(ang) * 0.62 + Math.sin(t) * d, fase: r() * 6.28, ritmo: 0.6 + r() * 1.6 }
  })
}

function ligar(notas) {
  const indice = new Map(notas.map((n) => [n.nome, n.i])), links = [], vistos = new Set()
  for (const n of notas) for (const alvo of n.links || []) {
    const j = indice.get(alvo), chave = j == null ? '' : [Math.min(n.i, j), Math.max(n.i, j)].join('-')
    if (j != null && !vistos.has(chave)) { vistos.add(chave); links.push([n.i, j]) }
  }
  const grau = new Array(notas.length).fill(0)
  for (const [a, b] of links) { grau[a]++; grau[b]++ }
  return { links, grau }
}

export function criarCeu({ canvas, notas: iniciais, categorias, cor }) {
  const ctx = canvas.getContext('2d')
  let notas = [], links = [], grau = [], luz = new Float32Array(0), tela = []
  let largura = 1, altura = 1, escala = 1, giro = 0, fala = 0, falaAlvo = 0, tempo = 0, antes = performance.now()
  let hover = -1, marcadas = new Set()
  const vista = { x: 0, y: 0, k: 1 }
  const fundo = Array.from({ length: 260 }, (_, i) => { const r = aleatorio(i * 7919 + 13); return [r(), r(), r() * 0.9 + 0.2, r() * 6.28] })

  function montar(lista) {
    notas = posicionar(lista, categorias.length)
    ;({ links, grau } = ligar(notas))
    luz = new Float32Array(notas.length); hover = -1; marcadas = new Set()
  }
  function medir() {
    const dpr = Math.min(devicePixelRatio || 1, 2), caixa = canvas.getBoundingClientRect()
    largura = caixa.width; altura = caixa.height
    canvas.width = largura * dpr; canvas.height = altura * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    escala = Math.min(largura, altura) / 2
  }
  new ResizeObserver(medir).observe(canvas); medir()

  /** Unidades do céu → pixels da tela (com o giro lento, o zoom e o arraste). */
  function projetar(x, y) {
    const c = Math.cos(giro), s = Math.sin(giro), rx = x * c - y * s, ry = x * s + y * c
    return [largura / 2 + vista.x + rx * escala * vista.k, altura / 2 + vista.y + ry * escala * vista.k]
  }

  function desenharFundo() {
    for (const [x, y, b, f] of fundo) {
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(tempo * 0.6 + f) * b
      ctx.fillStyle = '#cfd8ff'; ctx.fillRect(x * largura, y * altura, b, b)
    }
    ctx.globalAlpha = 1
  }
  function desenharNucleo(cx, cy) {
    const r = (22 + 3 * Math.sin(tempo * 1.4) + 14 * fala) * Math.min(1.6, vista.k)
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 3.2)
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, cor); g.addColorStop(0.45, `${cor}55`); g.addColorStop(1, `${cor}00`)
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 3.2, 0, Math.PI * 2); ctx.fill()
  }
  function desenharRaiosELinhas(cx, cy) {
    ctx.lineWidth = 1
    categorias.forEach((_, ci) => {
      const ang = -Math.PI / 2 + (ci / categorias.length) * Math.PI * 2, [x, y] = projetar(Math.cos(ang) * 0.62, Math.sin(ang) * 0.62)
      ctx.strokeStyle = `${cor}14`; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke()
    })
    for (const [a, b] of links) {
      const perto = hover === a || hover === b || (marcadas.has(a) && marcadas.has(b))
      ctx.strokeStyle = perto ? 'rgba(255,240,210,.55)' : 'rgba(200,210,255,.13)'
      ctx.beginPath(); ctx.moveTo(...tela[a]); ctx.lineTo(...tela[b]); ctx.stroke()
    }
  }
  function desenharEstrela(n) {
    const [x, y] = tela[n.i], brilho = 0.62 + 0.38 * Math.sin(tempo * n.ritmo * (1 + 2.5 * fala) + n.fase)
    const r = (1.6 + Math.sqrt(grau[n.i]) * 0.9) * (1 + 0.5 * luz[n.i] + (hover === n.i ? 0.6 : 0) + (marcadas.has(n.i) ? 0.4 : 0)) * Math.min(1.8, Math.sqrt(vista.k))
    const halo = r * (4 + 6 * luz[n.i] + 2 * fala), tom = corDaCategoria(n.cat)
    const g = ctx.createRadialGradient(x, y, 0, x, y, halo)
    g.addColorStop(0, `rgba(255,255,255,${Math.min(1, brilho + luz[n.i])})`); g.addColorStop(0.25, `${tom}cc`); g.addColorStop(1, `${tom}00`)
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, halo, 0, Math.PI * 2); ctx.fill()
    if (marcadas.has(n.i)) { ctx.strokeStyle = `${cor}dd`; ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, Math.PI * 2); ctx.stroke() }
  }
  function desenharRotulos() {
    ctx.font = '500 11px "DM Sans", system-ui, sans-serif'; ctx.textAlign = 'center'
    categorias.forEach((nome, ci) => {
      const ang = -Math.PI / 2 + (ci / categorias.length) * Math.PI * 2, [x, y] = projetar(Math.cos(ang) * 0.9, Math.sin(ang) * 0.9)
      ctx.fillStyle = `${corDaCategoria(ci)}99`; ctx.fillText(nome.toUpperCase(), x, y)
    })
    if (vista.k > 1.6) {
      ctx.font = '400 11px "DM Sans", system-ui, sans-serif'; ctx.fillStyle = 'rgba(230,235,255,.75)'
      for (const n of notas) if (grau[n.i] > 0 || n.i === hover) ctx.fillText(n.titulo, tela[n.i][0], tela[n.i][1] - 10)
    }
  }

  function quadro(agora) {
    const dt = Math.min(0.05, (agora - antes) / 1000); antes = agora; tempo += dt
    giro += dt * 0.006
    fala += (falaAlvo - fala) * Math.min(1, dt * (falaAlvo > fala ? 4 : 1.2))
    for (let i = 0; i < luz.length; i++) if (luz[i] > 0) luz[i] = Math.max(0, luz[i] - dt * 0.25)
    tela = notas.map((n) => projetar(n.x, n.y))
    ctx.clearRect(0, 0, largura, altura)
    desenharFundo()
    const [cx, cy] = projetar(0, 0)
    desenharRaiosELinhas(cx, cy)
    desenharNucleo(cx, cy)
    for (const n of notas) desenharEstrela(n)
    desenharRotulos()
    requestAnimationFrame(quadro)
  }

  // ---------- ponteiro: passar por cima mostra a nota, clique abre, roda aproxima, arrastar move ----------
  const ouvintes = { passar: () => {}, clicar: () => {} }
  const notaEm = (x, y) => { let melhor = -1, dmin = 14; tela.forEach(([px, py], i) => { const d = Math.hypot(px - x, py - y); if (d < dmin) { dmin = d; melhor = i } }); return melhor }
  const local = (ev) => { const c = canvas.getBoundingClientRect(); return [ev.clientX - c.left, ev.clientY - c.top] }
  let arraste = null
  canvas.addEventListener('pointerdown', (ev) => { arraste = { x: ev.clientX, y: ev.clientY, andou: 0 }; canvas.setPointerCapture(ev.pointerId) })
  canvas.addEventListener('pointermove', (ev) => {
    if (arraste) { const dx = ev.clientX - arraste.x, dy = ev.clientY - arraste.y; arraste.andou += Math.hypot(dx, dy); vista.x += dx; vista.y += dy; arraste.x = ev.clientX; arraste.y = ev.clientY; return }
    const [x, y] = local(ev); hover = notaEm(x, y)
    canvas.style.cursor = hover >= 0 ? 'pointer' : 'grab'
    ouvintes.passar(hover >= 0 ? { ...notas[hover], tx: tela[hover][0], ty: tela[hover][1] } : null)
  })
  canvas.addEventListener('pointerup', (ev) => {
    const foiClique = arraste && arraste.andou < 5; arraste = null
    if (!foiClique) return
    const [x, y] = local(ev), i = notaEm(x, y)
    if (i >= 0) ouvintes.clicar(notas[i])
  })
  canvas.addEventListener('pointerleave', () => { hover = -1; ouvintes.passar(null) })
  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault()
    const [x, y] = local(ev), k = Math.max(0.6, Math.min(5, vista.k * Math.exp(-ev.deltaY * 0.0015))), f = k / vista.k
    vista.x = (vista.x + largura / 2 - x) * f - largura / 2 + x; vista.y = (vista.y + altura / 2 - y) * f - altura / 2 + y; vista.k = k
  }, { passive: false })
  canvas.addEventListener('dblclick', () => { Object.assign(vista, { x: 0, y: 0, k: 1 }) })

  montar(iniciais)
  requestAnimationFrame(quadro)
  return {
    get notas() { return notas },
    recarregar(lista) { montar(lista) },
    indice: (nome) => notas.findIndex((n) => n.nome === nome),
    acender(indices) { for (const i of indices) if (i >= 0 && i < luz.length) luz[i] = 1 },
    falar(ligado) { falaAlvo = ligado ? 1 : 0 },
    marcar(indices) { marcadas = new Set(indices) },
    vizinhosDe(nome) { const i = notas.findIndex((n) => n.nome === nome); return links.filter(([a, b]) => a === i || b === i).map(([a, b]) => notas[a === i ? b : a]) },
    aoPassar(fn) { ouvintes.passar = fn },
    aoClicar(fn) { ouvintes.clicar = fn },
  }
}
