import {createComponentImplementation} from '@a2ui/react';
import {TagsInput} from '@chakra-ui/react';
import {TagsInputApi} from './catalog/apis';
import {InputField} from './field';
import {optionalText, toNumber, toStringList} from './shared';

/** A free-form list of short entries. Writes the list of strings; an entry left in the input is added when it loses focus. */
export const ChakraTagsInput = createComponentImplementation(TagsInputApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const max = toNumber(props.max);
  return (
    <InputField isValid={props.isValid} validationErrors={props.validationErrors} validationErrorsRef={validationErrorsRef}>
      <TagsInput.Root
        value={toStringList(props.value)}
        max={max}
        blurBehavior="add"
        addOnPaste
        onValueChange={e => props.setValue?.(e.value)}
      >
        <TagsInput.Label>{props.label}</TagsInput.Label>
        <TagsInput.Control>
          <TagsInput.Items />
          <TagsInput.Input ref={accessibilityRef} placeholder={optionalText(props.placeholder)} />
        </TagsInput.Control>
        <TagsInput.HiddenInput />
      </TagsInput.Root>
    </InputField>
  );
});
