import {createComponentImplementation} from '@a2ui/react';
import {Link, Text} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {LinkApi} from './catalog/apis';
import {isWeb, safeUrl} from './shared';

/** An external link. Only http, https and mailto addresses become links; anything else is shown as plain text. */
export const ChakraLink = createComponentImplementation(LinkApi, ({props}) => {
  const label = toText(props.text);
  const href = safeUrl(props.url);
  if (!href) return <Text>{label}</Text>;
  const web = isWeb(href);
  return (
    <Link href={href} target={web ? '_blank' : undefined} rel={web ? 'noopener noreferrer' : undefined} alignSelf="flex-start">
      {label}
    </Link>
  );
});
