import {createComponentImplementation} from '@a2ui/react';
import {Button, Menu, Portal} from '@chakra-ui/react';
import {keyed, toText} from '@jwcarman/a2ui-chakra';
import {LuChevronDown} from 'react-icons/lu';
import {MenuApi} from './catalog/apis';
import {actionOf, objects, textOf} from './shared';

type Entry = {label: string; action?: () => void; danger: boolean};

/** Danger items use the red palette; the rest inherit the accent. */
const dangerStyle = {colorPalette: 'red', color: 'colorPalette.fg', _highlighted: {bg: 'colorPalette.subtle'}} as const;

/** Several actions behind one button. Choosing an item sends its action. Items without a label are skipped. */
export const ChakraMenu = createComponentImplementation(MenuApi, ({props}) => {
  const entries = keyed(
    objects(props.items).flatMap((i): Entry[] => {
      const label = textOf(i.label);
      return label ? [{label, action: actionOf(i.action), danger: i.tone === 'danger'}] : [];
    }),
  );
  const byValue = new Map(entries.map(({key, item}) => [key, item]));
  return (
    <Menu.Root onSelect={d => byValue.get(d.value)?.action?.()}>
      <Menu.Trigger asChild>
        <Button variant="outline" size="sm" alignSelf="flex-start">
          {toText(props.label)}
          <LuChevronDown />
        </Button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content>
            {entries.map(({key, item}) => (
              <Menu.Item key={key} value={key} data-tone={item.danger ? 'danger' : undefined} {...(item.danger ? dangerStyle : {})}>
                {item.label}
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
});
