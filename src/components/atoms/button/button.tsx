import { Slot, Slottable } from '@radix-ui/react-slot';
import type { ComponentPropsWithRef } from 'react';
import { joinClassNames } from '../../../lib/class-names';

/** Tipos do DS: Primário, Secundário, Fantasma e Destrutivo. */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

/** Tamanhos do DS: P (32 px, só computador), M (40 px) e G (48 px). */
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * Usa o filho no lugar do `<button>`, com as classes do DS (o botão-link: o `<Link>` do
   * roteador do app). Num link não valem `type` nem `disabled`.
   */
  asChild?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  asChild = false,
  className,
  children,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      {...(!asChild && { type })}
      className={joinClassNames({
        names: ['kore-button', `kore-button--${variant}`, `kore-button--${size}`, className],
      })}
      {...props}
    >
      <Slottable>{children}</Slottable>
    </Component>
  );
}
