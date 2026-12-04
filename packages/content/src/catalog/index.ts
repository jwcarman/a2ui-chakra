import type {Collection} from '@jwcarman/a2ui-chakra/catalog';
import {AvatarApi, BlockquoteApi, CodeBlockApi, DataListApi, LinkApi, QrCodeApi} from './apis';
import {validate} from './validate';

export {AvatarApi, BlockquoteApi, CodeBlockApi, DataListApi, LinkApi, QrCodeApi} from './apis';

const INSTRUCTIONS = `Use the content components when plain Text, Image or Button does not say it as well:
- Avatar: a person or organisation, with initials when there is no picture. Use Image for pictures that are content.
- Blockquote: words someone else said or wrote, with who said them.
- CodeBlock: code, a command or a configuration file, kept exactly as written, with a copy button.
- Link: a pointer to an external page (http, https or mailto only). For moving around inside the app, use a Button with an action.
- DataList: the labelled facts of ONE thing (an order's status, date and total) instead of several Text lines. Many records of the same shape belong in a table.
- QrCode: something a phone should scan, such as a URL or a short code.`;

/** Avatar, Blockquote, CodeBlock, Link, DataList and QrCode, with guidance for the agent and a check on bound DataList items. */
export const content: Collection = {
  name: 'content',
  apis: [AvatarApi, BlockquoteApi, CodeBlockApi, LinkApi, DataListApi, QrCodeApi],
  instructions: INSTRUCTIONS,
  validate,
};
