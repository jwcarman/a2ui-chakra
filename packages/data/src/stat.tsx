import type {ReactNode} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Card, Flex, Skeleton, Stat, Text} from '@chakra-ui/react';
import {LuArrowDown, LuArrowUp, LuMinus} from 'react-icons/lu';
import {StatApi} from './catalog/apis';

// Tiles for short headline values. Size the type by length and never wrap the value, so a row of tiles stays even
// when the agent gets wordy (the full text stays in the tooltip).
function valueSize(v: string): string {
  if (v.length <= 10) return '3xl';
  if (v.length <= 16) return '2xl';
  return 'lg';
}
const TREND_ICON = new Map<unknown, ReactNode>([
  ['up', <LuArrowUp key="up" aria-label="up" />],
  ['down', <LuArrowDown key="down" aria-label="down" />],
  ['flat', <LuMinus key="flat" aria-label="flat" />],
]);
const TONE: Record<string, string | undefined> = {good: 'fg.success', warning: 'fg.warning', bad: 'fg.error'};

/** A headline number. While its value binding is unset (data arrives after components) it shows a skeleton. */
export const ChakraStat = createComponentImplementation(StatApi, ({props}) => {
  const tone = TONE[props.tone ?? 'neutral'];
  // Not yet bound: A2UI sends components before their data.
  if (props.value === undefined || props.value === null) {
    return (
      <Card.Root variant="outline" size="sm" aria-busy="true">
        <Card.Body>
          <Stat.Root>
            <Stat.Label>{props.label}</Stat.Label>
            <Skeleton h="9" w="28" mt="1" />
          </Stat.Root>
        </Card.Body>
      </Card.Root>
    );
  }
  const value = String(props.value);
  return (
    <Card.Root variant="outline" size="sm">
      <Card.Body>
        <Stat.Root>
          <Stat.Label>{props.label}</Stat.Label>
          <Stat.ValueText fontSize={valueSize(value)} color={tone} whiteSpace="nowrap" title={value}>
            {value}
          </Stat.ValueText>
          {props.change ? (
            <Flex align="center" gap="1" fontSize="sm" fontWeight="medium" color={tone ?? 'fg.muted'}>
              {TREND_ICON.get(props.trend) ?? null}
              <Text as="span">{String(props.change)}</Text>
            </Flex>
          ) : null}
          {props.detail ? <Stat.HelpText>{props.detail}</Stat.HelpText> : null}
        </Stat.Root>
      </Card.Body>
    </Card.Root>
  );
});
