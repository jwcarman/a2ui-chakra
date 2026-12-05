import {useCallback, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {Box, Code, Container, Flex, Heading, HStack, Stack, Text} from '@chakra-ui/react';
import {MarkdownContext} from '@a2ui/react';
import {renderMarkdown} from '@a2ui/markdown-it';
import {A2uiChakraProvider, createA2uiSystem} from '@jwcarman/a2ui-chakra';
import {ComponentPage} from './ComponentPage';
import {Controls, DEFAULT_SETTINGS, type Settings} from './Controls';
import {PastePanel} from './PastePanel';
import {SAMPLE_GROUPS, findComponent, type Sample} from './samples';
import {PASTE_ROUTE, Sidebar} from './Sidebar';

const DEFAULT_ROUTE = 'Button';

const routeFromHash = () => decodeURIComponent(window.location.hash.replace(/^#\/?/, '')) || DEFAULT_ROUTE;

function useRoute(): string {
  const [route, setRoute] = useState(routeFromHash);
  useEffect(() => {
    const onChange = () => setRoute(routeFromHash());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

/** The sticky header's height, kept current, so the sidebar can stick just below it. */
function useHeaderHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setHeight(el.offsetHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return {ref, height};
}

function LastAction({action}: Readonly<{action: unknown}>) {
  return (
    <HStack gap="2" align="start" textStyle="xs" color="fg.muted" aria-live="polite">
      <Text flexShrink={0}>Last action:</Text>
      {action === undefined ? (
        <Text>none yet. Press a button in a sample.</Text>
      ) : (
        <Code size="sm" whiteSpace="pre-wrap" wordBreak="break-all">
          {JSON.stringify(action)}
        </Code>
      )}
    </HStack>
  );
}

export function App() {
  const route = useRoute();
  const header = useHeaderHeight();
  // A new page starts at its top, wherever the last one was scrolled to.
  useEffect(() => {
    window.scrollTo?.({top: 0});
  }, [route]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  // The palette is set the Chakra way, on html, so overlays (which render outside the page's tree) follow it too.
  const system = useMemo(
    () => createA2uiSystem({globalCss: {html: {colorPalette: settings.palette}}}),
    [settings.palette],
  );
  const [lastAction, setLastAction] = useState<unknown>(undefined);
  const [paste, setPaste] = useState({text: '', version: 0});
  const onAction = useCallback((action: unknown) => setLastAction(action), []);
  const onEdit = useCallback((sample: Sample) => {
    setPaste(p => ({text: JSON.stringify(sample.messages, null, 2), version: p.version + 1}));
    window.location.hash = `#/${PASTE_ROUTE}`;
  }, []);

  const group = SAMPLE_GROUPS.find(g => g.components.some(c => c.route === route));
  const entry = findComponent(route);
  let page: ReactNode;
  if (route === PASTE_ROUTE) {
    page = (
      <Stack gap="6">
        <Heading as="h1" size="2xl">
          Paste your own
        </Heading>
        <PastePanel key={paste.version} initialText={paste.text} onAction={onAction} />
      </Stack>
    );
  } else if (entry && group) {
    page = <ComponentPage key={entry.route} entry={entry} group={group.label} onAction={onAction} onEdit={onEdit} />;
  } else {
    page = <Text>No component named “{route}”.</Text>;
  }

  return (
    <A2uiChakraProvider system={system} locale={settings.locale || undefined} currency={settings.currency}>
      <MarkdownContext.Provider value={renderMarkdown}>
        <Box minH="100vh" bg="bg" color="fg">
          <Box
            as="header"
            ref={header.ref}
            borderBottomWidth="1px"
            bg="bg.panel"
            position="sticky"
            top="0"
            zIndex="docked"
          >
            <Container maxW="7xl" py="3">
              <Flex gap="4" justify="space-between" align="end" wrap="wrap">
                <Stack gap="0">
                  <Heading size="lg">a2ui-chakra</Heading>
                  <Text textStyle="sm" color="fg.muted">
                    Every A2UI component, rendered with Chakra UI
                  </Text>
                </Stack>
                <Controls settings={settings} onChange={setSettings} />
              </Flex>
            </Container>
          </Box>
          <Container maxW="7xl" py="6">
            <Flex gap="8" direction={{base: 'column', md: 'row'}}>
              <Box
                w={{base: 'full', md: '52'}}
                flexShrink={0}
                alignSelf="start"
                position={{base: 'static', md: 'sticky'}}
                top={{md: `calc(${header.height}px + 1.5rem)`}}
                maxH={{base: '48', md: `calc(100vh - ${header.height}px - 3rem)`}}
                overflowY="auto"
                overscrollBehavior="contain"
              >
                <Sidebar current={route} />
              </Box>
              <Stack as="main" flex="1" minW="0" gap="6">
                <LastAction action={lastAction} />
                {page}
              </Stack>
            </Flex>
          </Container>
        </Box>
      </MarkdownContext.Provider>
    </A2uiChakraProvider>
  );
}
