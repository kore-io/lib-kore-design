import { useEffect, useRef, useState } from 'react';

/**
 * A folha inferior aberta quando a tela passa a ser larga (girar o aparelho): ela some, com o
 * menu fechado, e o foco volta ao gatilho, que é outro botão no popover (decisão 439(3)).
 */
export function useSheetSwap({ wide }: { wide: boolean }) {
  const [open, setOpen] = useState(false);
  const [lost, setLost] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const [wasWide, setWasWide] = useState(wide);
  // Ajuste de estado no desenho, como o React recomenda para o que muda com uma prop.
  if (wide !== wasWide) {
    setWasWide(wide);
    if (open) {
      setOpen(false);
      setLost(wide);
    }
  }
  useEffect(() => {
    if (!lost) return;
    // Depois do foco que a folha desmontada ainda tenta repor.
    const timer = setTimeout(() => {
      setLost(false);
      trigger.current?.focus();
    });
    return () => clearTimeout(timer);
  }, [lost]);
  return { open, setOpen, trigger };
}
