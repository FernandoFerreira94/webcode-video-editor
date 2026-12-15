import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const chatBubblesSchema = z.object({
  messages: z
    .array(z.object({ text: z.string(), me: z.boolean().default(false).describe('true = mensagem enviada (direita)') }))
    .min(1)
    .max(5),
  stagger: z.number().default(0.7).describe('Segundos entre mensagens'),
  y: z.number().default(0.2),
});

/** Conversa de aplicativo: as mensagens pipocam uma a uma, com "digitando..." antes de cada resposta. */
export const ChatBubbles: React.FC<z.infer<typeof chatBubblesSchema> & BaseMotionProps> = ({ messages, stagger = 0.7, y = 0.2, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const typingFrames = 0.45 * fps;
  return (
    <AbsoluteFill style={{ opacity: 1 - exit(frame, durationInFrames, 8) }}>
      <div style={{ position: 'absolute', left: '7%', right: '7%', top: `${y * 100}%`, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {messages.map((m, i) => {
          const at = i * stagger * fps;
          const typing = !m.me && i > 0 && frame >= at - typingFrames && frame < at;
          if (frame < at && !typing) return null;
          const p = enter(frame, fps, typing ? at - typingFrames : at, 'bouncy');
          return (
            <div
              key={i}
              style={{
                alignSelf: m.me ? 'flex-end' : 'flex-start',
                maxWidth: '82%',
                padding: '24px 34px',
                borderRadius: 44,
                [m.me ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 10,
                background: m.me ? t.colors.primary : '#F1F1F4',
                color: m.me ? t.colors.text : '#111',
                fontFamily: t.fonts.body,
                fontWeight: 600,
                fontSize: 46,
                lineHeight: 1.2,
                transform: `scale(${typing ? Math.min(1, p) : p})`,
                transformOrigin: m.me ? '100% 100%' : '0 100%',
                boxShadow: '0 10px 26px rgba(0,0,0,0.35)',
              }}
            >
              {typing ? (
                <span style={{ display: 'flex', gap: 12, padding: '14px 4px' }}>
                  {[0, 1, 2].map((d) => (
                    <span key={d} style={{ width: 20, height: 20, borderRadius: '50%', background: '#8a8a92', transform: `translateY(${Math.sin(frame / 2.5 - d) * 7}px)` }} />
                  ))}
                </span>
              ) : (
                m.text
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
