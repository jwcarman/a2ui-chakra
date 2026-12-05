import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import type {A2uiComponent, ComponentApi, Validator} from '../define';
import {iconNames} from './text';
import {
  COMMON,
  CONTACT_CASES,
  FORMAT,
  MONEY_SCHEMA,
  SIZE,
  TONE,
  conditional,
  defineContainer,
  defineInput,
  listOf,
  valueSchema,
} from './rules';

// The inputs family: everything the user types into, picks from or presses. Only Zod schemas live here (no React).

const BOUND = 'Bind it to the data model, e.g. {"@path": "/form/name"}; ';

const OPTION = z
  .object({
    label: z.string().describe('What the user sees, e.g. "Express shipping".'),
    value: z.string().describe('What is written to the data model when it is chosen, e.g. "express".'),
    description: z.string().optional().describe('A short line under the label that explains the choice.'),
  })
  .strict();

const options = (what: string) =>
  listOf(OPTION).describe(
    `${what} Each is {"label", "value", "description"?}, or a binding like {"@path": "/sizes"} to such an array.`,
  );

/** An option of the searchable choosers, which can also be inactive. */
const CHOICE_OPTION = OPTION.extend({
  inactive: z
    .boolean()
    .optional()
    .describe(
      'true for a choice that can no longer be picked, e.g. a deactivated person; it still shows where it is already chosen.',
    ),
}).strict();

const choiceOptions = (what: string) =>
  listOf(CHOICE_OPTION).describe(
    `${what} Each is {"label", "value", "description"?, "inactive"?}, or a binding like {"@path": "/people"} to such an array. An inactive option is not offered, but still shows when it is already chosen.`,
  );

export const TextFieldApi = defineInput(
  'TextField',
  C.DynamicString.describe(`${BOUND}the text typed is written there.`),
  {
    placeholder: C.DynamicString.optional().describe('Shown in the empty field, e.g. "you@example.com".'),
    type: z
      .enum(['text', 'email', 'password', 'multiline', 'tel', 'url'])
      .optional()
      .describe(
        '"text" (default), "email", "password" (hides what is typed), "multiline" (a taller box for longer text), "tel" (a phone number, written as E.164 such as "+16145550142") or "url" (a web address starting with https://, or http://). A tel, email or url field checks what is typed and shows a message when it is not one; a form is not sent while it does.',
      ),
  },
  'A box the user types text into.',
  valueSchema({
    value: {
      mode: 'readWrite',
      select: '/type',
      cases: {tel: CONTACT_CASES.phone, email: CONTACT_CASES.email, url: CONTACT_CASES.url},
      default: {type: 'string'},
    },
  }),
);

export const NumberInputApi = defineInput(
  'NumberInput',
  C.DynamicNumber.describe(
    `${BOUND}a number is written there, and null when the box is emptied. Use it for an exact number, typed or stepped.`,
  ),
  {
    min: z.number().optional().describe('The smallest allowed value.'),
    max: z.number().optional().describe('The largest allowed value.'),
    step: z.number().positive().optional().describe('How much the steppers add or take away; default 1.'),
    format: FORMAT.optional().describe(
      'How the number is shown, as everywhere: "integer", "decimal", "currency", "percent" (a fraction: 0.25 is 25%) or "compact" (edited in full, since "1.2K" cannot be typed back).',
    ),
  },
  'An exact number with plus and minus steppers.',
);

export const MoneyInputApi = defineInput(
  'MoneyInput',
  C.DynamicValue.describe(
    'Bind it to the data model, e.g. {"@path": "/price"}; the amount typed is written there as {"minorUnits", "currency"} in whole minor units ({"minorUnits": 15050, "currency": "USD"} is $150.50), and null while the box is empty or holds no amount. A check on the number binds to its minorUnits, e.g. {"@path": "/price/minorUnits"}.',
  ),
  {
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .optional()
      .describe(
        'The ISO 4217 code of the amount typed, e.g. "EUR", used while the bound value has none of its own; default the app\'s currency.',
      ),
    min: z
      .number()
      .int()
      .optional()
      .describe(
        'The smallest allowed amount, in minor units: 0 refuses a negative amount, 1000 is $10.00. Leave it out where the app has its own rules for the field.',
      ),
    max: z.number().int().optional().describe('The largest allowed amount, in minor units.'),
  },
  'An amount of money typed in its currency.',
  valueSchema({value: {mode: 'readWrite', type: {anyOf: [MONEY_SCHEMA, {type: 'null'}]}}}),
);

