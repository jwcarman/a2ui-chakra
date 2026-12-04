import {useCallback, useEffect, useState, type ReactNode} from 'react';
import {Box, Code, Container, Flex, Heading, HStack, Link, Stack, Text} from '@chakra-ui/react';
import {MarkdownContext} from '@a2ui/react';
import {renderMarkdown} from '@a2ui/markdown-it';
import {A2uiChakraProvider} from '@jwcarman/a2ui-chakra';
import {ComponentPage} from './ComponentPage';
import {Controls, DEFAULT_SETTINGS, type Settings} from './Controls';
import {PastePanel} from './PastePanel';
import {SAMPLE_GROUPS, findComponent, type Sample} from './samples';

const PASTE_ROUTE = 'paste';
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

function NavLink({route, current, children}: Readonly<{route: string; current: string; children: string}>) {
  const active = route === current;
  return (
    <Link
      href={`#/${route}`}
      aria-current={active ? 'page' : undefined}
      display="block"
      px="3"
      py="1"
      rounded="md"
      textStyle="sm"
      textDecoration="none"
      color={active ? 'colorPalette.fg' : 'fg.muted'}
      bg={active ? 'colorPalette.subtle' : undefined}
      fontWeight={active ? 'semibold' : undefined}
      _hover={{bg: active ? 'colorPalette.subtle' : 'bg.muted', color: active ? 'colorPalette.fg' : 'fg'}}
    >
      {children}
    </Link>
  );
}

function Sidebar({current}: Readonly<{current: string}>) {
  return (
    <Stack as="nav" aria-label="Components" gap="5">
      <NavLink route={PASTE_ROUTE} current={current}>Paste your own</NavLink>
      {SAMPLE_GROUPS.map(group => (
        <Stack key={group.label} gap="1">
          <Text px="3" textStyle="xs" fontWeight="semibold" color="fg.subtle" textTransform="uppercase" letterSpacing="wider">
            {group.label}
          </Text>
          {group.components.map(c => <NavLink key={c.route} route={c.route} current={current}>{c.name}</NavLink>)}
        </Stack>
      ))}
    </Stack>
  );
}

function LastAction({action}: Readonly<{action: unknown}>) {
  return (
    <HStack gap="2" align="start" textStyle="xs" color="fg.muted" aria-live="polite">
      <Text flexShrink={0}>Last action:</Text>
      {action === undefined ? (
        <Text>none yet. Press a button in a sample.</Text>
      ) : (
        <Code size="sm" whiteSpace="pre-wrap" wordBreak="break-all">{JSON.stringify(action)}</Code>
      )}
    </HStack>
  );
}

export function App() {
  const route = useRoute();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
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
        <Heading as="h1" size="2xl">Paste your own</Heading>
        <PastePanel key={paste.version} initialText={paste.text} onAction={onAction} />
      </Stack>
    );
  } else if (entry && group) {
    page = <ComponentPage key={entry.route} entry={entry} group={group.label} onAction={onAction} onEdit={onEdit} />;
  } else {
    page = <Text>No component named “{route}”.</Text>;
  }

  return (
    <A2uiChakraProvider accent={settings.accent} locale={settings.locale || undefined} currency={settings.currency}>
      <MarkdownContext.Provider value={renderMarkdown}>
        <Box minH="100vh" bg="bg" color="fg">
          <Box as="header" borderBottomWidth="1px" bg="bg.panel" position="sticky" top="0" zIndex="docked">
            <Container maxW="7xl" py="3">
              <Flex gap="4" justify="space-between" align="end" wrap="wrap">
                <Stack gap="0">
                  <Heading size="lg">a2ui-chakra</Heading>
                  <Text textStyle="sm" color="fg.muted">Every A2UI component, rendered with Chakra UI</Text>
                </Stack>
                <Controls settings={settings} onChange={setSettings} />
              </Flex>
            </Container>
          </Box>
          <Container maxW="7xl" py="6">
            <Flex gap="8" direction={{base: 'column', md: 'row'}}>
              <Box w={{base: 'full', md: '52'}} flexShrink={0} maxH={{base: '48', md: 'none'}} overflowY={{base: 'auto', md: 'visible'}}>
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
