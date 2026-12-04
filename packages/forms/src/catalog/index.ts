import type {Collection} from '@jwcarman/a2ui-chakra/catalog';
import {FieldsetApi, NumberInputApi, PinInputApi, RatingGroupApi, SegmentedControlApi, SelectApi, SwitchApi, TagsInputApi} from './apis';

export {FieldsetApi, NumberInputApi, PinInputApi, RatingGroupApi, SegmentedControlApi, SelectApi, SwitchApi, TagsInputApi} from './apis';

const INSTRUCTIONS = `Use the basic inputs (TextField, CheckBox, ChoicePicker, Slider) first; the forms components are for these cases:
- Switch: an on/off setting that takes effect immediately (notifications, dark mode). CheckBox is for agreeing or ticking items in a form.
- Select: one choice from a long list (more than 6 options, such as countries) as a dropdown. ChoicePicker for short lists.
- NumberInput: an exact number with steppers (quantity, guests). Slider for a rough amount.
- PinInput: a short one-time or verification code, 4 to 8 characters.
- SegmentedControl: switch between 2 to 5 views or modes (Monthly / Yearly).
- RatingGroup: a star rating (support feedback).
- TagsInput: a free-form list of short entries (labels, email addresses).
- Fieldset: groups related inputs under a heading (a shipping address).
Bind every input's value to the data model with {"@path": ...}, and send it with a Button's action.`;

/** Switch, Select, NumberInput, PinInput, SegmentedControl, RatingGroup, TagsInput and Fieldset, with guidance for the agent. */
export const forms: Collection = {
  name: 'forms',
  apis: [SwitchApi, SelectApi, NumberInputApi, PinInputApi, SegmentedControlApi, RatingGroupApi, TagsInputApi, FieldsetApi],
  instructions: INSTRUCTIONS,
};