export const SliderApi = defineInput(
  'Slider',
  C.DynamicNumber.describe(`${BOUND}the number chosen is written there.`),
  {
    min: z.number().optional().describe('The smallest value; default 0.'),
    max: z.number().describe('The largest value.'),
    step: z.number().positive().optional().describe('How much one step moves the value; default 1.'),
    showValue: z.boolean().optional().describe('true shows the current value beside the label.'),
  },
  'A rough amount chosen by dragging along a range.',
);

const DATE_TIME_TYPE = z
  .enum(['date', 'time', 'datetime'])
  .optional()
  .describe('"date" (default), "time" or "datetime".');

/** What a DateTimeInput writes, by its type; only a date and time differs between the local and instant variants. */
const dateTimeApi = (dateTime: string, bound: string, datetimeCase: unknown) =>
  defineInput(
    'DateTimeInput',
    C.DynamicString.describe(
      `${BOUND}an ISO 8601 text is written there: "2026-12-03" for a date, "09:30" for a time, ${dateTime}.`,
    ),
    {
      type: DATE_TIME_TYPE,
      min: C.DynamicString.optional().describe(`The earliest allowed value, in the same format as the value${bound}.`),
      max: C.DynamicString.optional().describe(`The latest allowed value, in the same format as the value${bound}.`),
    },
    'A picker for a date, a time or both.',
    valueSchema({
      value: {
        mode: 'readWrite',
        select: '/type',
        cases: {date: 'date', time: 'time', datetime: datetimeCase},
        default: 'date',
      },
    }),
  );

// A date and time has no zone ("2026-12-03T09:30"), so it isn't JSON Schema's date-time format.
export const DateTimeInputApi = dateTimeApi('"2026-12-03T09:30" for both', '', {
  type: 'string',
  pattern: String.raw`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$`,
});

/** The example instant every instant description uses. */
const INSTANT_EXAMPLE = '"2026-11-30T14:30:00.000Z"';

/**
 * DateTimeInput in a catalog defined with `dateTime: "instant"`: a date and time is a UTC instant (JSON Schema's
 * date-time format), shown and typed in the provider's time zone. A date and a time of day are as in DateTimeInputApi.
 */
export const DateTimeInstantApi = dateTimeApi(
  `and for both a UTC instant such as ${INSTANT_EXAMPLE}`,
  ` (for both, an instant such as ${INSTANT_EXAMPLE})`,
  'dateTime',
);

/** The DateTimeInput guidance line in a catalog whose datetimes are instants. */
export const DATE_TIME_INSTANT_GUIDANCE = `for a date, a time, or both; a date and time is a UTC instant such as ${INSTANT_EXAMPLE}, shown in the user's time zone.`;

export const CheckboxApi = defineInput(
  'Checkbox',
  C.DynamicBoolean.describe(
    `${BOUND}true is ticked. Use it for agreeing to something or ticking an item in a form that is submitted.`,
  ),
  {},
  'A tick box for a yes or no answer.',
);

export const SwitchApi = defineInput(
  'Switch',
  C.DynamicBoolean.describe(`${BOUND}true is on. Use it for a setting that applies at once.`),
  {},
  'An on/off setting.',
);

export const PinInputApi = defineInput(
  'PinInput',
  C.DynamicString.describe(
    `${BOUND}the characters typed so far are written there as one string. Use it only for a short code, such as a one-time password.`,
  ),
  {
    length: z.number().int().min(4).max(8).optional().describe('How many characters the code has, 4 to 8; default 6.'),
    mask: z.boolean().optional().describe('true hides the characters as they are typed.'),
  },
  'A short code entered one character per box.',
);

export const RatingApi = defineInput(
  'Rating',
  C.DynamicNumber.describe(`${BOUND}the number of stars chosen is written there.`),
  {count: z.number().int().min(1).max(10).optional().describe('How many stars, 1 to 10; default 5.')},
  'A star rating.',
);

export const TagsInputApi = defineInput(
  'TagsInput',
  C.DynamicStringList.describe(
    `${BOUND}the entries are written there as an array of strings. Use it for a free-form list of short entries, when the choices are not known in advance.`,
  ),
  {
    placeholder: C.DynamicString.optional().describe('Shown in the empty box, e.g. "Add a label".'),
    max: z.number().int().min(1).optional().describe('The most entries allowed.'),
  },
  'A list of short entries the user types and confirms one at a time.',
);

