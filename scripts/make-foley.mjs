#!/usr/bin/env node
/**
 * Sons de coisas reais (porta, tesoura, teclado, chuva...) e de movimento, feitos no PC pelo Earshot. Sem internet, crédito ou IA paga.
 * Uso: npm run make-foley                          → recria a biblioteca (real-*, transicao-*, anima-*, move-* e ambiente-*)
 *      npm run make-foley -- porta-fecha moedas    → só esses
 *      npm run make-foley -- --pedido "an office stapler pressed" grampeador → som avulso, em public/media (pedido em inglês)
 *
 * O Earshot é MIT, o que ele gera é nosso, inclusive em vídeo comercial, e as gravações de origem são de domínio público.
 * Instalação (uma vez): ver skills/webcode-motion/references/sons.md
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SFX = path.join('public', 'sfx');

// nome no editor: desenho do Earshot (`earshot sounds --search PALAVRA` mostra os outros). `db` sobe o que sai baixo demais.
const real = {
  // Atendimento e salão
  'tesoura': { sound: 'scissors/cut' },
  'spray': { sound: 'spray_can/spray' },
  'agua-torneira': { sound: 'faucet/run', dur: 3 },
  'pano': { sound: 'cloth/rustle' },
  'ziper': { sound: 'zipper/jacket' },
  'cafe-servido': { sound: 'drink/pour' },
  // Lugar
  'porta-abre': { sound: 'door/opening' },
  'porta-fecha': { sound: 'door/shut' },
  'porta-batida': { sound: 'door/knock' },
  'campainha': { sound: 'doorbell/ring' },
  'gaveta': { sound: 'drawer/wood' },
  'interruptor': { sound: 'switch/lamp' },
  'passos': { sound: 'step/heels', events: 5 },
  'relogio-parede': { sound: 'clock/mechanical', events: 5 },
  // Celular, mesa e papel
  'celular-vibra': { sound: 'phone/vibrate' },
  'celular-toca': { sound: 'phone/ring' },
  'teclado': { sound: 'keyboard/laptop', events: 12 },
  'tecla': { sound: 'tick/key' },
  'mouse': { sound: 'click/mouse' },
  'pagina': { sound: 'page/turn' },
  'papel-amassa': { sound: 'paper/ball' },
  'papel-rasga': { sound: 'paper/rip' },
  'caneta': { sound: 'pen/ballpoint' },
  'lapis-escreve': { sound: 'pencil/write' },
  // Dinheiro e comemoração
  'moedas': { sound: 'coins/floor' },
  'caixa-registradora': { sound: 'cash_register/open' },
  'rolha': { sound: 'cork/bottle' },
  'brinde': { sound: 'glass/cheers' },
  'palmas': { sound: 'applause/audience', dur: 4 },
  'camera-foto': { sound: 'camera/shutter' },
  // Corte de vídeo: gestos reais, secos e curtos
  'surge': { sound: 'thump/door' },
  'titulo': { sound: 'title/bag' },
  'logo': { sound: 'logo/bag' },
  'queda-seca': { sound: 'drop/sack' },
  'passa-rapido': { sound: 'whoosh/fast' },
  'passa-suave': { sound: 'whoosh/sweep' },
  'cartao-desliza': { sound: 'slide/paper' },
  'subida-ar': { sound: 'rise/breath' },
  'brilho-lamina': { sound: 'shine/blade' },
};
// Troca de cena: ar, subida, queda e falha.
const transicao = {
  'ar-curto': { sound: 'whoosh_fast/tight' },
  'ar-forte': { sound: 'whoosh_fast/heavy' },
  'ar-chicote': { sound: 'whoosh_fast/whip' },
  'ar-assobio': { sound: 'whoosh_fast/whistle' },
  'ar-invertido': { sound: 'whoosh_fast/reverse' },
  'grande': { sound: 'whoosh_big/deep' },
  'grande-batida': { sound: 'whoosh_big/thump_deep' },
  'rajada': { sound: 'whoosh_big/gust' },
  'capa': { sound: 'whoosh_big/cape' },
  'voa-longe': { sound: 'pass/air' },
  'suga': { sound: 'suck/in' },
  'suga-e-bate': { sound: 'impact/suck' },
  'entra': { sound: 'swoosh/in' },
  'sai': { sound: 'swoosh/out' },
  'zip-sobe': { sound: 'pro_zip/up' },
  'zip-desce': { sound: 'pro_zip/down' },
  'falha': { sound: 'glitch/stutter' },
  'falha-curta': { sound: 'glitch/hit' },
  'prepara': { sound: 'riser/rush' },
  'prepara-longa': { sound: 'riser/tension' },
  'queda-grave': { sound: 'sub_drop/pro' },
  'descida': { sound: 'downlifter/air_fall' },
  'prato-invertido': { sound: 'cymbal/reverse' },
  'vinil': { sound: 'record/scratch' },
  'cortina': { sound: 'curtain/draw' },
  'para-tudo': { sound: 'stop/tape' },
};
// Elemento gráfico que entra, brilha, bate ou assina.
const anima = {
  'aparece': { sound: 'pro_pop_in/round' },
  'aparece-seco': { sound: 'pro_pop_in/knock' },
  'aparece-duplo': { sound: 'pro_pop_in/double' },
  'pop-macio': { sound: 'pop/soft' },
  'pop-bolha': { sound: 'pop/bubble' },
  'dedo': { sound: 'pro_tap/finger' },
  'mola': { sound: 'jump/spring' },
  'brilho-passa': { sound: 'shine/sweep', db: 14 },
  'brilho-ponto': { sound: 'shine/glint' },
  'faiscas': { sound: 'sparkle/burst' },
  'letra': { sound: 'pro_typing_key/tick' },
  'passa-mouse': { sound: 'pro_hover_tick/soft' },
  'liga': { sound: 'toggle/on' },
  'desliga': { sound: 'toggle/off' },
  'titulo-bate': { sound: 'slam/title' },
  'impacto-curto': { sound: 'pro_impact/short' },
  'impacto-grave': { sound: 'impact/deep' },
  'marca-brilha': { sound: 'logo_sting/soft_bloom' },
  'marca-seca': { sound: 'pro_logo_sting/sweep_hit' },
};
// Objeto se mexendo.
const move = {
  'painel': { sound: 'slide/panel' },
  'folha-vira': { sound: 'paper/page' },
  'carta': { sound: 'paper/card' },
  'bola-quica': { sound: 'ball/bounce' },
  'cadeira-rola': { sound: 'office_chair/roll' },
  'skate': { sound: 'skateboard/roll' },
  'roda-gira': { sound: 'bicycle/freewheel' },
  'corda-gira': { sound: 'whoosh/rope' },
  'tecido': { sound: 'whoosh/cloth' },
  'caixa-cai': { sound: 'heavy_drop/floor' },
  'metal-cai': { sound: 'metal/drop' },
  'lata-cai': { sound: 'can/drop' },
  'moeda-quica': { sound: 'coin/drop' },
  'moeda-voa': { sound: 'coin/flip' },
  'dados': { sound: 'dice/throw' },
  'livro-fecha': { sound: 'book/close' },
  'janela-abre': { sound: 'window/open' },
  'porta-automatica': { sound: 'door/slide' },
  'portao': { sound: 'garage_door/open' },
  'fita-adesiva': { sound: 'tape/roll' },
  'trava': { sound: 'lock/latch' },
  'clipe': { sound: 'clip/snap' },
  'gota-cai': { sound: 'drip/plink' },
  'mergulho': { sound: 'splash/big' },
};
const ambiente = {
  'cafe': { sound: 'cafe/busy' },
  'rua': { sound: 'city/street' },
  'chuva': { sound: 'rain/umbrella' },
  'mar': { sound: 'waves/sand' },
  'fogueira': { sound: 'fire/camp' },
  'grilos': { sound: 'night/crickets' },
};

const recipes = {
  ...Object.fromEntries(
    Object.entries({ real, transicao, anima, move }).flatMap(([prefix, sounds]) =>
      Object.entries(sounds).map(([n, r]) => [`${prefix}-${n}`, { ...r, ext: 'wav' }]),
    ),
  ),
  ...Object.fromEntries(Object.entries(ambiente).map(([n, r]) => [`ambiente-${n}`, { dur: 19, loop: false, ...r, ext: 'mp3' }])),
};

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', env: { ...process.env, EARSHOT_OFFLINE: '1', PYTHONUTF8: '1' } });
  if (r.error?.code === 'ENOENT') throw new Error(`Não achei "${cmd}". Instalação em skills/webcode-motion/references/sons.md`);
  if (r.status !== 0) throw new Error(`${cmd} falhou: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout;
};

/** Mono em 44,1 kHz, como o resto da biblioteca. O ambiente vai em mp3, porque 20 s em wav pesam demais. */
const convert = (from, to, db = 0) =>
  run('ffmpeg', ['-v', 'error', '-y', '-i', from, '-af', `volume=${db}dB`, '-ac', '1', '-ar', '44100', ...(to.endsWith('.mp3') ? ['-b:a', '96k'] : []), to]);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'foley-'));
