import {createComponentImplementation} from '@a2ui/react';
import {Accordion, Span} from '@chakra-ui/react';
import {AccordionApi} from './catalog/apis';
import {kidId, one, textOf} from './shared';

type Section = {value: string; title: string; child: unknown; index: number};

/** The well-formed sections, each child once (the first wins). A section's value is its child id. */
function sectionsOf(items: unknown): Section[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  return items.flatMap((x: unknown, index: number) => {
    if (x == null || typeof x !== 'object') return [];
    const {title, child} = x as Record<string, unknown>;
    const value = kidId(child);
    if (value === undefined || seen.has(value)) return [];
    seen.add(value);
    return [{value, title: textOf(title), child, index}];
  });
}

/** The sections open at first: those at the `defaultOpen` positions that exist; only the first unless `multiple`. */
function openAtFirst(sections: Section[], defaultOpen: unknown, multiple: boolean): string[] {
  const positions = new Set(Array.isArray(defaultOpen) ? defaultOpen : []);
  const open = sections.filter(s => positions.has(s.index)).map(s => s.value);
  return multiple ? open : open.slice(0, 1);
}

/** Sections the user expands. One open at a time unless `multiple`; an open section can be closed again. */
export const ChakraAccordion = createComponentImplementation(AccordionApi, ({props, buildChild}) => {
  const sections = sectionsOf(props.items);
  const multiple = props.multiple === true;
  return (
    <Accordion.Root multiple={multiple} collapsible defaultValue={openAtFirst(sections, props.defaultOpen, multiple)}>
      {sections.map(s => (
        <Accordion.Item key={s.value} value={s.value}>
          <Accordion.ItemTrigger>
            <Span flex="1">{s.title}</Span>
            <Accordion.ItemIndicator />
          </Accordion.ItemTrigger>
          <Accordion.ItemContent>
            <Accordion.ItemBody>{one(s.child, buildChild)}</Accordion.ItemBody>
          </Accordion.ItemContent>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
});
