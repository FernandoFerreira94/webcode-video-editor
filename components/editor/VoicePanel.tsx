'use client';
import React, { useEffect, useState } from 'react';
import { voiceSignature } from '../../src/audio/signature';
import type { EditorStore } from './store';

const PRESETS = [
  ['original', 'Original'],
  ['grave', 'Grave'],
  ['agudo', 'Agudo'],
  ['radio', 'Rádio'],
  ['locutor', 'Locutor'],
  ['robo', 'Robô'],
  ['eco', 'Eco'],
] as const;

/** Voz: efeito e tom grátis (ffmpeg no seu PC) ou troca de voz por IA (ElevenLabs, gasta créditos). */
export const VoicePanel: React.FC<{ store: EditorStore; name: string }> = ({ store, name }) => {
  const { project } = store;
  const v = project.voice;
  const [busy, setBusy] = useState<null | 'local' | 'ai'>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [voices, setVoices] = useState<{ id: string; name: string }[] | null>(null);

  useEffect(() => {
    fetch('/api/voices')
      .then((r) => r.json())
      .then((b) => setVoices(b.available ? b.voices : []))
      .catch(() => setVoices([]));
  }, []);

  const setVoice = (patch: Partial<typeof v>) => store.setProject({ ...project, voice: { ...v, ...patch } });

  const run = async (mode: 'local' | 'ai') => {
    if (mode === 'ai' && !window.confirm('A troca de voz por IA usa créditos da sua conta ElevenLabs. Continuar?')) return;
    setBusy(mode);
    setMsg(null);
    try {
      const res = await fetch(`/api/projects/${name}/voice`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode, project }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setVoice({ processedSrc: body.processedSrc, processedFrom: body.processedFrom });
      setMsg(body.processedSrc ? 'Voz aplicada.' : 'Voz original (sem efeito).');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const outdated = v.processedSrc && v.processedFrom && !v.processedFrom.startsWith('ia:') && v.processedFrom !== voiceSignature(v);

  if (!project.source) return <p className="hint">Este projeto não tem vídeo bruto, então não há voz para mudar.</p>;

  return (
    <div className="form">
      <label className="field enum">
        <span className="field-name">efeito</span>
        <select value={v.preset} onChange={(e) => setVoice({ preset: e.target.value as typeof v.preset })}>
          {PRESETS.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <label className="field number">
        <span className="field-name">tom: {v.pitch > 0 ? `+${v.pitch}` : v.pitch} semitons</span>
        <input type="range" min={-12} max={12} step={1} value={v.pitch} onChange={(e) => setVoice({ pitch: Number(e.target.value) })} />
      </label>
      <label className="field number">
        <span className="field-name">volume da voz: {Math.round(v.volume * 100)}%</span>
        <input type="range" min={0} max={2} step={0.05} value={v.volume} onChange={(e) => setVoice({ volume: Number(e.target.value) })} />
      </label>
      <button className="primary" disabled={busy !== null} onClick={() => run('local')}>
        {busy === 'local' ? 'Aplicando…' : 'Aplicar efeito e tom (grátis)'}
      </button>
      {outdated ? <p className="hint warn">Você mudou o efeito ou o tom. Clique em aplicar para ouvir.</p> : null}

      <h4>Troca de voz por IA</h4>
      {voices === null ? (
        <p className="hint">Carregando vozes…</p>
      ) : voices.length === 0 ? (
        <p className="hint">Para trocar a voz por IA, coloque ELEVENLABS_API_KEY no .env.local e reinicie o editor.</p>
      ) : (
        <>
          <label className="field enum">
            <span className="field-name">voz</span>
            <select value={v.aiVoiceId ?? ''} onChange={(e) => setVoice({ aiVoiceId: e.target.value || undefined })}>
              <option value="">Escolha uma voz</option>
              {voices.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <button disabled={busy !== null || !v.aiVoiceId} onClick={() => run('ai')}>
            {busy === 'ai' ? 'Trocando a voz…' : 'Trocar voz por IA (gasta créditos)'}
          </button>
        </>
      )}

      {v.processedSrc ? (
        <button onClick={() => setVoice({ processedSrc: null, processedFrom: undefined })}>Voltar ao som original do vídeo</button>
      ) : null}
      {msg ? <p className="hint">{msg}</p> : null}
    </div>
  );
};
