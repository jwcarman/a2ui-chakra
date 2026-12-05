import {useEffect, useRef, useState} from 'react';
import {Accordion, Input, Link, Stack, Text} from '@chakra-ui/react';
import {SAMPLE_GROUPS} from './samples';

export const PASTE_ROUTE = 'paste';

function NavLink({route, current, children}: Readonly<{route: string; current: string; children: string}>) {
  const active = route === current;
  const ref = useRef<HTMLAnchorElement>(null);
  // Keep the current page in view inside the sidebar's own scroll area, once its section has finished opening.
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => ref.current?.scrollIntoView?.({block: 'nearest'}), 250);
    return () => clearTimeout(timer);
  }, [active]);
  return (
    <Link
      ref={ref}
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

const groupOf = (route: string) => SAMPLE_GROUPS.find(g => g.components.some(c => c.route === route))?.label;

/** The component list: one collapsible section per group, the current page's group open, and a name filter. */
export function Sidebar({current}: Readonly<{current: string}>) {
  const [open, setOpen] = useState<string[]>(() => {
    const label = groupOf(current);
    return label ? [label] : [];
  });
  const [query, setQuery] = useState('');

  // Moving to a page opens its group and closes the rest, so the list stays short.
  useEffect(() => {
    const label = groupOf(current);
    if (label) setOpen([label]);
  }, [current]);

  const needle = query.trim().toLowerCase();
  const groups = SAMPLE_GROUPS.map(g => ({
    label: g.label,
    components: needle ? g.components.filter(c => c.name.toLowerCase().includes(needle)) : g.components,
  })).filter(g => g.components.length > 0);
  // While filtering, every group with a match is open; clearing the filter restores the groups the user had open.
  const value = needle ? groups.map(g => g.label) : open;

  return (
    <Stack as="nav" aria-label="Components" gap="3">
      <Input
        type="search"
        size="sm"
        placeholder="Filter components"
        aria-label="Filter components"
        value={query}
        onChange={e => setQuery(e.target.value)}
      />
      <NavLink route={PASTE_ROUTE} current={current}>
        Paste your own
      </NavLink>
      {groups.length === 0 ? (
        <Text px="3" textStyle="sm" color="fg.muted">
          No components match “{query.trim()}”.
        </Text>
      ) : (
        <Accordion.Root
          multiple
          variant="plain"
          size="sm"
          value={value}
          onValueChange={e => {
            if (!needle) setOpen(e.value);
          }}
        >
          {groups.map(group => (
            <Accordion.Item key={group.label} value={group.label}>
              <Accordion.ItemTrigger
                px="3"
                textStyle="xs"
                fontWeight="semibold"
                color="fg.subtle"
                textTransform="uppercase"
                letterSpacing="wider"
              >
                <Text flex="1">{group.label}</Text>
                <Accordion.ItemIndicator />
              </Accordion.ItemTrigger>
              <Accordion.ItemContent>
                <Accordion.ItemBody pt="0">
                  {group.components.map(c => (
                    <NavLink key={c.route} route={c.route} current={current}>
                      {c.name}
                    </NavLink>
                  ))}
                </Accordion.ItemBody>
              </Accordion.ItemContent>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      )}
    </Stack>
  );
}
