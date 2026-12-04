import {createComponentImplementation} from '@a2ui/react';
import {AbsoluteCenter, Alert, Badge, EmptyState, Flex, Progress, ProgressCircle, Steps, Text, Timeline} from '@chakra-ui/react';
import {useMemo} from 'react';
import {AlertApi, BadgeApi, EmptyStateApi, ProgressApi, StepsApi, TimelineApi} from '../catalog/chakra/status';
import {many} from '../basic/layout';
import type {Kid} from '../basic/layout';
import {keyed, toText} from '../text';
import {useA2uiTheme} from '../theme';
import type {IconComponent} from '../icons';
import {objects, optionalText, toNumber} from './inputs/shared';
import {paletteFor} from './tone';

// The status family. Bound lists and numbers come straight from the data model, so everything is read defensively:
// malformed entries are skipped, never thrown on.

/** The icon for a catalog icon name, or nothing for a missing or unknown name. */
function useIcon(name: unknown): IconComponent | undefined {
  const icons = useA2uiTheme().icons as Partial<Record<string, IconComponent>>;
  return typeof name === 'string' && Object.hasOwn(icons, name) ? icons[name] : undefined;
}

/** A non-empty string, or undefined. */
const text = (v: unknown): string | undefined => (typeof v === 'string' && v !== '' ? v : undefined);

/** A short state label, coloured by tone. An unknown tone reads as neutral. */
export const ChakraBadge = createComponentImplementation(BadgeApi, ({props}) => {
  const Glyph = useIcon(props.icon);
  return (
    <Badge colorPalette={paletteFor(props.tone)} variant="subtle" alignSelf="flex-start">
      {Glyph ? <Glyph aria-hidden size={12} /> : null}
      {toText(props.text)}
    </Badge>
  );
});

const ALERT_STATUS = new Set(['neutral', 'info', 'success', 'warning', 'error']);

/** A message about the screen or the user's last action, coloured by tone. Unknown or missing tones read as info. */
export const ChakraAlert = createComponentImplementation(AlertApi, ({props}) => {
  const tone = typeof props.tone === 'string' && ALERT_STATUS.has(props.tone) ? (props.tone as 'neutral' | 'info' | 'success' | 'warning' | 'error') : 'info';
  const description = optionalText(props.description);
  return (
    <Alert.Root role="status" status={tone} variant="subtle" rounded="md" alignItems="flex-start">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{toText(props.title)}</Alert.Title>
        {description === undefined ? null : <Alert.Description>{description}</Alert.Description>}
      </Alert.Content>
    </Alert.Root>
  );
});

/**
 * How far along a task is. A missing or non-numeric value is indeterminate; the value is clamped to 0..max. The label
 * names the element that carries role="progressbar" (the track, or the circle), not the root around it.
 */
export const ChakraProgress = createComponentImplementation(ProgressApi, ({props}) => {
  const {locale} = useA2uiTheme();
  // Whole percents ("75%"): a progress readout needs no decimals, and it must fit inside the circle.
  const percent = useMemo(() => new Intl.NumberFormat(locale, {style: 'percent', maximumFractionDigits: 0}), [locale]);
  const raw = toNumber(props.value);
  const given = toNumber(props.max);
  const max = given !== undefined && given > 0 ? given : 100;
  const value = raw === undefined ? null : Math.min(Math.max(raw, 0), max);
  const shown = props.showValue === true && value !== null ? percent.format(value / max) : undefined;
  const label = optionalText(props.label);
  const palette = paletteFor(props.tone);

  if (props.variant === 'circle') {
    return (
      <ProgressCircle.Root size="lg" value={value} max={max} colorPalette={palette} alignSelf="flex-start">
        <ProgressCircle.Circle aria-label={label}>
          <ProgressCircle.Track />
          <ProgressCircle.Range />
        </ProgressCircle.Circle>
        {shown ? (
          <AbsoluteCenter>
            <ProgressCircle.ValueText>{shown}</ProgressCircle.ValueText>
          </AbsoluteCenter>
        ) : null}
      </ProgressCircle.Root>
    );
  }
  return (
    <Progress.Root value={value} max={max} colorPalette={palette}>
      {label || shown ? (
        <Progress.Label display="flex" justifyContent="space-between" mb="1" w="full">
          <span>{label}</span>
          {shown ? <Progress.ValueText>{shown}</Progress.ValueText> : null}
        </Progress.Label>
      ) : null}
      <Progress.Track aria-label={label}>
        <Progress.Range />
      </Progress.Track>
    </Progress.Root>
  );
});

/** Read-only position in a multi-step process: items before `value` are complete. Items without a title are skipped. */
export const ChakraSteps = createComponentImplementation(StepsApi, ({props}) => {
  const steps = objects(props.items).flatMap(s => {
    const title = text(s.title);
    return title ? [{title, description: text(s.description)}] : [];
  });
  const current = Math.min(Math.max(Math.trunc(toNumber(props.value) ?? 0), 0), steps.length);
  return (
    <Steps.Root count={steps.length} step={current} linear>
      <Steps.List>
        {keyed(steps).map(({key, item}, index) => (
          <Steps.Item key={key} index={index}>
            <Steps.Indicator />
            <Steps.Title>{item.title}</Steps.Title>
            {item.description ? <Steps.Description>{item.description}</Steps.Description> : null}
            <Steps.Separator />
          </Steps.Item>
        ))}
      </Steps.List>
    </Steps.Root>
  );
});

/** What happened, in order. Items without a title are skipped; an unknown tone reads as neutral. */
export const ChakraTimeline = createComponentImplementation(TimelineApi, ({props}) => {
  const items = objects(props.items).flatMap(i => {
    const title = text(i.title);
    return title ? [{title, time: text(i.time), description: text(i.description), tone: typeof i.tone === 'string' ? i.tone : undefined}] : [];
  });
  return (
    <Timeline.Root>
      {keyed(items).map(({key, item}) => (
        <Timeline.Item key={key}>
          <Timeline.Connector>
            <Timeline.Separator />
            <Timeline.Indicator colorPalette={paletteFor(item.tone)} />
          </Timeline.Connector>
          <Timeline.Content>
            <Timeline.Title>{item.title}</Timeline.Title>
            {item.time ? <Timeline.Description>{item.time}</Timeline.Description> : null}
            {item.description ? <Text fontSize="sm">{item.description}</Text> : null}
          </Timeline.Content>
        </Timeline.Item>
      ))}
    </Timeline.Root>
  );
});

/** Nothing to show, and why. The icon is one of the provider's icon set; Buttons in `actions` say what to do next. */
export const ChakraEmptyState = createComponentImplementation(EmptyStateApi, ({props, buildChild}) => {
  const Glyph = useIcon(props.icon);
  const description = optionalText(props.description);
  const buttons = many(props.actions as Kid[] | undefined, buildChild);
  return (
    <EmptyState.Root>
      <EmptyState.Content>
        {Glyph ? (
          <EmptyState.Indicator>
            <Glyph aria-hidden />
          </EmptyState.Indicator>
        ) : null}
        <EmptyState.Title>{toText(props.title)}</EmptyState.Title>
        {description === undefined ? null : <EmptyState.Description>{description}</EmptyState.Description>}
        {buttons.length ? <Flex gap="2" wrap="wrap" justify="center">{buttons}</Flex> : null}
      </EmptyState.Content>
    </EmptyState.Root>
  );
});

export const STATUS_UI = [ChakraBadge, ChakraAlert, ChakraProgress, ChakraSteps, ChakraTimeline, ChakraEmptyState];
