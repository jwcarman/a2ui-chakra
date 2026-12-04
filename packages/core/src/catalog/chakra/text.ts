import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {IconApi as BasicIconApi} from '@a2ui/web_core/catalogs/basic/v1';
import {rowsAt} from '../define';
import type {A2uiComponent, ComponentApi, Validator} from '../define';
import {COMMON, ORIENTATION, SIZE, TONE, listOf} from './rules';

// The text and media family: words, pictures and facts. Only Zod schemas live here (no React).

/**
 * The shared icon names: the enum half of the basic catalog's Icon `name`. Throws a clear message when the basic
 * schema no longer has that shape, instead of failing later on a bad cast.
 */
export function iconNamesFrom(schema: unknown): z.ZodEnum<[string, ...string[]]> {
  const name = schema instanceof z.ZodObject ? (schema.shape as Record<string, unknown>).name : undefined;
  const first = name instanceof z.ZodUnion ? (name.options as unknown[])[0] : name;
  if (!(first instanceof z.ZodEnum)) throw new Error('The basic catalog Icon schema changed: expected "name" to be an enum of icon names (or a union starting with one)');
  return first as z.ZodEnum<[string, ...string[]]>;
}

export const iconNames = iconNamesFrom(BasicIconApi.schema);

export const HeadingApi: ComponentApi = {
  name: 'Heading',
  schema: z
    .object({
      ...COMMON,
      text: C.DynamicString.describe('The heading words, a short phrase.'),
      level: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional().describe('1 (largest, one per surface), 2 (default) or 3 (smallest).'),
    })
    .strict()
    .describe('A heading that titles a section or a whole surface.'),
};

export const TextApi: ComponentApi = {
  name: 'Text',
  schema: z
    .object({
      ...COMMON,
      text: C.DynamicString.describe('The text to show. Simple Markdown works: bold, italics, lists and inline code.'),
      size: SIZE.optional().describe('"sm" for fine print, "md" (default) or "lg" for emphasis.'),
      tone: TONE.optional().describe('Colours the text; default "neutral".'),
    })
    .strict()
    .describe('A paragraph or line of text.'),
};

export const LinkApi: ComponentApi = {
  name: 'Link',
  schema: z
    .object({
      ...COMMON,
      text: C.DynamicString.describe('What the link says, a few words, e.g. "Track this order".'),
      url: C.DynamicString.describe(
        'An absolute http, https or mailto address. An http or https link opens in a new tab. Any other kind of address is shown as plain text, not a link. To move around inside the app, use a Button with an action instead.',
      ),
    })
    .strict()
    .describe('A pointer to an external page.'),
};

export const BlockquoteApi: ComponentApi = {
  name: 'Blockquote',
  schema: z
    .object({
      ...COMMON,
      text: C.DynamicString.describe('The quoted words, one to three sentences. Use Text for your own prose.'),
      source: C.DynamicString.optional().describe('Who said it or where it comes from, e.g. "Maria Lopez, customer review".'),
    })
    .strict()
    .describe('Words someone else said or wrote, with an optional attribution.'),
};

export const CodeBlockApi: ComponentApi = {
  name: 'CodeBlock',
  schema: z
    .object({
      ...COMMON,
      code: C.DynamicString.describe('Preformatted text shown exactly as written in a monospace font: code, a command or a configuration file. 60 lines or fewer.'),
      language: C.DynamicString.optional().describe('A label such as "json" or "bash", shown above the code. There is no syntax highlighting.'),
      title: C.DynamicString.optional().describe('A short heading, such as a file name: "settings.json".'),
    })
    .strict()
    .describe('Code, a command or a configuration file, kept exactly as written, with a copy button.'),
};

export const ImageApi: ComponentApi = {
  name: 'Image',
  schema: z
    .object({
      ...COMMON,
      url: C.DynamicString.describe('The address of the image.'),
      alt: C.DynamicString.describe('What the image shows, for people who cannot see it.'),
      fit: z.enum(['contain', 'cover', 'fill', 'none', 'scaleDown']).optional().describe('How the image fills its box (default "fill").'),
      size: SIZE.optional().describe('The box the image fills: "sm", "md" (default) or "lg".'),
    })
    .strict()
    .describe('A picture that is content. Use Avatar for a person or organisation.'),
};

