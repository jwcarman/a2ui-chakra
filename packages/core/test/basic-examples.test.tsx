import {afterEach, describe, expect, it, vi} from 'vitest';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {act, cleanup, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {renderMessages} from '../src/testing';

// The official A2UI v1.0 basic catalog examples (see fixtures/a2ui-basic-v1/README.md), rendered through
// createBasicCatalog(): each must render cleanly, and its buttons and text fields must behave as written.

type Component = {id: string; component: string; [prop: string]: unknown};
type Message = {createSurface?: {surfaceId: string}; updateComponents?: {surfaceId: string; components: Component[]}};
type Example = {file: string; name: string; messages: Message[]};

const DIR = join(__dirname, 'fixtures/a2ui-basic-v1');
const EXAMPLES: Example[] = readdirSync(DIR)
  .filter(f => f.endsWith('.json'))
  .sort()
  .map(file => ({file, ...(JSON.parse(readFileSync(join(DIR, file), 'utf8')) as Omit<Example, 'file'>)}));

const componentsOf = (ex: Example) => ex.messages.flatMap(m => m.updateComponents?.components ?? []);
const surfaceIdOf = (ex: Example) => ex.messages.find(m => m.createSurface)!.createSurface!.surfaceId;
const isPath = (v: unknown): v is {'@path': string} => typeof v === 'object' && v !== null && '@path' in v;

/** A Button that sends an event and whose child is a Text with a literal string: something a test can find and press. */
function pressableButtons(ex: Example) {
  const byId = new Map(componentsOf(ex).map(c => [c.id, c]));
  return componentsOf(ex).flatMap(c => {
    // A Button with @checks starts disabled until its form is valid; the form tests below cover those.
    if (c.component !== 'Button' || c['@checks'] !== undefined) return [];
    const event = (c.action as {event?: {name: string}} | undefined)?.event?.name;
    const child = byId.get(c.child as string);
    const label = child?.component === 'Text' && typeof child.text === 'string' ? child.text : undefined;
    return event && label ? [{id: c.id, event, label}] : [];
  });
}

/** A TextField with a literal label bound to a data path. */
function writableTextFields(ex: Example) {
  return componentsOf(ex).flatMap(c =>
    c.component === 'TextField' && typeof c.label === 'string' && c.label && isPath(c.value)
      ? [{id: c.id, label: c.label, path: c.value['@path']}]
      : [],
  );
}

/** Console errors and warnings raised while `run` executes. */
async function consoleProblems(run: () => Promise<void>): Promise<string[]> {
  const seen: string[] = [];
  const record = (...args: unknown[]) => seen.push(args.map(String).join(' ').slice(0, 300));
  const error = vi.spyOn(console, 'error').mockImplementation(record);
  const warn = vi.spyOn(console, 'warn').mockImplementation(record);
  try {
    await run();
  } finally {
    error.mockRestore();
    warn.mockRestore();
  }
  return seen;
}

// Markdown renders asynchronously; let it and any effects finish.
const settle = () =>
  act(async () => {
    await new Promise(r => setTimeout(r, 30));
  });

afterEach(cleanup);

it('has the 43 official examples', () => {
  expect(EXAMPLES).toHaveLength(43);
});

describe.each(EXAMPLES)('$file', ex => {
  it('renders with no console errors or warnings', async () => {
    let text = '';
    const problems = await consoleProblems(async () => {
      const {container} = renderMessages(ex.messages);
      await settle();
      text = container.textContent?.trim() ?? '';
    });
    expect(problems).toEqual([]);
    expect(text).not.toBe('');
  });

  const buttons = pressableButtons(ex);
  it.runIf(buttons.length > 0)('buttons send their events', async () => {
    const {actions} = renderMessages(ex.messages);
    await settle();
    for (const b of buttons) {
      // A Button can appear twice: movie-card lists one both as a child and as a Modal trigger, and a Modal renders its
      // trigger in place (as the reference renderer does).
      const [button] = screen.getAllByRole('button', {name: b.label}) as HTMLButtonElement[];
      expect(button!.disabled, `${b.id} is disabled`).toBe(false);
      await userEvent.click(button!);
      expect(JSON.stringify(actions.at(-1)), `${b.id} sent no ${b.event}`).toContain(`"${b.event}"`);
    }
  });

  const fields = writableTextFields(ex);
  it.runIf(fields.length > 0)('text fields write what is typed to their path', async () => {
    const {processor} = renderMessages(ex.messages);
    await settle();
    const model = processor.model.surfacesMap.get(surfaceIdOf(ex))!.dataModel;
    for (const f of fields) {
      const input = screen.getByLabelText(f.label);
      await userEvent.clear(input);
      await userEvent.type(input, 'abc');
      expect(model.get(f.path), `${f.id} -> ${f.path}`).toBe('abc');
    }
  });
});

// The two examples whose submit Button carries @checks: it stays disabled until the form is valid, then sends its event.
describe('a Button with @checks', () => {
  const load = (file: string) => EXAMPLES.find(e => e.file === file)!;

  it('login-form: Sign in waits for a valid email and an 8-character password', async () => {
    const {actions} = renderMessages(load('login-form.json').messages);
    await settle();
    const signIn = screen
      .getAllByRole('button')
      .find(b => /sign in|log in|login/i.test(b.textContent ?? '')) as HTMLButtonElement;
    expect(signIn.disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('Email'), 'pat@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    expect(signIn.disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('Password'), 'enough');
    expect(signIn.disabled).toBe(false);
    await userEvent.click(signIn);
    expect(actions).toHaveLength(1);
  });

  it('advanced-form-validator: Submit waits for the terms, a contact and a zip code', async () => {
    const {actions} = renderMessages(load('advanced-form-validator.json').messages);
    await settle();
    const submit = screen
      .getAllByRole('button')
      .find(b => /submit|register/i.test(b.textContent ?? '')) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('Phone Number'), '+15551234567');
    await userEvent.type(screen.getByLabelText('Zip Code'), '43215');
    expect(submit.disabled).toBe(true);
    await userEvent.click(screen.getByRole('checkbox', {name: 'I agree to the terms and conditions'}));
    expect(submit.disabled).toBe(false);
    await userEvent.click(submit);
    expect(JSON.stringify(actions.at(-1))).toContain('43215');
  });
});
