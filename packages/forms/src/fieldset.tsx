import {Fragment, type ReactNode} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Fieldset, Stack} from '@chakra-ui/react';
import {FieldsetApi} from './catalog/apis';
import {optionalText} from './shared';

// A child reference is an id, or {id, basePath} for the items of a templated list (the core's `many` pattern).
type Kid = string | {id: string; basePath?: string};
type Build = (id: string, basePath?: string) => ReactNode;

const kidsOf = (list: unknown): Kid[] => (Array.isArray(list) ? (list as Kid[]) : []);
const keyOf = (c: Kid): string => (typeof c === 'string' ? c : `${c.basePath ?? ''}/${c.id}`);
const build = (c: Kid, buildChild: Build): ReactNode => (typeof c === 'string' ? buildChild(c) : buildChild(c.id, c.basePath));

/** Related inputs under a heading. `disabled` makes every input in it read-only. */
export const ChakraFieldset = createComponentImplementation(FieldsetApi, ({props, buildChild}) => {
  const helper = optionalText(props.helperText);
  return (
    <Fieldset.Root disabled={props.disabled === true}>
      <Stack gap="1">
        <Fieldset.Legend>{props.legend}</Fieldset.Legend>
        {helper === undefined ? null : <Fieldset.HelperText>{helper}</Fieldset.HelperText>}
      </Stack>
      <Fieldset.Content>
        {kidsOf(props.children).map(c => (
          <Fragment key={keyOf(c)}>{build(c, buildChild)}</Fragment>
        ))}
      </Fieldset.Content>
    </Fieldset.Root>
  );
});
