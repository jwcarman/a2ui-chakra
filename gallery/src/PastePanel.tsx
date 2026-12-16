import {useState} from 'react';
import {Button, Field, HStack, Stack, Text, Textarea} from '@chakra-ui/react';
import {ErrorNotice, Rendered} from './Rendered';
import {GALLERY_CATALOG_ID, type ActionListener} from './catalog';

/** Parses pasted text into an array of A2UI messages, or says what is wrong with it. */
export function parseMessages(text: string): {messages: unknown[]} | {error: string} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return {error: `Not valid JSON: ${e instanceof Error ? e.message : String(e)}`};
  }
  if (!Array.isArray(parsed)) return {error: 'Expected a JSON array of A2UI messages'};
  return {messages: parsed};
}

type Result = {messages: unknown[]} | {error: string} | undefined;

/** A textarea for A2UI messages and the screen they produce. Bad input shows an error here and nowhere else. */
export function PastePanel({initialText, onAction}: Readonly<{initialText: string; onAction: ActionListener}>) {
  const [text, setText] = useState(initialText);
  const [result, setResult] = useState<Result>(() => (initialText.trim() ? parseMessages(initialText) : undefined));
  return (
    <Stack gap="4">
      <Field.Root>
        <Field.Label>A2UI messages</Field.Label>
        <Textarea
          value={text}
          onChange={e => setText(e.target.value)}
          fontFamily="mono"
          textStyle="xs"
          rows={16}
          spellCheck={false}
          placeholder='[{"version":"1.0","createSurface":{...}}, {"version":"1.0","updateDataModel":{...}}]'
        />
        <Field.HelperText>
          A JSON array of A2UI v1.0 messages. Use the gallery's catalog id ({GALLERY_CATALOG_ID}) for the Chakra catalog
          and the charts, or the basic catalog id. The old jwcarman.github.io gallery id still renders but is
          deprecated.
        </Field.HelperText>
      </Field.Root>
      <HStack>
        <Button onClick={() => setResult(parseMessages(text))}>Render</Button>
      </HStack>
      {result &&
        ('error' in result ? (
          <ErrorNotice message={result.error} />
        ) : (
          <Rendered messages={result.messages} onAction={onAction} />
        ))}
      {!result && (
        <Text color="fg.muted" textStyle="sm">
          Paste messages and press Render.
        </Text>
      )}
    </Stack>
  );
}
