import {createComponentImplementation} from '@a2ui/react';
import {RatingGroup} from '@chakra-ui/react';
import {RatingGroupApi} from './catalog/apis';
import {InputField} from './field';
import {clampInt, toNumber} from './shared';

/** A star rating. Writes the number of stars chosen. */
export const ChakraRatingGroup = createComponentImplementation(RatingGroupApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const count = clampInt(props.count, 1, 10, 5);
  return (
    <InputField isValid={props.isValid} validationErrors={props.validationErrors} validationErrorsRef={validationErrorsRef}>
      <RatingGroup.Root count={count} value={toNumber(props.value) ?? 0} onValueChange={e => props.setValue?.(e.value)}
        display="flex" flexDirection="column" alignItems="flex-start" gap="1.5">
        <RatingGroup.Label>{props.label}</RatingGroup.Label>
        <RatingGroup.HiddenInput />
        <RatingGroup.Control ref={accessibilityRef}>
          <RatingGroup.Items />
        </RatingGroup.Control>
      </RatingGroup.Root>
    </InputField>
  );
});
