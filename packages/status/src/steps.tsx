import {createComponentImplementation} from '@a2ui/react';
import {Steps} from '@chakra-ui/react';
import {keyed} from '@jwcarman/a2ui-chakra';
import {StepsApi} from './catalog/apis';
import {finite, objects, text} from './tone';

/** Read-only position in a multi-step process: steps before `current` are complete. Malformed steps are skipped. */
export const ChakraSteps = createComponentImplementation(StepsApi, ({props}) => {
  const steps = objects(props.steps).flatMap(s => {
    const title = text(s.title);
    return title ? [{title, description: text(s.description)}] : [];
  });
  const current = Math.min(Math.max(Math.trunc(finite(props.current) ?? 0), 0), steps.length);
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
