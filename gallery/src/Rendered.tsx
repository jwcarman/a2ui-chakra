import {Component, useMemo, type ErrorInfo, type ReactNode} from 'react';
import {Alert, Stack} from '@chakra-ui/react';
import {A2uiSurface} from '@a2ui/react';
import {processMessages, type ActionListener} from './catalog';

export function ErrorNotice({message}: Readonly<{message: string}>) {
  return (
    <Alert.Root status="error" role="alert">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>Could not render</Alert.Title>
        <Alert.Description whiteSpace="pre-wrap" wordBreak="break-word">
          {message}
        </Alert.Description>
      </Alert.Content>
    </Alert.Root>
  );
}

/** Keeps a component that throws while rendering inside its own sample. */
class Boundary extends Component<{children: ReactNode}, {error?: string}> {
  state: {error?: string} = {};
  static getDerivedStateFromError(error: unknown) {
    return {error: error instanceof Error ? error.message : String(error)};
  }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.warn('A2UI sample failed to render', error, info.componentStack);
  }
  render() {
    return this.state.error === undefined ? this.props.children : <ErrorNotice message={this.state.error} />;
  }
}

let renders = 0;

/** Renders `messages` in their own message processor, or the error that processing them raised. */
export function Rendered({messages, onAction}: Readonly<{messages: unknown[]; onAction: ActionListener}>) {
  // A new id per processed result remounts the boundary, so an earlier render error doesn't outlive its messages.
  const {result, id} = useMemo(
    () => ({result: processMessages(messages, onAction), id: ++renders}),
    [messages, onAction],
  );
  if (result.error !== undefined) return <ErrorNotice message={result.error} />;
  return (
    <Boundary key={id}>
      <Stack gap="4">
        {Array.from(result.processor.model.surfacesMap.values()).map(s => (
          <A2uiSurface key={s.id} surface={s} />
        ))}
      </Stack>
    </Boundary>
  );
}
