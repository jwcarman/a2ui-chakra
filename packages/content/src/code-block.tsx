import {useEffect, useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Box, Button, Flex, Text} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {CodeBlockApi} from './catalog/apis';

type Props = Readonly<{code: string}>;

/** How long the button says "Copied" before it offers to copy again. */
const COPIED_MS = 2000;

/**
 * Copies the code with the browser clipboard when it exists; with none (or a refusal) the button just does nothing.
 * After a copy it says "Copied" (its accessible name too) for two seconds, or until the code changes.
 */
function CopyButton({code}: Props) {
  // The code that was copied: the button says "Copied" only while it still shows that code.
  const [copiedCode, setCopiedCode] = useState<string | undefined>(undefined);
  const copied = copiedCode === code;
  useEffect(() => {
    if (copiedCode === undefined) return undefined;
    const timer = setTimeout(() => setCopiedCode(undefined), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copiedCode]);
  const copy = () => {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (!clipboard) return;
    clipboard.writeText(code).then(
      () => setCopiedCode(code),
      () => setCopiedCode(undefined),
    );
  };
  return (
    <Button size="2xs" variant="ghost" onClick={copy} aria-label={copied ? 'Copied' : 'Copy code'}>
      {copied ? 'Copied' : 'Copy'}
    </Button>
  );
}

/** Preformatted code in a scrollable monospace block, with a title, a language label and a copy button. */
export const ChakraCodeBlock = createComponentImplementation(CodeBlockApi, ({props}) => {
  const code = toText(props.code);
  const title = props.title ? toText(props.title) : undefined;
  const language = props.language ? toText(props.language) : undefined;
  return (
    <Box borderWidth="1px" rounded="md" bg="bg.muted" overflow="hidden">
      <Flex align="center" justify="space-between" gap="2" px="3" py="1" borderBottomWidth="1px">
        <Flex gap="2" align="baseline" minW="0">
          {title ? (
            <Text textStyle="sm" fontWeight="medium" truncate>
              {title}
            </Text>
          ) : null}
          {language ? (
            <Text textStyle="xs" color="fg.muted">
              {language}
            </Text>
          ) : null}
        </Flex>
        <CopyButton code={code} />
      </Flex>
      <Box as="pre" m="0" p="3" overflowX="auto" fontFamily="mono" textStyle="sm" tabIndex={0}>
        <code>{code}</code>
      </Box>
    </Box>
  );
});
