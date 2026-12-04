import {useEffect, useState} from 'react';
import {Button} from '@chakra-ui/react';

/** How long the button says "Copied" before it offers to copy again. */
const COPIED_MS = 2000;

/**
 * Copies the code with the browser clipboard when it exists; with none (or a refusal) the button just does nothing.
 * After a copy it says "Copied" (its accessible name too) for two seconds, or until the code changes.
 */
export function CodeCopyButton({code}: Readonly<{code: string}>) {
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