export const RadioGroupApi = defineInput(
  'RadioGroup',
  C.DynamicString.describe(
    `${BOUND}the chosen option's value is written there. Use it when the user should see every choice at once.`,
  ),
  {options: options('The choices, in order.')},
  'One choice from a few, all visible.',
);

export const SelectApi = defineInput(
  'Select',
  C.DynamicString.describe(
    `${BOUND}the chosen option's value is written there. Use it for one choice from a long list (more than 6); the user can search it by typing.`,
  ),
  {
    options: choiceOptions('The choices, in order.'),
    placeholder: C.DynamicString.optional().describe('Shown while nothing is chosen, e.g. "Choose a country".'),
  },
  'One choice from a long list, in a box the user can search.',
);

export const SegmentedControlApi = defineInput(
  'SegmentedControl',
  C.DynamicString.describe(`${BOUND}the chosen option's value is written there.`),
  {options: options('2 to 5 short choices shown side by side, e.g. "Monthly" and "Yearly".')},
  'Switches between a few views or modes.',
);

export const CheckboxGroupApi = defineInput(
  'CheckboxGroup',
  C.DynamicStringList.describe(`${BOUND}the values of the ticked options are written there as an array of strings.`),
  {
    options: options('The choices, in order.'),
    variant: z
      .enum(['list', 'chips'])
      .optional()
      .describe('"list" (default) shows ticked boxes in a column; "chips" shows toggle buttons side by side.'),
  },
  'Any number of choices from a list.',
);

export const MultiSelectApi = defineInput(
  'MultiSelect',
  C.DynamicStringList.describe(
    `${BOUND}the chosen options' values are written there as an array of strings, in the order chosen.`,
  ),
  {
    options: choiceOptions('The choices, in order.'),
    placeholder: C.DynamicString.optional().describe('Shown in the search box, e.g. "Add a person".'),
    max: z.number().int().min(1).optional().describe('The most choices allowed.'),
  },
  'Several choices from a long list: the chosen ones show as chips above a box the user can search.',
);

export const FieldsetApi = {
  name: 'Fieldset',
  schema: z
    .object({
      title: C.DynamicString.describe('The heading of the group, e.g. "Shipping address".'),
      children: C.ChildList.describe('The ids of the related inputs to group, in order.'),
      description: C.DynamicString.optional().describe('One short sentence under the title that explains the group.'),
      disabled: C.DynamicBoolean.optional().describe(
        'true disables every input in the group: none can be changed or focused.',
      ),
      ...COMMON,
    })
    .strict()
    .describe('Related inputs grouped under a title.'),
};

export const FormApi = defineContainer(
  'Form',
  {
    submit: C.ComponentId.describe(
      "Id of the Button that submits the form: pressing Enter in a one-line field presses it. It must be inside the form, usually one of its actions; in an overlay, put the buttons in the form's actions, not the overlay's.",
    ),
  },
  "A form: its fields in child and its Buttons in actions. Pressing Enter in a one-line field presses the submit Button, which sends that Button's action.",
);

export const ButtonApi = {
  name: 'Button',
  schema: z
    .object({
      // action follows label: agents may call Button(label, action) positionally, so it must be the second prop.
      label: C.DynamicString.describe('What pressing it does, a short phrase, e.g. "Save".'),
      action: C.Action.optional().describe(
        'Sent when the button is pressed. Put the data it needs in its context. Leave it out unless something should be sent, as on the trigger of an overlay, which opens it by itself.',
      ),
      icon: iconNames.optional().describe('An icon name from the shared list, shown before the label.'),
      variant: z
        .enum(['solid', 'outline', 'ghost'])
        .optional()
        .describe('"solid" for the main action, "outline" (default) or "ghost" for a quiet one.'),
      tone: conditional(TONE)
        .optional()
        .describe('Colours the button; "error" for an action that deletes or cancels something. Default "neutral".'),
      size: SIZE.optional().describe('"sm", "md" (default) or "lg".'),
      disabled: C.DynamicBoolean.optional().describe('True to make the button unusable.'),
      '@checks': z
        .array(C.CheckRule)
        .optional()
        .describe(
          "Conditions that must hold before it can be pressed, e.g. a form's submit that waits for valid fields. While any fails the button is disabled and shows that check's message.",
        ),
      ...COMMON,
    })
    .strict()
    .describe('A button that sends an action when pressed.'),
};

const MENU_ITEM = z
  .object({
    label: z.string().describe('What the item does, e.g. "Duplicate order".'),
    action: C.Action.describe('Sent when the user chooses this item.'),
    icon: iconNames.optional().describe('An icon name from the shared list, shown before the label.'),
    tone: TONE.optional().describe('"error" colours an item that deletes or cancels something. A single tone word.'),
  })
  .strict();

