import {createComponentImplementation} from '@a2ui/react';
import {AbsoluteCenter, Progress, ProgressCircle} from '@chakra-ui/react';
import {useMemo} from 'react';
import {toText, useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {ProgressApi} from './catalog/apis';
import {finite, paletteFor} from './tone';

/**
 * How far along a task is. A missing or non-numeric value is indeterminate; the value is clamped to 0..max. The label
 * names the element that carries role="progressbar" (the track, or the circle), not the root around it.
 */
export const ChakraProgress = createComponentImplementation(ProgressApi, ({props}) => {
  const {locale} = useA2uiTheme();
  // Whole percents ("75%"): a progress readout needs no decimals, and it must fit inside the circle.
  const percent = useMemo(() => new Intl.NumberFormat(locale, {style: 'percent', maximumFractionDigits: 0}), [locale]);
  const raw = finite(props.value);
  const given = finite(props.max);
  const max = given !== undefined && given > 0 ? given : 100;
  const value = raw === undefined ? null : Math.min(Math.max(raw, 0), max);
  const shown = props.showValue === true && value !== null ? percent.format(value / max) : undefined;
  const label = props.label ? toText(props.label) : undefined;
  const palette = paletteFor(props.tone);

  if (props.shape === 'circle') {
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
