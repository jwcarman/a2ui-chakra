import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';

// What an agent may put on a screen. Only Zod schemas live here (no React), so an agent server can import this entry
// point. The `.describe()` text is the model's documentation: it ends up in the prompt.

const FORMAT = z.enum(['int', 'currency', 'pct', 'decimal1']);

export const StatApi = {
  name: 'Stat',
  schema: z
    .object({
      label: C.DynamicString.describe('Short caption above the value, e.g. "Revenue, last 30 days".'),
      value: C.DynamicString.describe(
        'SHORT headline, 16 characters max, already formatted: "$412,300", "8.4%", "6.1 days". Never a sentence. May be bound with {"@path": "/some/path"} to a data-model string.',
      ),
      detail: C.DynamicString.optional().describe('Supporting line, e.g. "up 12% vs the prior 30 days".'),
      tone: z
        .enum(['neutral', 'good', 'warning', 'bad'])
        .optional()
        .describe('Colors the value. "bad" for a worsening metric, "good" for an improving one, else omit.'),
      change: C.DynamicString.optional().describe(
        'A short comparison with its own figure, shown with an arrow under the value: "vs $1.11M in 2025", "+12.4% vs 2024". Never a single word like "up", and do not repeat the value. Set trend with it.',
      ),
      trend: z
        .enum(['up', 'down', 'flat'])
        .optional()
        .describe('Arrow direction for change. Its color follows tone: up with tone "good" is green, down with tone "bad" is red.'),
    })
    .strict(),
};

export const InsightApi = {
  name: 'Insight',
  schema: z
    .object({
      title: C.DynamicString.describe('The one finding about the data shown, or a caution about it, one sentence.'),
      text: C.DynamicString.optional().describe('One or two supporting sentences, e.g. why a comparison is not like-for-like.'),
      tone: z
        .enum(['info', 'good', 'warning', 'bad'])
        .optional()
        .describe('"warning" for a caveat, "bad" for a worsening result, "good" for an improving one, else "info".'),
    })
    .strict(),
};

export const DataTableApi = {
  name: 'DataTable',
  schema: z
    .object({
      caption: C.DynamicString.optional().describe('Title shown above the table.'),
      columns: z
        .array(
          z
            .object({
              key: z.string().describe('Key into each row object.'),
              label: z.string().describe('Column heading.'),
              align: z.enum(['left', 'right']).optional().describe('Use "right" for numbers.'),
              format: FORMAT.optional().describe(
                'Display format for numeric cells: int (1,234), currency ($1,234), pct (fraction 0.08 -> 8.0%), decimal1 (6.1).',
              ),
            })
            .strict(),
        )
        .describe('Column definitions, in display order.'),
      rows: C.DynamicValue.describe(
        'A binding like {"@path": "/rows"} to an array of objects in the data model, keyed by column key. 15 rows or fewer.',
      ),
      highlightRow: z.number().optional().describe('Zero-based index of the row to emphasise.'),
    })
    .strict(),
};
