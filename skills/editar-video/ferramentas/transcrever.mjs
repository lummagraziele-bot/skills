// Transcreve a fala do vídeo em português, no próprio Mac (whisper.cpp), em trechos curtos (bons para legenda de Reels).
// Gera em <pasta do vídeo>/editados/: <nome>.srt (legenda editável), <nome>.transcricao.txt (para ler, com tempos) e
// <nome>.transcricao.json (os trechos, para os cortes por frase). Nunca sobrescreve: se já existir, cria (2), (3)…
// Uso: node transcrever.mjs <video> [--idioma pt] [--trecho N]   (--trecho = máximo de caracteres por legenda; padrão 26 em pé, 42 deitado)
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'
import { argumentos, ffmpeg, medir, saidaPara, tempoSrt, WHISPER, MODELO } from './base.mjs'

function extrairAudio(video) {
  const wav = path.join(mkdtempSync(path.join(os.tmpdir(), 'editar-video-')), 'audio.wav')
  ffmpeg(['-i', video, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', wav])
  return wav
}

function rodarWhisper(wav, idioma, trecho) {
  const prefixo = wav.replace(/\.wav$/, '')
  const r = spawnSync(WHISPER, ['-m', MODELO, '-l', idioma, '-f', wav, '-oj', '-of', prefixo, '--max-len', String(trecho), '--split-on-word', '-np'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (r.status !== 0) throw new Error(`whisper falhou: ${(r.stderr || '').trim().split('\n').slice(-5).join('\n')}`)
  const dados = JSON.parse(readFileSync(`${prefixo}.json`, 'utf8'))
  return (dados.transcription || []).map((s) => ({ ini: s.offsets.from / 1000, fim: s.offsets.to / 1000, texto: s.text.trim() })).filter((s) => s.texto && !/^\[.*\]$/.test(s.texto))
}

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`

function principal() {
  const a = argumentos(), video = a._[0]
  if (!video || !existsSync(video)) throw new Error('uso: node transcrever.mjs <video> [--idioma pt] [--trecho 42]')
  if (!existsSync(MODELO)) throw new Error(`modelo de voz não encontrado em ${MODELO}`)
  const { duracao, temAudio, largura, altura } = medir(video)
  if (!temAudio) throw new Error('o vídeo não tem áudio')
  const trecho = Number(a.trecho || (altura > largura ? 26 : 42))       // vídeo em pé (Reels): legendas curtas, até ~2 linhas
  const segmentos = rodarWhisper(extrairAudio(video), a.idioma || 'pt', trecho)
  const srt = saidaPara(video, 'legenda', '.srt'), txt = saidaPara(video, 'transcricao', '.txt'), json = saidaPara(video, 'transcricao', '.json')
  writeFileSync(srt, segmentos.map((s, i) => `${i + 1}\n${tempoSrt(s.ini)} --> ${tempoSrt(s.fim)}\n${s.texto}\n`).join('\n'))
  writeFileSync(txt, segmentos.map((s) => `[${mmss(s.ini)}–${mmss(s.fim)}] ${s.texto}`).join('\n') + '\n')
  writeFileSync(json, JSON.stringify({ video: path.resolve(video), duracao, segmentos }, null, 2))
  process.stdout.write(`${JSON.stringify({ ok: true, trechos: segmentos.length, duracao: Math.round(duracao), srt, txt, json }, null, 2)}\n`)
}

try { principal() } catch (erro) { process.stderr.write(`ERRO: ${erro.message}\n`); process.exit(1) }
