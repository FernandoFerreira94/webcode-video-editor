import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { enter, exit } from '../core/motion';
import { useTokens, type BaseMotionProps } from '../core/style-context';

export const notificationSchema = z.object({
  app: z.string().default('Mensagem'),
  title: z.string(),
  message: z.string().default(''),
  icon: z.string().default('💬').describe('Emoji do aplicativo'),
  time: z.string().default('agora'),
  y: z.number().default(0.08),
});

/** Notificação de celular que desce do topo: aplicativo, título e mensagem. */
export const Notification: React.FC<z.infer<typeof notificationSchema> & BaseMotionProps> = ({ app = 'Mensagem', title, message = '', icon = '💬', time = 'agora', y = 0.08, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTokens();
  const p = enter(frame, fps, 0, 'bouncy') - exit(frame, durationInFrames, 8);
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: '6%',
          right: '6%',
          top: `${y * 100}%`,
          transform: `translateY(${(1 - p) * -420}px)`,
          display: 'flex',
          gap: 26,
          alignItems: 'center',
          padding: '28px 32px',
          borderRadius: 44,
          // Cartão claro fixo: imita a notificação do sistema, não a identidade do vídeo.
          background: 'rgba(245,245,247,0.94)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
          fontFamily: t.fonts.body,
          color: '#111',
        }}
      >
        <div style={{ width: 110, height: 110, borderRadius: 28, background: t.colors.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 68, flexShrink: 0 }}>
          {icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 30, fontWeight: 600, color: '#6b6b70', textTransform: 'uppercase', letterSpacing: 1 }}>
            <span>{app}</span>
            <span style={{ textTransform: 'none' }}>{time}</span>
          </div>
          <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1.15 }}>{title}</div>
          {message ? <div style={{ fontSize: 38, fontWeight: 500, lineHeight: 1.2, color: '#333' }}>{message}</div> : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};
