import React, { createContext, useContext } from 'react';
import { resolveTokens, type StyleTokens } from './tokens';

const StyleContext = createContext<StyleTokens>(resolveTokens());

export const StyleProvider: React.FC<{ tokens: StyleTokens; children: React.ReactNode }> = ({
  tokens,
  children,
}) => <StyleContext.Provider value={tokens}>{children}</StyleContext.Provider>;

export const useTokens = () => useContext(StyleContext);

/** Props que todo componente da biblioteca recebe do renderizador. */
export type BaseMotionProps = {
  /** Duração do elemento em quadros (vem do start/end do overlay). */
  durationInFrames: number;
};
