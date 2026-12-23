import React from 'react';
import { AbsoluteFill } from 'remotion';
import { StyleProvider } from '../library/core/style-context';
import { resolveTokens } from '../library/core/tokens';
import { fonts } from '../library/type/fonts';
import { parseRich } from '../library/type/rich';
import { fitSize, StyledText } from '../library/type/StyledText';
import { textStyles, type TextStyle, type TextStyleId } from '../library/type/styles';

/** Frase de amostra de cada estilo: curta e com um destaque, para mostrar o que o estilo faz de melhor. */
const SAMPLE: Record<TextStyleId, string> = {
  limpo: 'Texto *limpo*',
  puro: 'Letra *pura.*',
  contorno: 'Estilo *Reels*',
  impacto: '*Impacto*',
  caixa: 'Etiqueta|da *marca*',
  marcador: 'Marca *texto*',
  editorial: 'A ideia|*central.*',
  elegante: 'Frase de *efeito*',
  cartaz: '*50%* off',
  degrade: 'Abertura',
  neon: 'Letreiro *neon*',
  manuscrito: 'Feito *à mão*',
  codigo: 'npm run *render*',
  manchete: 'Saiu a *manchete*',
  pesado: 'Sem *desculpa*',
  urgente: 'Última *hora*',
  quadrinhos: '*Pow!* Bum!',
  retro: 'Bom *verão*',
  letreiro: 'Hoje tem *oferta*',
  tech: 'Feito com *IA*',
  classico: 'Era uma *vez*',
  anos70: 'Boa *noite*',
  pixel: 'Game *over*',
  adesivo: 'Cola *aqui*',
  revista: 'Nova *edição*',
  largo: 'Lança *hoje*',
  caligrafia: 'Com *carinho*',
  futurista: 'Ano 3000',
  placar: '3 x *1*',
  tarja: 'Crédito: *Web Code*',
  etiqueta: 'Arraste|para *cima*',
  glitch: 'Erro *404*',
  sombraLonga: 'Pôster',
  ouro: 'Campeão',
  fogo: 'Em alta',
  duplo: 'Duas *bordas*',
  discreto: 'Fonte: pesquisa *2026*',
};

const COLS = 3;
const ROWS = 6;
const HEADER = 170;
export const TYPE_SHEET_PAGE = COLS * ROWS;
export const typeSheetPages = Math.ceil(Object.keys(textStyles).length / TYPE_SHEET_PAGE);
/** Os estilos são desenhados para a tela inteira; na prancha cada um ocupa um terço da largura. */
const SCALE = 0.31;

const Cell: React.FC<{ id: TextStyleId; width: number; height: number }> = ({ id, width, height }) => {
  const t = resolveTokens();
  const look: TextStyle = textStyles[id];
  const lines = parseRich(SAMPLE[id]);
  const size = fitSize(lines, look, look.size * SCALE, width * 0.84);
  return (
    <div
      style={{
        width,
        height,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        // Fundo com luz e sombra, como um rosto filmado: mostra se o estilo lê bem sobre imagem.
        background: 'radial-gradient(circle at 50% 30%, #4a4350 0%, #1a1a22 70%)',
        boxShadow: `inset 0 0 0 1px ${t.colors.bg}`,
      }}
    >
      <div style={{ marginBottom: 56, width: '86%' }}>
        <StyledText lines={lines.map((words) => ({ words }))} look={look} size={size} />
      </div>
      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 12, fontFamily: t.fonts.body, lineHeight: 1.25 }}>
        <div style={{ color: t.colors.text, fontWeight: 700, fontSize: 22 }}>{look.label}</div>
        <div style={{ color: t.colors.muted, fontWeight: 500, fontSize: 18 }}>{fonts[look.font].label}</div>
      </div>
    </div>
  );
};

/** Prancha de tipografia: os estilos de texto lado a lado, parados, para escolher e revisar. Uma página a cada 18. */
export const TypeSheet: React.FC<{ page?: number }> = ({ page = 0 }) => {
  const t = resolveTokens();
  const all = Object.keys(textStyles) as TextStyleId[];
  const ids = all.slice(page * TYPE_SHEET_PAGE, (page + 1) * TYPE_SHEET_PAGE);
  return (
    <StyleProvider tokens={t}>
      <AbsoluteFill style={{ background: t.colors.bg }}>
        <div style={{ height: HEADER, padding: '48px 44px 0', fontFamily: t.fonts.body }}>
          <div style={{ color: t.colors.primary, fontWeight: 700, fontSize: 26, letterSpacing: 4, textTransform: 'uppercase' }}>
            Tipografia · {page + 1} de {typeSheetPages}
          </div>
          <div style={{ color: t.colors.text, fontWeight: 900, fontSize: 54, letterSpacing: '-0.03em' }}>
            {all.length} estilos, {Object.keys(fonts).length} fontes
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap' }}>
          {ids.map((id) => (
            <Cell key={id} id={id} width={1080 / COLS} height={(1920 - HEADER) / ROWS} />
          ))}
        </div>
      </AbsoluteFill>
    </StyleProvider>
  );
};
