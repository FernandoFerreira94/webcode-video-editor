'use client';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ENGINES, VOICE_MODELS, estimate, type Engine, type Prices, type VoiceModel } from '../../src/clone/pricing';
import { CARDS, splitScript, suggestCard, type Card } from '../../src/clone/script';
import { Icon } from '../editor/ui';
import { usd } from './money';
import s from './clone.module.css';

export type ProfileOption = { id: string; name: string; photo: string; ready: boolean };

const CARD_NAMES: Record<Card, string> = {
  nenhum: 'Só o rosto e a legenda',
  visor: 'Visor de câmera',
  etapa: 'Etapa riscada',
  comparativo: 'Antes e depois (você põe os números)',
  identidade: 'Cartão de identidade',
  pedido: 'Caixa de pedido para a IA',
  botao: 'Botão de chamada',
};

const sendJson = async (url: string, init: RequestInit) => {
  const res = await fetch(url, { method: 'POST', ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'O editor não respondeu. Tente de novo.');
  return data;
};

const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'Algo falhou. Tente de novo.');

const NewProfile: React.FC<{ onDone: (id: string) => void; onCancel?: () => void }> = ({ onDone, onCancel }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { profile } = await sendJson('/api/clone', { body: new FormData(e.currentTarget) });
      onDone(profile.id);
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  return (
    <form className={s.profileForm} onSubmit={submit}>
      <label className="field">
        <span className="field-name">Nome do clone</span>
        <input name="name" required maxLength={60} placeholder="Ex.: Fernando, estúdio" />
      </label>
      <label className="field">
        <span className="field-name">Foto de rosto (opcional)</span>
        <input name="photo" type="file" accept="image/png,image/jpeg,image/webp" />
        <span className="field-hint">Aparece no ensaio e no cartão de identidade.</span>
      </label>
      <label className="field">
        <span className="field-name">Código do avatar na HeyGen</span>
        <input name="avatarId" autoComplete="off" />
      </label>
      <label className="field">
        <span className="field-name">Código da voz na ElevenLabs</span>
        <input name="voiceId" autoComplete="off" />
      </label>
      <p className={`field-hint ${s.wide}`}>Sem os dois códigos dá para montar o ensaio, mas não para gerar.</p>
      <fieldset className={s.consent}>
        <legend>Autorização de uso do rosto e da voz</legend>
        <label className="field">
          <span className="field-name">Nome completo de quem autorizou</span>
          <input name="person" required minLength={3} maxLength={120} />
        </label>
        <label className="field">
          <span className="field-name">Documento, áudio ou vídeo da autorização</span>
          <input name="consent" type="file" required accept=".pdf,image/*,video/mp4,video/quicktime,video/webm,audio/*" />
        </label>
        <p className={`field-hint ${s.wide}`}>Fica só neste PC e não vai para o GitHub. Sem este arquivo, nada é gerado.</p>
      </fieldset>
      {error ? <p className={`job-error ${s.wide}`} role="alert">{error}</p> : null}
      <div className={s.actions}>
        <button className="primary" disabled={busy}>
          {busy ? 'Salvando…' : 'Salvar clone'}
        </button>
        {onCancel ? (
          <button type="button" className="ghost" onClick={onCancel}>
            Cancelar
          </button>
        ) : null}
      </div>
    </form>
  );
};

