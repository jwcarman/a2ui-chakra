<!-- Generated from the catalog by scripts/docs-components.ts; edit the catalog or that script, not this page. -->

# Text

Components that show content: headings and paragraphs, links and quotes, code, pictures, icons, media players and labelled facts.

!!! note "On every component"
    Every component also takes `visible` and `weight`:

    - `visible` (boolean or binding): false leaves the component off the screen, with everything inside it. Bind it to show the component only while the data says so; see [Getting Started](../guides/getting-started.md#showing-a-component-only-when-the-data-says-so).
    - `weight` (number): inside a Row or Column, a child with a weight grows by that factor.

## Heading

A heading that titles a section or a whole surface.

**When to use it:** titles a section.

| Property | Type | Description |
| --- | --- | --- |
| `text` (required) | string (bindable) | The heading words, a short phrase. |
| `level` | 1 or 2 or 3 | 1 (largest, one per surface), 2 (default) or 3 (smallest). |

[Live example](../../gallery/#/Heading){ .md-button }

## Text

A paragraph or line of text.

**When to use it:** prose; Markdown works.

| Property | Type | Description |
| --- | --- | --- |
| `text` (required) | string (bindable) | The text to show. Simple Markdown works: bold, italics, lists and inline code. |
| `size` | "sm", "md", "lg" | "sm" for fine print, "md" (default) or "lg" for emphasis. |
| `tone` | "neutral", "info", "success", "warning", "error" or object[] | Colours the text; default "neutral". |

[Live example](../../gallery/#/Text){ .md-button }

## Link

A pointer to an external page.

**When to use it:** only for an external page; to move around inside the app, send an action from a button instead.

| Property | Type | Description |
| --- | --- | --- |
| `text` (required) | string (bindable) | What the link says, a few words, e.g. "Track this order". |
| `url` (required) | string (bindable) | An absolute http, https or mailto address. An http or https link opens in a new tab. Any other kind of address is shown as plain text, not a link. To move around inside the app, use a Button with an action instead. |

[Live example](../../gallery/#/Link){ .md-button }

## Blockquote

Words someone else said or wrote, with an optional attribution.

**When to use it:** words someone else said.

| Property | Type | Description |
| --- | --- | --- |
| `text` (required) | string (bindable) | The quoted words, one to three sentences, someone else's, not your own prose. |
| `source` | string (bindable) | Who said it or where it comes from, e.g. "Maria Lopez, customer review". |

[Live example](../../gallery/#/Blockquote){ .md-button }

## CodeBlock

Code, a command or a configuration file, kept exactly as written, with a copy button.

**When to use it:** code or commands kept exactly as written.

| Property | Type | Description |
| --- | --- | --- |
| `code` (required) | string (bindable) | Preformatted text shown exactly as written in a monospace font: code, a command or a configuration file. 60 lines or fewer. |
| `language` | string (bindable) | A label such as "json" or "bash", shown above the code. There is no syntax highlighting. |
| `title` | string (bindable) | A short heading, such as a file name: "settings.json". |

[Live example](../../gallery/#/CodeBlock){ .md-button }

## Image

A picture that is content, not a person's or organisation's small round picture.

**When to use it:** a picture that is content.

| Property | Type | Description |
| --- | --- | --- |
| `url` (required) | string (bindable) | The address of the image. |
| `alt` (required) | string (bindable) | What the image shows, for people who cannot see it. |
| `fit` | "contain", "cover", "fill", "none", "scaleDown" | How the image fills its box (default "fill"). |
| `size` | "sm", "md", "lg" | The box the image fills: "sm", "md" (default) or "lg". |

[Live example](../../gallery/#/Image){ .md-button }

## Avatar

A person or organisation, as a picture or initials.

**When to use it:** a person or organisation.

| Property | Type | Description |
| --- | --- | --- |
| `name` (required) | string (bindable) | Who or what this is, e.g. "Maria Lopez" or "Acme Shipping". Its initials show when there is no image. |
| `url` | string (bindable) | The address of a photo or logo. Leave it out to show initials. |
| `size` | "sm", "md", "lg" | "sm", "md" (default) or "lg". |

[Live example](../../gallery/#/Avatar){ .md-button }

## Icon

A small symbol.

**When to use it:** a small symbol from the shared icon list.

| Property | Type | Description |
| --- | --- | --- |
| `name` (required) | one of 59 names (bindable) | An icon name from the shared list, e.g. "star", or a binding to one. |
| `size` | "sm", "md", "lg" | "sm", "md" (default) or "lg". |
| `tone` | "neutral", "info", "success", "warning", "error" or object[] | Colours the icon; default "neutral". |

[Live example](../../gallery/#/Icon){ .md-button }

## QrCode

A scannable code for a URL or short text.

**When to use it:** something a phone should scan.

| Property | Type | Description |
| --- | --- | --- |
| `value` (required) | string (bindable) | What the code holds: a URL or short text, 300 characters or fewer. A phone camera scans it. |
| `size` | "sm", "md", "lg" | "sm", "md" (default) or "lg". |

[Live example](../../gallery/#/QrCode){ .md-button }

## Video

A video player with controls.

**When to use it:** a video to play.

| Property | Type | Description |
| --- | --- | --- |
| `url` (required) | string (bindable) | The address of the video. |
| `poster` | string (bindable) | The address of an image shown before the video plays. |

[Live example](../../gallery/#/Video){ .md-button }

## Audio

An audio player with controls.

**When to use it:** a sound recording to play.

| Property | Type | Description |
| --- | --- | --- |
| `url` (required) | string (bindable) | The address of the audio. |
| `title` | string (bindable) | A short name shown above the player, e.g. "Team call, Tuesday". |

[Live example](../../gallery/#/Audio){ .md-button }

## DataList

Labelled facts about one thing, each a label and its value.

**When to use it:** the labelled facts of one thing (status, date, total); many records belong in a table.

| Property | Type | Description |
| --- | --- | --- |
| `items` (required) | object[] (bindable) | Facts about one thing as an array of {"label": "Status", "value": "Shipped"} objects, or a binding like {"@path": "/order/fields"} to such an array. 12 or fewer. Use a table for many records of the same shape. |
| `orientation` | "horizontal", "vertical" | "horizontal" (default) puts each label beside its value; "vertical" stacks them. |

[Live example](../../gallery/#/DataList){ .md-button }
