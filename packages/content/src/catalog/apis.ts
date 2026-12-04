import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';

// What an agent may put on a screen. Only Zod schemas live here (no React), so an agent server can import this entry
// point. The `.describe()` text is the model's documentation: it ends up in the prompt.

const SIZE = z.enum(['sm', 'md', 'lg']);

export const AvatarApi = {
  name: 'Avatar',
  schema: z
    .object({
      name: C.DynamicString.describe('Who or what this is, e.g. "Maria Lopez" or "Acme Shipping". Its initials show when there is no image.'),
      src: C.DynamicString.optional().describe('Image URL for a photo or logo. Leave it out to show initials. Use Image instead for a picture that is content, not an identity.'),
      size: SIZE.optional().describe('"sm", "md" (default) or "lg".'),
    })
    .strict(),
};

export const BlockquoteApi = {
  name: 'Blockquote',
  schema: z
    .object({
      text: C.DynamicString.describe('The quoted words, one to three sentences. Use Text for your own prose; use this only for words someone else said or wrote.'),
      cite: C.DynamicString.optional().describe('Who said it or where it comes from, e.g. "Maria Lopez, customer review".'),
    })
    .strict(),
};

export const CodeBlockApi = {
  name: 'CodeBlock',
  schema: z
    .object({
      code: C.DynamicString.describe('Preformatted text shown exactly as written in a monospace font: code, a command or a configuration file. 60 lines or fewer. It has a copy button. Use Text for ordinary prose.'),
      language: z.string().optional().describe('A label such as "json" or "bash", shown above the code. There is no syntax highlighting.'),
      title: z.string().optional().describe('A short heading, such as a file name: "settings.json".'),
    })
    .strict(),
};

export const LinkApi = {
  name: 'Link',
  schema: z
    .object({
      text: C.DynamicString.describe('What the link says, a few words, e.g. "Track this order".'),
      url: C.DynamicString.describe(
        'An absolute http, https or mailto address. An http or https link opens in a new tab. Any other kind of address is shown as plain text, not a link. To move around inside the app, use a Button with an action instead.',
      ),
    })
    .strict(),
};

export const DataListApi = {
  name: 'DataList',
  schema: z
    .object({
      items: C.DynamicValue.describe(
        'Facts about one thing as an array of {"label": "Status", "value": "Shipped"} objects, or a binding like {"@path": "/order/fields"} to such an array in the data model. Values are shown as text. 12 items or fewer. Use a table for many records of the same shape.',
      ),
      orientation: z.enum(['horizontal', 'vertical']).optional().describe('"horizontal" (default) puts each label beside its value; "vertical" stacks them.'),
    })
    .strict(),
};

export const QrCodeApi = {
  name: 'QrCode',
  schema: z
    .object({
      value: C.DynamicString.describe('What the code holds: a URL or short text, 300 characters or fewer. A phone camera scans it. Use Image for any other picture.'),
      size: SIZE.optional().describe('"sm", "md" (default) or "lg".'),
    })
    .strict(),
};
