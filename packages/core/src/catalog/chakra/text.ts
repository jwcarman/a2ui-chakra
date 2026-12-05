import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {IconApi as BasicIconApi} from '@a2ui/web_core/catalogs/basic/v1';
import {rowsAt} from '../define';
import type {A2uiComponent, ComponentApi, Validator} from '../define';
import {
  COMMON,
  CONTACT_CASES,
  CURRENCY_OR_MONEY,
  MONEY_SCHEMA,
  NUMBER_CASES,
  ORIENTATION,
  SHAPE_CASES,
  SIZE,
  TEMPORAL_CASES,
  TONE,
  VALUE_FORMAT,
  VALUE_OPTIONS,
  conditional,
  isZod,
  listOf,
  misplacedOptions,
  valueSchema,
} from './rules';

// The text and media family: words, pictures and facts. Only Zod schemas live here (no React).

/**
 * The shared icon names: the enum half of the basic catalog's Icon `name`. Throws a clear message when the basic
 * schema no longer has that shape, instead of failing later on a bad cast.
 */
export function iconNamesFrom(schema: unknown): z.ZodEnum<[string, ...string[]]> {
  const name = isZod(schema, 'ZodObject') ? (schema.shape as Record<string, unknown>).name : undefined;
  const first = isZod(name, 'ZodUnion') ? (name.options as unknown[])[0] : name;
  if (!isZod(first, 'ZodEnum'))
    throw new Error(
      'The basic catalog Icon schema changed: expected "name" to be an enum of icon names (or a union starting with one)',
    );
  return first as z.ZodEnum<[string, ...string[]]>;
}

export const iconNames = iconNamesFrom(BasicIconApi.schema);

export const HeadingApi = {
  name: 'Heading',
  schema: z
    .object({
      text: C.DynamicString.describe('The heading words, a short phrase.'),
      level: z
        .union([z.literal(1), z.literal(2), z.literal(3)])
        .optional()
        .describe('1 (largest, one per surface), 2 (default) or 3 (smallest).'),
      ...COMMON,
    })
    .strict()
    .describe('A heading that titles a section or a whole surface.'),
};

export const TextApi = {
  name: 'Text',
  schema: z
    .object({
      text: C.DynamicString.describe('The text to show. Simple Markdown works: bold, italics, lists and inline code.'),
      size: SIZE.optional().describe('"sm" for fine print, "md" (default) or "lg" for emphasis.'),
      tone: conditional(TONE).optional().describe('Colours the text; default "neutral".'),
      ...COMMON,
    })
    .strict()
    .describe('A paragraph or line of text.'),
};

export const LinkApi = {
  name: 'Link',
  schema: z
    .object({
      text: C.DynamicString.describe('What the link says, a few words, e.g. "Track this order".'),
      url: C.DynamicString.describe(
        'An absolute http, https or mailto address. An http or https link opens in a new tab. Any other kind of address is shown as plain text, not a link. To move around inside the app, use a Button with an action instead.',
      ),
      ...COMMON,
    })
    .strict()
    .describe('A pointer to an external page.'),
};

export const BlockquoteApi = {
  name: 'Blockquote',
  schema: z
    .object({
      text: C.DynamicString.describe("The quoted words, one to three sentences, someone else's, not your own prose."),
      source: C.DynamicString.optional().describe(
        'Who said it or where it comes from, e.g. "Maria Lopez, customer review".',
      ),
      ...COMMON,
    })
    .strict()
    .describe('Words someone else said or wrote, with an optional attribution.'),
};

export const CodeBlockApi = {
  name: 'CodeBlock',
  schema: z
    .object({
      code: C.DynamicString.describe(
        'Preformatted text shown exactly as written in a monospace font: code, a command or a configuration file. 60 lines or fewer.',
      ),
      language: C.DynamicString.optional().describe(
        'A label such as "json" or "bash", shown above the code. There is no syntax highlighting.',
      ),
      title: C.DynamicString.optional().describe('A short heading, such as a file name: "settings.json".'),
      ...COMMON,
    })
    .strict()
    .describe('Code, a command or a configuration file, kept exactly as written, with a copy button.'),
};

export const ImageApi = {
  name: 'Image',
  schema: z
    .object({
      url: C.DynamicString.describe('The address of the image.'),
      alt: C.DynamicString.describe('What the image shows, for people who cannot see it.'),
      fit: z
        .enum(['contain', 'cover', 'fill', 'none', 'scaleDown'])
        .optional()
        .describe('How the image fills its box (default "fill").'),
      size: SIZE.optional().describe('The box the image fills: "sm", "md" (default) or "lg".'),
      ...COMMON,
    })
    .strict()
    .describe("A picture that is content, not a person's or organisation's small round picture."),
};

export const AvatarApi = {
  name: 'Avatar',
  schema: z
    .object({
      name: C.DynamicString.describe(
        'Who or what this is, e.g. "Maria Lopez" or "Acme Shipping". Its initials show when there is no image.',
      ),
      url: C.DynamicString.optional().describe('The address of a photo or logo. Leave it out to show initials.'),
      size: SIZE.optional().describe('"sm", "md" (default) or "lg".'),
      ...COMMON,
    })
    .strict()
    .describe('A person or organisation, as a picture or initials.'),
};

export const IconApi = {
  name: 'Icon',
  schema: z
    .object({
      name: z
        .union([iconNames, C.DataBinding])
        .describe('An icon name from the shared list, e.g. "star", or a binding to one.'),
      size: SIZE.optional().describe('"sm", "md" (default) or "lg".'),
      tone: conditional(TONE).optional().describe('Colours the icon; default "neutral".'),
      ...COMMON,
    })
    .strict()
    .describe('A small symbol.'),
};