export const MenuApi = {
  name: 'Menu',
  schema: z
    .object({
      label: C.DynamicString.describe('The text of the button that opens the menu, e.g. "Actions".'),
      items: listOf(MENU_ITEM).describe(
        'The actions, 8 or fewer, in order, each {"label", "action", "icon"?, "tone"?}, or a binding like {"@path": "/actions"} to such an array.',
      ),
      ...COMMON,
    })
    .strict()
    .describe('Several actions behind one button.'),
};

export const INPUTS_APIS: ComponentApi[] = [
  TextFieldApi,
  NumberInputApi,
  MoneyInputApi,
  SliderApi,
  DateTimeInputApi,
  CheckboxApi,
  SwitchApi,
  PinInputApi,
  RatingApi,
  TagsInputApi,
  RadioGroupApi,
  SelectApi,
  SegmentedControlApi,
  CheckboxGroupApi,
  MultiSelectApi,
  FieldsetApi,
  FormApi,
  ButtonApi,
  MenuApi,
];

/** What holds for the whole family. It names no component, so excluding one leaves nothing that points at it. */
export const INPUTS_INTRO =
  "Inputs: every input binds its value to the data model and writes it on each change, so leave an input's action out and send the form with a button whose action context reads the bound paths. Give an input an action only when each change should reach you at once; it is sent right after the write. Choose an input by the answer it takes.";

/** One line per component, dropped with it when it is excluded. A line names no other component. */
export const INPUTS_GUIDANCE: Record<string, string> = {
  TextField: 'for text, on one line or several.',
  NumberInput: 'for an exact number.',
  MoneyInput: 'for an amount of money.',
  Slider: 'for a rough amount on a scale.',
  DateTimeInput: 'for a date, a time, or both.',
  Checkbox: 'for agreeing to one thing.',
  Switch: 'for turning a setting on or off.',
  PinInput: 'for a short code.',
  Rating: 'for stars.',
  TagsInput: 'for free-form entries.',
  RadioGroup: 'for one of a few choices, all shown.',
  Select: 'for one of many choices.',
  SegmentedControl: 'for a view or mode.',
  CheckboxGroup: 'for several of a few choices.',
  MultiSelect: 'for several of many choices.',
  Fieldset: 'groups related inputs under a title.',
  Form: 'holds the fields of something the user submits, with its buttons in actions and the main one named as submit, so Enter in a field submits it.',
  Button: 'sends its action; use one or two for separate actions on a thing.',
  Menu: 'several actions on one thing, behind one button.',
};

/** The props that name child components; a template's componentId and a section's child are found by the same keys. */
const REF_KEYS = new Set(['child', 'children', 'actions', 'trigger', 'componentId']);

/** The component ids `value` names, read under `key`. */
function refsOf(value: unknown, key?: string): string[] {
  if (typeof value === 'string') return key !== undefined && REF_KEYS.has(key) ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(v => refsOf(v, key));
  if (value != null && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => refsOf(v, k));
  return [];
}

/** Every component id under `from`: its child and actions, and theirs in turn. */
function inside(from: A2uiComponent, byId: Map<string, A2uiComponent>): Set<string> {
  const seen = new Set<string>();
  const queue = refsOf({child: from.child, actions: from.actions});
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
    const next = byId.get(id);
    if (seen.has(id) || next === undefined) continue;
    seen.add(id);
    queue.push(...refsOf(next)); // its id and type are not under a reference key, so only what it names is read
  }
  return seen;
}

/** Checks that every Form's submit names a Button inside the Form, where Enter in its fields can press it. */
export const validateInputs: Validator = (components: A2uiComponent[]) => {
  const byId = new Map(components.map(c => [c.id, c]));
  return components.flatMap(c => {
    if (c.component !== 'Form' || typeof c.submit !== 'string') return [];
    const target = byId.get(c.submit);
    if (target === undefined)
      return [
        `Form "${c.id}" submits with "${c.submit}", but there is no component with that id (name the id of one of its Buttons)`,
      ];
    if (target.component !== 'Button')
      return [`Form "${c.id}" submits with "${c.submit}", which is a ${target.component}, not a Button`];
    if (!inside(c, byId).has(c.submit))
      return [
        `Form "${c.id}" submits with "${c.submit}", which is not inside it: put that Button in the Form's actions (a Dialog's own actions are outside its Form)`,
      ];
    return [];
  });
};
