import {createComponentImplementation} from '@a2ui/react';
import {Avatar} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {AvatarApi} from './catalog/apis';
import {sizeFor} from './shared';

/** A person or organisation: the image when there is one, otherwise their initials. */
export const ChakraAvatar = createComponentImplementation(AvatarApi, ({props}) => {
  const name = toText(props.name);
  const src = typeof props.src === 'string' && props.src !== '' ? props.src : undefined;
  return (
    <Avatar.Root size={sizeFor(props.size)} alignSelf="flex-start">
      <Avatar.Fallback name={name} />
      {src ? <Avatar.Image src={src} alt={name} /> : null}
    </Avatar.Root>
  );
});
