import {createComponentImplementation} from '@a2ui/react';
import {AbsoluteCenter, Progress, ProgressCircle} from '@chakra-ui/react';
import {toText, useFormatter} from '@jwcarman/a2ui-chakra';
import {ProgressApi} from './catalog/apis';
import {finite, paletteFor} from './tone';

/** How far along a task is. A missing or non-numeric value is indeterminate; the value is clamped to 0..max. */
export const ChakraProgress = createComponentImplementation(ProgressApi, ({props}) => {
  const {format} = useFormatter();
  const raw = finite(props.value);
  const given = finite(props.max);
  const max = given !== undefined && given > 0 ? given : 100;
  const value = raw === undefined ? null : Math.min(Math.max(raw, 0), max);
  const shown = props.showValue === true && value !== null ? format(value / max, 'pct') : undefined;
  const label = props.label ? toText(props.label) : undefined;
  const palette = paletteFor(props.tone);

  if (props.shape === 'circle') {
    return (
      <ProgressCircle.Root value={value} max={max} colorPalette={palette} aria-label={label} alignSelf="flex-start">
        <ProgressCircle.Circle>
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
    <Progress.Root value={value} max={max} colorPalette={palette} aria-label={label}>
      {label || shown ? (
        <Progress.Label display="flex" justifyContent="space-between" mb="1" w="full">
          <span>{label}</span>
          {shown ? <Progress.ValueText>{shown}</Progress.ValueText> : null}
        </Progress.Label>
      ) : null}
      <Progress.Track>
        <Progress.Range />
      </Progress.Track>
    </Progress.Root>
  );
});
