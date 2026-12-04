import {createComponentImplementation} from '@a2ui/react';
import {EmptyState} from '@chakra-ui/react';
import {toText, useA2uiTheme} from '@jwcarman/a2ui-chakra';
import type {IconComponent} from '@jwcarman/a2ui-chakra';
import {EmptyStateApi} from './catalog/apis';

/** Nothing to show, and why. The icon is one of the provider's icon set; an unknown name shows its fallback icon. */
export const ChakraEmptyState = createComponentImplementation(EmptyStateApi, ({props}) => {
  const icons = useA2uiTheme().icons;
  const name = props.icon as unknown;
  let Glyph: IconComponent | undefined;
  if (typeof name === 'string' && name) {
    Glyph = Object.hasOwn(icons, name) ? ((icons as Partial<Record<string, IconComponent>>)[name] ?? icons.fallback) : icons.fallback;
  }
  const body = props.text ? toText(props.text) : undefined;
  return (
    <EmptyState.Root>
      <EmptyState.Content>
        {Glyph ? (
          <EmptyState.Indicator>
            <Glyph aria-hidden />
          </EmptyState.Indicator>
        ) : null}
        <EmptyState.Title>{toText(props.title)}</EmptyState.Title>
        {body ? <EmptyState.Description>{body}</EmptyState.Description> : null}
      </EmptyState.Content>
    </EmptyState.Root>
  );
});
