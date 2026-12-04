import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../../../tests/a11y';
import { Button } from '../../atoms/button/button';
import { Tag } from '../../atoms/tag/tag';
import { Dialog } from '../dialog/dialog';
import { ActionMenu } from './action-menu';

function renderMenu({ onOpen = vi.fn(), onTrash = vi.fn() } = {}) {
  render(
    <ActionMenu
      label="Ações de Família Moreira"
      groups={[
        [{ id: 'open', label: 'Abrir', onSelect: onOpen }],
        [{ id: 'trash', label: 'Mover para a lixeira', destructive: true, onSelect: onTrash }],
      ]}
    />,
  );
  return { onOpen, onTrash };
}

describe('ActionMenu', () => {
  it('o botão ⋮ tem o nome do app e abre os itens, com a linha entre os grupos', async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Ações de Família Moreira' }));
    const items = screen.getAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual(['Abrir', 'Mover para a lixeira']);
    expect(items[1]).toHaveClass('kore-action-menu__item--destructive');
    expect(items[0]).not.toHaveClass('kore-action-menu__item--destructive');
    expect(screen.getByRole('separator')).toBeInTheDocument();
  });

  it('escolher um item chama a ação e fecha o menu', async () => {
    const user = userEvent.setup();
    const { onTrash, onOpen } = renderMenu();
    await user.click(screen.getByRole('button', { name: 'Ações de Família Moreira' }));
    await user.click(screen.getByRole('menuitem', { name: 'Mover para a lixeira' }));
    expect(onTrash).toHaveBeenCalledOnce();
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('abre pelo teclado e navega pelas setas', async () => {
    const user = userEvent.setup();
    const { onOpen } = renderMenu();
    screen.getByRole('button', { name: 'Ações de Família Moreira' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('menuitem', { name: 'Abrir' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('com gatilho próprio, o botão do app abre os itens com conteúdo (ex.: a Tag)', async () => {
    const user = userEvent.setup();
    const onPadrinhos = vi.fn();
    render(
      <ActionMenu
        trigger={<Button variant="secondary">Adicionar tag</Button>}
        groups={[
          [
            {
              id: 't1',
              label: 'Família da Ana',
              content: <Tag color="wine">Família da Ana</Tag>,
              onSelect: vi.fn(),
            },
            {
              id: 't2',
              label: 'Padrinhos',
              content: <Tag color="champagne">Padrinhos</Tag>,
              onSelect: onPadrinhos,
            },
          ],
        ]}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Adicionar tag' }));
    const item = screen.getByRole('menuitem', { name: 'Padrinhos' });
    expect(item.querySelector('.kore-tag--champagne')).not.toBeNull();
    // O nome do item é o label, não o texto que o conteúdo traz.
    expect(item).toHaveAttribute('aria-label', 'Padrinhos');
    await user.click(item);
    expect(onPadrinhos).toHaveBeenCalledOnce();
  });

  it('item só com texto não ganha aria-label (o texto já é o nome)', async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Ações de Família Moreira' }));
    expect(screen.getByRole('menuitem', { name: 'Abrir' })).not.toHaveAttribute('aria-label');
  });

  it('a busca por letra usa o label, mesmo com conteúdo', async () => {
    const user = userEvent.setup();
    render(
      <ActionMenu
        label="Tags"
        groups={[
          [
            { id: 'a', label: 'Amigos', content: <Tag>Amigos</Tag>, onSelect: vi.fn() },
            { id: 'p', label: 'Padrinhos', content: <Tag>Padrinhos</Tag>, onSelect: vi.fn() },
          ],
        ]}
      />,
    );
    screen.getByRole('button', { name: 'Tags' }).focus();
    await user.keyboard('{Enter}');
    await user.keyboard('p');
    expect(screen.getByRole('menuitem', { name: 'Padrinhos' })).toHaveFocus();
  });

  it('gatilho desabilitado não abre o menu', async () => {
    const user = userEvent.setup();
    render(
      <ActionMenu
        label="Tags"
        trigger={<Button disabled>Adicionar tag</Button>}
        groups={[[{ id: 'a', label: 'Amigos', onSelect: vi.fn() }]]}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Adicionar tag' }));
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('é acessível, fechado e aberto', async () => {
    const user = userEvent.setup();
    renderMenu();
    await expectNoA11yViolations({ container: document.body });
    await user.click(screen.getByRole('button', { name: 'Ações de Família Moreira' }));
    // O Radix põe o menu num portal no body, fora dos landmarks (como no Menu do usuário);
    // no app, a regra `region` vale para a página.
    await expectNoA11yViolations({ container: document.body, disabledRules: ['region'] });
  });

  it('o item desabilitado: focável, com aria-disabled e o motivo como descrição; selecionar não faz nada', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ActionMenu
        label="Ações de Pedro Moreira"
        groups={[
          [
            {
              id: 'change',
              label: 'Alterar resposta',
              disabled: true,
              disabledReason: 'Só o casal pode alterar respostas depois do prazo.',
              onSelect: onChange,
            },
          ],
        ]}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Ações de Pedro Moreira' }));
    const item = screen.getByRole('menuitem', { name: 'Alterar resposta' });
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item).toHaveAccessibleDescription('Só o casal pode alterar respostas depois do prazo.');
    expect(item).toHaveClass('kore-action-menu__item--disabled');
    // O teclado chega ao item, e o Enter não chama a ação nem fecha o menu.
    await user.keyboard('{ArrowDown}');
    expect(item).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.click(item);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await expectNoA11yViolations({ container: document.body, disabledRules: ['region'] });
  });

  it('sem disabled, o motivo não aparece', async () => {
    const user = userEvent.setup();
    render(
      <ActionMenu
        label="Ações"
        groups={[[{ id: 'a', label: 'Abrir', disabledReason: 'Não aparece.', onSelect: vi.fn() }]]}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Ações' }));
    expect(screen.queryByText('Não aparece.')).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Abrir' })).not.toHaveAttribute('aria-disabled');
  });
});

describe('ActionMenu no celular: a folha inferior (391)', () => {
  afterEach(() => vi.unstubAllGlobals());

  function phone() {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
    // O jsdom não tem matchMedia no window sem o stub.
    window.matchMedia = globalThis.matchMedia;
  }

  it('abre um diálogo com o título do app; escolher fecha e chama a ação', async () => {
    phone();
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <ActionMenu
        label="Ações de Ana e Marcos"
        sheetTitle="Ana e Marcos"
        groups={[
          [{ id: 'open', label: 'Ver detalhes', onSelect }],
          [{ id: 'block', label: 'Bloquear', destructive: true, onSelect: vi.fn() }],
        ]}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Ações de Ana e Marcos' }));
    const sheet = screen.getByRole('dialog', { name: 'Ana e Marcos' });
    expect(sheet).toHaveClass('kore-action-menu__sheet');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole('separator')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver detalhes' })).toHaveFocus();
    await expectNoA11yViolations({ container: document.body, disabledRules: ['region'] });
    await user.click(screen.getByRole('button', { name: 'Ver detalhes' }));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Ações de Ana e Marcos' })).toHaveFocus();
  });

  it('sem sheetTitle, o título é o label; Esc fecha e o foco volta ao ⋮', async () => {
    phone();
    const user = userEvent.setup();
    renderMenu();
    const dots = screen.getByRole('button', { name: 'Ações de Família Moreira' });
    await user.click(dots);
    expect(screen.getByRole('dialog', { name: 'Ações de Família Moreira' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(dots).toHaveFocus();
  });

  it('o Dialog que a ação abre recebe o foco e o devolve ao ⋮ ao fechar', async () => {
    phone();
    const user = userEvent.setup();
    function Screen() {
      const [asking, setAsking] = useState(false);
      return (
        <>
          <ActionMenu
            label="Ações"
            groups={[[{ id: 'trash', label: 'Mover', onSelect: () => setAsking(true) }]]}
          />
          <Dialog
            open={asking}
            onOpenChange={setAsking}
            title="Mover para a lixeira?"
            actions={<Button onClick={() => setAsking(false)}>Cancelar</Button>}
          />
        </>
      );
    }
    render(<Screen />);
    await user.click(screen.getByRole('button', { name: 'Ações' }));
    await user.click(screen.getByRole('button', { name: 'Mover' }));
    const cancel = screen.getByRole('button', { name: 'Cancelar' });
    await vi.waitFor(() => expect(cancel).toHaveFocus());
    await user.click(cancel);
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Ações' })).toHaveFocus());
  });

  it('girar o aparelho com a folha aberta: ela some e o foco volta ao ⋮ (439(3))', async () => {
    const listeners = new Set<() => void>();
    let matches = false;
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches,
        addEventListener: (_: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
      })),
    );
    window.matchMedia = globalThis.matchMedia;
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Ações de Família Moreira' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    act(() => {
      matches = true;
      listeners.forEach((listener) => listener());
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('menu')).toBeNull();
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'Ações de Família Moreira' })).toHaveFocus(),
    );
  });

  it('o item desabilitado não faz nada e a folha fica aberta; gatilho desabilitado não abre', async () => {
    phone();
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const { rerender } = render(
      <ActionMenu
        label="Ações"
        groups={[
          [{ id: 'a', label: 'Alterar', disabled: true, disabledReason: 'Só o casal.', onSelect }],
        ]}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Ações' }));
    const item = screen.getByRole('button', { name: 'Alterar' });
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item).toHaveAccessibleDescription('Só o casal.');
    await user.click(item);
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    rerender(
      <ActionMenu label="Tags" trigger={<Button disabled>Adicionar tag</Button>} groups={[]} />,
    );
    await user.click(screen.getByRole('button', { name: 'Adicionar tag' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