/** Do roteiro ao ensaio. Nada aqui gasta: a geração paga fica no editor, com o valor escrito no botão. */
export const CloneStudio: React.FC<{ profiles: ProfileOption[]; prices: Prices }> = ({ profiles, prices }) => {
  const router = useRouter();
  const [profileId, setProfileId] = useState(profiles[0]?.id ?? '');
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [script, setScript] = useState('');
  // Escolhas presas ao texto da frase: mexer em outra frase não troca o card desta.
  const [cards, setCards] = useState<Record<string, Card>>({});
  const [motions, setMotions] = useState<Record<string, string>>({});
  const [engine, setEngine] = useState<Engine>('heygen-avatar-6-turbo');
  const [voiceModel, setVoiceModel] = useState<VoiceModel>('eleven_multilingual_v2');
  const [budget, setBudget] = useState(3);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phrases = useMemo(() => splitScript(script), [script]);
  const cost = phrases.length ? estimate({ script: phrases.join(' '), engine, voiceModel }, prices) : null;
  const over = cost !== null && cost.total > budget;
  const creating = adding || !profiles.length;

  const rehearse = async () => {
    const missing = creating ? 'Salve um clone primeiro.' : !title.trim() ? 'Dê um nome ao vídeo.' : !phrases.length ? 'Escreva o roteiro.' : phrases.length > 60 ? 'O roteiro passou de 60 frases. Divida em dois vídeos.' : null;
    setError(missing);
    if (missing) return;
    setBusy(true);
    try {
      const order = {
        profileId,
        engine,
        voiceModel,
        budgetUsd: budget,
        phrases: phrases.map((text, i) => ({ text, card: cards[text] ?? suggestCard(text, i), motion: motions[text] ?? '' })),
      };
      const { name } = await sendJson('/api/clone/ensaio', { headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title, order }) });
      router.push(`/editor/${name}`);
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <div className={s.page}>
      <header className={s.header}>
        <Link href="/" className="ib" aria-label="Voltar para os vídeos" title="Voltar para os vídeos">
          <Icon name="volta" size={20} />
        </Link>
        <h1>Criar com o clone</h1>
      </header>
      <main className={s.main}>
        <div className={s.steps}>
          <section aria-labelledby="quem">
            <h2 id="quem">Quem fala</h2>
            {creating ? (
              <NewProfile
                onCancel={profiles.length ? () => setAdding(false) : undefined}
                onDone={(id) => {
                  setProfileId(id);
                  setAdding(false);
                  router.refresh();
                }}
              />
            ) : (
              <div className={s.profiles} role="group" aria-labelledby="quem">
                {profiles.map((p) => (
                  <button key={p.id} className={s.profile} aria-pressed={p.id === profileId} onClick={() => setProfileId(p.id)}>
                    {p.photo ? <img src={`/${p.photo}`} alt="" /> : <span className={s.noPhoto}><Icon name="voz" /></span>}
                    <span>
                      <strong>{p.name}</strong>
                      <small>{p.ready ? 'Pronto para gerar' : 'Só ensaio: falta avatar ou voz'}</small>
                    </span>
                  </button>
                ))}
                <button className="ghost" onClick={() => setAdding(true)}>
                  Cadastrar outro
                </button>
              </div>
            )}
          </section>

          <section aria-labelledby="roteiro">
            <h2 id="roteiro">Roteiro</h2>
            <label className="field">
              <span className="field-name">Nome do vídeo</span>
              <input value={title} maxLength={80} onChange={(e) => (setTitle(e.target.value), setError(null))} />
            </label>
            <label className="field">
              <span className="field-name">O que o clone vai falar</span>
              <textarea className={s.script} rows={7} maxLength={4000} value={script} onChange={(e) => (setScript(e.target.value), setError(null))} placeholder="Escreva como você fala, com ponto no fim de cada frase." />
            </label>
          </section>

          {phrases.length ? (
            <section aria-labelledby="frases">
              <h2 id="frases">O que aparece em cada frase</h2>
              <ol className={s.phrases}>
                {phrases.map((text, i) => (
                  <li key={`${i}-${text}`}>
                    <p>{text}</p>
                    <select aria-label={`Animação da frase ${i + 1}`} value={cards[text] ?? suggestCard(text, i)} onChange={(e) => setCards({ ...cards, [text]: e.target.value as Card })}>
                      {CARDS.map((c) => (
                        <option key={c} value={c}>
                          {CARD_NAMES[c]}
                        </option>
                      ))}
                    </select>
                    <input aria-label={`Gesto na frase ${i + 1}`} placeholder="Gesto (opcional)" maxLength={200} value={motions[text] ?? ''} onChange={(e) => setMotions({ ...motions, [text]: e.target.value })} />
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>

        <aside className={s.side} aria-labelledby="custo">
          <h2 id="custo">Custo para gerar</h2>
          <p className={s.total}>{cost ? usd(cost.total) : '—'}</p>
          <p className="hint">{cost ? `Estimativa para cerca de ${Math.ceil(cost.seconds)} s: voz ${usd(cost.voice)}, vídeo ${usd(cost.video)}.` : 'Escreva o roteiro para ver a estimativa.'}</p>
          <label className="field">
            <span className="field-name">Qualidade do vídeo</span>
            <select value={engine} onChange={(e) => setEngine(e.target.value as Engine)}>
              {Object.entries(ENGINES).map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-name">Voz</span>
            <select value={voiceModel} onChange={(e) => setVoiceModel(e.target.value as VoiceModel)}>
              {Object.entries(VOICE_MODELS).map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-name">Teto deste vídeo, em dólares</span>
            <input type="number" min={0} max={100} step={0.5} value={budget} onChange={(e) => setBudget(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} />
          </label>
          {over ? <p className="hint warn">A estimativa passa do teto. O ensaio funciona, mas a geração fica bloqueada.</p> : null}
          <button className="primary" onClick={rehearse} disabled={busy}>
            {busy ? 'Montando…' : 'Montar ensaio grátis'}
          </button>
          {error ? <p className="job-error" role="alert">{error}</p> : null}
          <p className="hint">O ensaio abre no editor com as animações e a legenda. Você só paga depois, se aprovar o valor lá.</p>
        </aside>
      </main>
    </div>
  );
};