export const QrCodeApi = {
  name: 'QrCode',
  schema: z
    .object({
      value: C.DynamicString.describe(
        'What the code holds: a URL or short text, 300 characters or fewer. A phone camera scans it.',
      ),
      size: SIZE.optional().describe('"sm", "md" (default) or "lg".'),
      ...COMMON,
    })
    .strict()
    .describe('A scannable code for a URL or short text.'),
};

export const VideoApi = {
  name: 'Video',
  schema: z
    .object({
      url: C.DynamicString.describe('The address of the video.'),
      poster: C.DynamicString.optional().describe('The address of an image shown before the video plays.'),
      ...COMMON,
    })
    .strict()
    .describe('A video player with controls.'),
};

export const AudioApi = {
  name: 'Audio',
  schema: z
    .object({
      url: C.DynamicString.describe('The address of the audio.'),
      title: C.DynamicString.optional().describe('A short name shown above the player, e.g. "Team call, Tuesday".'),
      ...COMMON,
    })
    .strict()
    .describe('An audio player with controls.'),
};

const FACT = z
  .object({
    label: z.string().describe('What the fact is, e.g. "Status".'),
    value: z
      .union([C.DynamicString, C.DynamicNumber, C.DynamicBoolean])
      .describe(
        'The fact, e.g. "Shipped", or a binding like {"@path": "/order/total"} to it in the data model. Shown as text unless format says otherwise.',
      ),
    format: VALUE_FORMAT.optional().describe(
      `How to show the value: integer, decimal, currency, percent or compact read a number; money reads an amount; phone (an E.164 number such as "+16145550142"), email and url (http or https) read text and show links; date ("2026-11-30" or an instant), dateTime (an instant or "2026-11-30T09:30") and time ("16:30") read text; badge shows the value as a coloured label (see tones and labels); list reads an array bound with {"@path": "/..."} and joins it with commas; boolean shows Yes or No. ${CURRENCY_OR_MONEY} Leave it out to show the value as text.`,
    ),
    ...VALUE_OPTIONS,
  })
  .strict();

export const DataListApi = {
  name: 'DataList',
  schema: z
    .object({
      items: listOf(FACT).describe(
        'Facts about one thing as an array of {"label": "Status", "value": "Shipped"} objects, or a binding like {"@path": "/order/fields"} to such an array. 12 or fewer. Use a table for many records of the same shape.',
      ),
      orientation: ORIENTATION.optional().describe(
        '"horizontal" (default) puts each label beside its value; "vertical" stacks them.',
      ),
      ...COMMON,
    })
    .strict()
    .describe('Labelled facts about one thing, each a label and its value.'),
  // Each item's bound value holds what that item's own format reads: a number, money, or a phone, email or url string.
  metadata: valueSchema({
    '/items/*/value': {
      select: '/items/*/format',
      cases: {...NUMBER_CASES, money: MONEY_SCHEMA, ...CONTACT_CASES, ...TEMPORAL_CASES, ...SHAPE_CASES},
      default: {type: ['string', 'number', 'boolean']},
    },
  }),
};

export const TEXT_APIS: ComponentApi[] = [
  HeadingApi,
  TextApi,
  LinkApi,
  BlockquoteApi,
  CodeBlockApi,
  ImageApi,
  AvatarApi,
  IconApi,
  QrCodeApi,
  VideoApi,
  AudioApi,
  DataListApi,
];

/** What holds for the whole family. It names no component, so excluding one leaves nothing that points at it. */
export const TEXT_INTRO = 'Content and media: put content in these rather than describing it.';

/** One line per component, dropped with it when it is excluded. A line names no other component. */
export const TEXT_GUIDANCE: Record<string, string> = {
  Heading: 'titles a section.',
  Text: 'prose; Markdown works.',
  Link: 'only for an external page; to move around inside the app, send an action from a button instead.',
  Blockquote: 'words someone else said.',
  CodeBlock: 'code or commands kept exactly as written.',
  Image: 'a picture that is content.',
  Avatar: 'a person or organisation.',
  Icon: 'a small symbol from the shared icon list.',
  QrCode: 'something a phone should scan.',
  Video: 'a video to play.',
  Audio: 'a sound recording to play.',
  DataList: 'the labelled facts of one thing (status, date, total); many records belong in a table.',
};

const isObject = (v: unknown): v is Record<string, unknown> => v != null && typeof v === 'object';
// A fact needs a label; an empty value is allowed, since the view leaves such a fact out or shows its emptyText.
const isFact = (v: unknown): boolean => isObject(v) && typeof v.label === 'string' && v.label !== '';

/** Reports a literal item whose tones or labels go with a format other than its own. A bound list is not read here. */
const misplacedItemOptions = (list: A2uiComponent): string[] =>
  (Array.isArray(list.items) ? (list.items as unknown[]) : []).flatMap(item =>
    isObject(item) && typeof item.label === 'string'
      ? misplacedOptions(`DataList "${list.id}" item ${item.label}`, item)
      : [],
  );

/** Checks that every DataList bound to a path finds an array of {label, value} there, and that no item's tones or labels are misplaced. */
export const validateText: Validator = (components: A2uiComponent[], dataModel: unknown) => {
  const out: string[] = [];
  for (const c of components) {
    if (c.component !== 'DataList') continue;
    out.push(...misplacedItemOptions(c));
    const ref = isObject(c.items) ? c.items['@path'] : undefined;
    if (typeof ref !== 'string' || !ref) continue;
    const name = `DataList "${c.id}" reads ${ref}`;
    const items = rowsAt(dataModel, ref);
    if (!Array.isArray(items))
      out.push(`${name}, but there is no array there (put an array of {label, value} objects at that path)`);
    else if (!items.every(isFact))
      out.push(`${name}, but not every item has a label (each item must be {label, value})`);
  }
  return out;
};