export const AvatarApi: ComponentApi = {
  name: 'Avatar',
  schema: z
    .object({
      ...COMMON,
      name: C.DynamicString.describe('Who or what this is, e.g. "Maria Lopez" or "Acme Shipping". Its initials show when there is no image.'),
      url: C.DynamicString.optional().describe('The address of a photo or logo. Leave it out to show initials.'),
      size: SIZE.optional().describe('"sm", "md" (default) or "lg".'),
    })
    .strict()
    .describe('A person or organisation, as a picture or initials.'),
};

export const IconApi: ComponentApi = {
  name: 'Icon',
  schema: z
    .object({
      ...COMMON,
      name: z.union([iconNames, C.DataBinding]).describe('An icon name from the shared list, e.g. "star", or a binding to one.'),
      size: SIZE.optional().describe('"sm", "md" (default) or "lg".'),
      tone: TONE.optional().describe('Colours the icon; default "neutral".'),
    })
    .strict()
    .describe('A small symbol.'),
};

export const QrCodeApi: ComponentApi = {
  name: 'QrCode',
  schema: z
    .object({
      ...COMMON,
      value: C.DynamicString.describe('What the code holds: a URL or short text, 300 characters or fewer. A phone camera scans it.'),
      size: SIZE.optional().describe('"sm", "md" (default) or "lg".'),
    })
    .strict()
    .describe('A scannable code for a URL or short text.'),
};

export const VideoApi: ComponentApi = {
  name: 'Video',
  schema: z
    .object({
      ...COMMON,
      url: C.DynamicString.describe('The address of the video.'),
      poster: C.DynamicString.optional().describe('The address of an image shown before the video plays.'),
    })
    .strict()
    .describe('A video player with controls.'),
};

export const AudioApi: ComponentApi = {
  name: 'Audio',
  schema: z
    .object({
      ...COMMON,
      url: C.DynamicString.describe('The address of the audio.'),
      title: C.DynamicString.optional().describe('A short name shown above the player, e.g. "Team call, Tuesday".'),
    })
    .strict()
    .describe('An audio player with controls.'),
};

const FACT = z
  .object({
    label: z.string().describe('What the fact is, e.g. "Status".'),
    value: z.union([z.string(), z.number(), z.boolean()]).describe('The fact, e.g. "Shipped". Shown as text.'),
  })
  .strict();

export const DataListApi: ComponentApi = {
  name: 'DataList',
  schema: z
    .object({
      ...COMMON,
      items: listOf(FACT).describe(
        'Facts about one thing as an array of {"label": "Status", "value": "Shipped"} objects, or a binding like {"@path": "/order/fields"} to such an array. 12 or fewer. Use a table for many records of the same shape.',
      ),
      orientation: ORIENTATION.optional().describe('"horizontal" (default) puts each label beside its value; "vertical" stacks them.'),
    })
    .strict()
    .describe('Labelled facts about one thing, instead of several lines of Text.'),
};

export const TEXT_APIS: ComponentApi[] = [HeadingApi, TextApi, LinkApi, BlockquoteApi, CodeBlockApi, ImageApi, AvatarApi, IconApi, QrCodeApi, VideoApi, AudioApi, DataListApi];

export const TEXT_INSTRUCTIONS =
  'Text and media: use Heading to title a section and Text for prose (Markdown works). Use Link only for an external page; to move around inside the app use a Button with an action. ' +
  'Use Blockquote for words someone else said, CodeBlock for code or commands kept exactly as written, Image for a picture that is content and Avatar for a person or organisation. ' +
  'Use DataList for the labelled facts of one thing (status, date, total) and a table for many records. QrCode holds something a phone should scan. Icon, Video and Audio are what their names say.';

const isObject = (v: unknown): v is Record<string, unknown> => v != null && typeof v === 'object';
const isFact = (v: unknown): boolean => isObject(v) && typeof v.label === 'string' && v.label !== '' && v.value != null;

/** Checks that every DataList bound to a path finds an array of {label, value} there. */
export const validateText: Validator = (components: A2uiComponent[], dataModel: unknown) => {
  const out: string[] = [];
  for (const c of components) {
    if (c.component !== 'DataList') continue;
    const ref = isObject(c.items) ? c.items['@path'] : undefined;
    if (typeof ref !== 'string' || !ref) continue;
    const name = `DataList "${c.id}" reads ${ref}`;
    const items = rowsAt(dataModel, ref);
    if (!Array.isArray(items)) out.push(`${name}, but there is no array there (put an array of {label, value} objects at that path)`);
    else if (!items.every(isFact)) out.push(`${name}, but not every item has both a label and a value (each item must be {label, value})`);
  }
  return out;
};