try {
  const args = process.argv.slice(2);
  if (args[0] === '--pedido') {
    const [, want, name] = args;
    if (!want || !/^[a-z0-9-]+$/.test(name ?? '')) throw new Error('Uso: --pedido "som em inglês" nome-em-minusculas');
    const out = path.join('public', 'media', `${name}.wav`);
    if (fs.existsSync(out)) throw new Error(`${out} já existe: escolha outro nome`);
    // A resposta diz se o catálogo não tem o som pedido e entregou só o mais próximo: leia antes de usar.
    console.log(run('earshot', ['make', want, '-o', path.join(tmp, 'som.wav')]).replaceAll('som.wav', out));
    convert(path.join(tmp, 'som.wav'), out);
  } else {
    const chosen = Object.entries(recipes).filter(([n]) => !args.length || args.some((a) => n === a || n.endsWith(`-${a}`)));
    if (!chosen.length) throw new Error(`Nenhum som com esse nome. Existem: ${Object.keys(recipes).join(', ')}`);
    const spec = path.join(tmp, 'spec.json');
    fs.writeFileSync(spec, JSON.stringify({ sounds: chosen.map(([name, { ext: _, db: __, ...r }]) => ({ name, ...r })) }));
    console.log(run('earshot', ['make', '--spec', spec, '-o', tmp]));
    fs.mkdirSync(SFX, { recursive: true });
    for (const [name, { ext, db }] of chosen) convert(path.join(tmp, `${name}.wav`), path.join(SFX, `${name}.${ext}`), db);
    console.log(`✓ ${chosen.length} sons em ${SFX}`);
  }
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exitCode = 1;
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
