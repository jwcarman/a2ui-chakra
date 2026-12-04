import {createComponentImplementation} from '@a2ui/react';
import {Blockquote} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {BlockquoteApi} from './catalog/apis';

/** Someone else's words, with an optional attribution. */
export const ChakraBlockquote = createComponentImplementation(BlockquoteApi, ({props}) => {
  const cite = props.cite ? toText(props.cite) : undefined;
  return (
    <Blockquote.Root>
      <Blockquote.Content>{toText(props.text)}</Blockquote.Content>
      {cite ? <Blockquote.Caption>{cite}</Blockquote.Caption> : null}
    </Blockquote.Root>
  );
});
