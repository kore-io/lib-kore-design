import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { EllipsisVertical } from 'lucide-react';
import { Fragment, useId, useRef, type ReactElement, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { joinClassNames } from '../../../lib/class-names';
import { useMediaQuery } from '../../../lib/use-media-query';
import { useSheetSwap } from '../../../lib/use-sheet-swap';

export interface ActionMenuItem {
  id: string;
  /** O texto do item; também é o que a busca por letra do teclado usa. */
  label: string;
  /**
   * Conteúdo no lugar do texto (ex.: a Tag com a cor, no Adicionar tag). O `label`
   * continua sendo o nome do item para o teclado.
   */
  content?: ReactNode;
  /** Ação destrutiva (ex.: Mover para a lixeira): texto em destructive. */
  destructive?: boolean;
  /**
   * Item desabilitado: continua focável no teclado, com `aria-disabled`, e selecionar não
   * faz nada (o menu fica aberto). Use com o `disabledReason`.
   */
  disabled?: boolean;
  /**
   * O motivo do desabilitado, vindo do app (ex.: "Só o casal pode alterar respostas depois
   * do prazo."): texto de apoio abaixo do rótulo, lido como a descrição do item.
   */
  disabledReason?: string;
  onSelect: () => void;
}

interface ActionMenuBaseProps {
  /** Grupos de itens, separados por linhas. */
  groups: ActionMenuItem[][];
  /**
   * O título da folha inferior, no celular (ex.: o nome do casal). Sem ele, o `label`; sem os
   * dois (gatilho próprio sem nome), o menu segue como popover.
   */
  sheetTitle?: string;
  className?: string;
}

interface ActionMenuDotsProps extends ActionMenuBaseProps {
  /** Nome acessível do botão ⋮, vindo do app (ex.: "Ações de Família Moreira"). */
  label: string;
  trigger?: undefined;
}

interface ActionMenuTriggerProps extends ActionMenuBaseProps {
  /**
   * Gatilho próprio no lugar do ⋮ (ex.: o Button "Adicionar tag" da barra de seleção);
   * recebe as props do menu (asChild). Desabilitado, o menu não abre.
   */
  trigger: ReactElement<{ disabled?: boolean }>;
  /** Não é usado: o gatilho tem o seu nome. */
  label?: string;
}

/** O `label` é obrigatório no ⋮ e opcional com `trigger`. */
export type ActionMenuProps = ActionMenuDotsProps | ActionMenuTriggerProps;

/** A partir do tablet os itens abrem num popover; no celular, numa folha inferior (391). */
const POPOVER_QUERY = '(min-width: 48rem)';

function itemClassName(item: ActionMenuItem) {
  return joinClassNames({
    names: [
      'kore-action-menu__item',
      item.destructive && 'kore-action-menu__item--destructive',
      item.disabled && 'kore-action-menu__item--disabled',
    ],
  });
}

/** O nome, a descrição e o conteúdo do item, iguais no popover e na folha. */
function useItemParts(item: ActionMenuItem) {
  const reasonId = useId();
  const reason = item.disabled === true ? item.disabledReason : undefined;
  return {
    props: {
      className: itemClassName(item),
      // Com conteúdo próprio ou com o motivo, o nome do item é o label; o motivo é a descrição.
      'aria-label': item.content === undefined && !reason ? undefined : item.label,
      // Desabilitado sem o `disabled`, que tiraria o item do teclado e o motivo do leitor de
      // tela: aria-disabled e a seleção que não faz nada (o menu fica aberto).
      ...(item.disabled && { 'aria-disabled': true }),
      ...(reason && { 'aria-describedby': reasonId }),
    },
    children: (
      <>
        <span className="kore-action-menu__label">{item.content ?? item.label}</span>
        {reason && (
          <span id={reasonId} className="kore-action-menu__reason">
            {reason}
          </span>
        )}
      </>
    ),
  };
}

function Item({ item }: { item: ActionMenuItem }) {
  const { props, children } = useItemParts(item);
  return (
    <DropdownMenu.Item
      {...props}
      textValue={item.label}
      onSelect={(event) => {
        if (item.disabled) {
          event.preventDefault();
          return;
        }
        item.onSelect();
      }}
    >
      {children}
    </DropdownMenu.Item>
  );
}

function SheetItem({
  item,
  onChoose,
}: {
  item: ActionMenuItem;
  onChoose: (item: ActionMenuItem) => void;
}) {
  const { props, children } = useItemParts(item);
  return (
    <button type="button" {...props} onClick={() => !item.disabled && onChoose(item)}>
      {children}
    </button>
  );
}

/**
 * Menu de ações do DS: o botão ⋮ (32 px, área de toque de 44 px), ou um gatilho do app, abre os
 * itens: a partir do tablet, o popover com o teclado de menu do DropdownMenu do Radix; no
 * celular, a folha inferior modal com o título (decisão 391).
 */
export function ActionMenu({ label, trigger, groups, sheetTitle, className }: ActionMenuProps) {
  const wide = useMediaQuery({ query: POPOVER_QUERY, fallback: true });
  const { open, setOpen, trigger: opener } = useSheetSwap({ wide });
  // Fechada por uma escolha, a folha não mexe no foco depois da ação.
  const chosen = useRef(false);
  const title = sheetTitle ?? label;
  const disabled = trigger?.props.disabled === true;
  const button = trigger ?? (
    <button
      type="button"
      aria-label={label}
      className={joinClassNames({ names: ['kore-action-menu__trigger', className] })}
    >
      <EllipsisVertical size={20} strokeWidth={2} aria-hidden="true" />
    </button>
  );

  if (wide || title === undefined) {
    return (
      <DropdownMenu.Root>
        {/* O Radix decide se abre pelo disabled dele, não pelo do filho. */}
        <DropdownMenu.Trigger asChild ref={opener} disabled={disabled}>
          {button}
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            className="kore-action-menu__popover"
            align="end"
            sideOffset={4 /* space.1, escolha do código */}
          >
            {groups.map((group, index) => (
              <Fragment key={group.map((item) => item.id).join()}>
                {index > 0 && <DropdownMenu.Separator className="kore-action-menu__separator" />}
                {group.map((item) => (
                  <Item key={item.id} item={item} />
                ))}
              </Fragment>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  }

  /**
   * A folha fecha e o foco volta ao gatilho antes da ação, ainda dentro do toque: o que ela
   * abre (um Dialog) devolve o foco a ele, e copiar ou abrir outra aba continuam permitidos.
   */
  function choose(item: ActionMenuItem) {
    chosen.current = true;
    flushSync(() => setOpen(false));
    opener.current?.focus();
    item.onSelect();
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        chosen.current = false;
        setOpen(next);
      }}
    >
      <Dialog.Trigger asChild ref={opener} disabled={disabled}>
        {button}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="kore-action-menu__overlay" />
        <Dialog.Content
          className="kore-action-menu__sheet"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (chosen.current) event.preventDefault();
          }}
        >
          <div className="kore-action-menu__handle" aria-hidden="true" />
          <Dialog.Title className="kore-action-menu__title">{title}</Dialog.Title>
          {groups.map((group, index) => (
            <Fragment key={group.map((item) => item.id).join()}>
              {index > 0 && <hr className="kore-action-menu__separator" />}
              {group.map((item) => (
                <SheetItem key={item.id} item={item} onChoose={choose} />
              ))}
            </Fragment>
          ))}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
