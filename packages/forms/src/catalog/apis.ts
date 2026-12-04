import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';

// What an agent may put on a screen. Only Zod schemas live here (no React), so an agent server can import this entry
// point. The `.describe()` text is the model's documentation: it ends up in the prompt.

// The same validation and accessibility props the basic inputs take. Declared with the standard schemas, so the
// binder evaluates `checks` into `isValid` / `validationErrors` and treats `accessibility` as the standard mixin.
const checks = z.array(C.CheckRule).optional().describe('Validation checks, as on TextField. Put the error message in each check.');
const accessibility = C.AccessibilityAttributes.optional();

const option = z
  .object({
    label: z.string().describe('What the user sees, e.g. "Express shipping".'),
    value: z.string().describe('What is written to the data model when it is chosen, e.g. "express".'),
  })
  .strict();

export const SwitchApi = {
  name: 'Switch',
  schema: z
    .object({
      label: C.DynamicString.describe('What the setting turns on, e.g. "Email notifications".'),
      value: C.DynamicBoolean.describe(
        'Bind it, e.g. {"@path": "/settings/notifications"}; true is on. Use a Switch for an on/off setting; use CheckBox for agreeing to something or ticking an item in a form that is submitted. Without an action, the new value is only sent with a Button\'s action.',
      ),
      action: C.Action.optional().describe(
        'Sent each time the user flips the switch, after the new value is written, so you hear about the change at once (a setting that applies immediately). Put the value in its context, e.g. {"event": {"name": "updateSetting", "context": {"notifications": {"@path": "/settings/notifications"}}}}.',
      ),
      checks,
      accessibility,
    })
    .strict(),
};

export const SelectApi = {
  name: 'Select',
  schema: z
    .object({
      label: C.DynamicString.describe('What is being chosen, e.g. "Country".'),
      options: z
        .array(option)
        .min(1)
        .describe('The choices, in order. A Select is a dropdown for one choice from a long list (more than 6 options, such as countries); use ChoicePicker for a short list the user should see all at once.'),
      value: C.DynamicString.describe('Bind it, e.g. {"@path": "/shipping/country"}; it holds the chosen option\'s value.'),
      placeholder: C.DynamicString.optional().describe('Shown while nothing is chosen, e.g. "Choose a country".'),
      checks,
      accessibility,
    })
    .strict(),
};

export const NumberInputApi = {
  name: 'NumberInput',
  schema: z
    .object({
      label: C.DynamicString.describe('What the number is, e.g. "Quantity" or "Guests".'),
      value: C.DynamicNumber.describe(
        'Bind it, e.g. {"@path": "/order/quantity"}; a number is written there. Use NumberInput for an exact number with + and - steppers; use Slider for a rough amount in a range, and TextField for digits that are not a quantity (phone or account numbers).',
      ),
      min: z.number().optional().describe('The smallest allowed value.'),
      max: z.number().optional().describe('The largest allowed value.'),
      step: z.number().positive().optional().describe('How much the steppers add or take away; default 1.'),
      checks,
      accessibility,
    })
    .strict(),
};

export const PinInputApi = {
  name: 'PinInput',
  schema: z
    .object({
      label: C.DynamicString.describe('What the code is, e.g. "Verification code".'),
      value: C.DynamicString.describe(
        'Bind it, e.g. {"@path": "/signup/code"}; the characters typed so far are written there as one string. Use PinInput only for a short one-time or verification code; use TextField for anything else.',
      ),
      length: z.number().int().min(4).max(8).optional().describe('How many characters the code has, 4 to 8; default 6.'),
      mask: z.boolean().optional().describe('true hides the characters as they are typed, like a password.'),
      checks,
      accessibility,
    })
    .strict(),
};

export const SegmentedControlApi = {
  name: 'SegmentedControl',
  schema: z
    .object({
      label: C.DynamicString.describe('What is being switched, e.g. "Billing period". Always give one: it names the control for screen readers even when hidden.'),
      hideLabel: z.boolean().optional().describe('true hides the label on screen but keeps it for screen readers, for a control whose purpose is obvious from its options (a view switcher above a list).'),
      options: z
        .array(option)
        .min(2)
        .max(5)
        .describe('2 to 5 short choices shown side by side, e.g. "Monthly" / "Yearly". Use it to switch between a few views or modes; use ChoicePicker for answering a question in a form.'),
      value: C.DynamicString.describe(
        'Bind it, e.g. {"@path": "/view/period"}; it holds the chosen option\'s value. Without an action, the choice is only sent with a Button\'s action.',
      ),
      action: C.Action.optional().describe(
        'Sent each time the user picks an option, after the new value is written, so you hear about the change at once (a view switch you answer with a new screen). Put the value in its context, e.g. {"event": {"name": "showView", "context": {"view": {"@path": "/view/period"}}}}.',
      ),
      checks,
      accessibility,
    })
    .strict(),
};

export const RatingGroupApi = {
  name: 'RatingGroup',
  schema: z
    .object({
      label: C.DynamicString.describe('What is being rated, e.g. "How was your support experience?".'),
      value: C.DynamicNumber.describe(
        'Bind it, e.g. {"@path": "/feedback/rating"}; the number of stars chosen is written there. Use RatingGroup for a star rating; use Slider or NumberInput for other numbers.',
      ),
      count: z.number().int().min(1).max(10).optional().describe('How many stars, 1 to 10; default 5.'),
      checks,
      accessibility,
    })
    .strict(),
};

export const TagsInputApi = {
  name: 'TagsInput',
  schema: z
    .object({
      label: C.DynamicString.describe('What the entries are, e.g. "Labels" or "Invite by email".'),
      value: C.DynamicStringList.describe(
        'Bind it, e.g. {"@path": "/ticket/labels"}; the list of entries is written there as an array of strings. The user types an entry and presses Enter; an entry left in the box is added when the user moves on. Use TagsInput for a free-form list of short entries; use ChoicePicker when the choices are known in advance.',
      ),
      placeholder: C.DynamicString.optional().describe('Shown in the empty input, e.g. "Add a label".'),
      max: z.number().int().min(1).optional().describe('The most entries allowed.'),
      checks,
      accessibility,
    })
    .strict(),
};

export const FieldsetApi = {
  name: 'Fieldset',
  schema: z
    .object({
      legend: C.DynamicString.describe('The heading of the group, e.g. "Shipping address".'),
      helperText: C.DynamicString.optional().describe('One short sentence under the heading that explains the group.'),
      children: C.ChildList.describe('The ids of the related inputs to group, in order. Use a Fieldset to group inputs under a heading; use Card or Column for layout alone.'),
      disabled: C.DynamicBoolean.optional().describe('true makes every input in the group read-only.'),
    })
    .strict(),
};
