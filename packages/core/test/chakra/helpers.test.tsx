import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {A2uiChakraProvider} from '../../src/provider';
import {CodeCopyButton} from '../../src/chakra/copy-button';
import {clampInt, optionsFrom, sendItemAction, toNumber, toStringList} from '../../src/chakra/inputs/shared';

afterEach(cleanup);

describe('reading bound values', () => {
  it('toNumber takes finite numbers and numeric text, nothing else', () => {
    expect([3, '4.5', ' 7 ', -0.5].map(toNumber)).toEqual([3, 4.5, 7, -0.5]);
    expect([Number.NaN, Infinity, '', '   ', 'abc', '1e999', null, {}, true].map(toNumber)).toEqual(
      Array(9).fill(undefined),
    );
  });

  it('clampInt rounds into range, or falls back when the value is not a number', () => {
    expect(clampInt(5.6, 4, 8, 6)).toBe(6);
    expect(clampInt(2, 4, 8, 6)).toBe(4);
    expect(clampInt('12', 4, 8, 6)).toBe(8);
    expect(clampInt('six', 4, 8, 6)).toBe(6);
  });

  it('toStringList keeps the text of each entry and skips missing ones and objects', () => {
    expect(toStringList(['a', 2, null, undefined, {x: 1}, ['b'], true])).toEqual(['a', '2', 'true']);
    expect(toStringList('a,b')).toEqual([]);
  });

  it('optionsFrom keeps inactive only when it is true', () => {
    expect(
      optionsFrom([
        {label: 'A', value: 'a', inactive: true},
        {label: 'B', value: 'b', inactive: 'yes'},
      ]),
    ).toStrictEqual([
      {label: 'A', value: 'a', description: undefined, inactive: true},
      {label: 'B', value: 'b', description: undefined, inactive: undefined},
    ]);
  });

  it('optionsFrom keeps well-formed options, each value once, and labels an option by its value when it has no label', () => {
    expect(optionsFrom('nope')).toEqual([]);
    expect(
      optionsFrom([
        {label: 'Small', value: 's', description: 'Up to 10'},
        {label: 'Small again', value: 's'},
        {value: 'm'},
        {label: 'No value'},
        ['l'],
        null,
        7,
      ]),
    ).toEqual([
      {label: 'Small', value: 's', description: 'Up to 10'},
      {label: 'm', value: 'm', description: undefined},
    ]);
  });
});

describe('sendItemAction', () => {
  const contextFor = (resolved: unknown) => {
    const resolveAction = vi.fn(() => resolved);
    const dispatchAction = vi.fn(async () => {});
    return {
      context: {dataContext: {resolveAction}, dispatch: dispatchAction} as unknown as Parameters<
        typeof sendItemAction
      >[0],
      resolveAction,
      dispatchAction,
    };
  };

  it('runs an action the binder already made into a function', async () => {
    const {context, dispatchAction} = contextFor(undefined);
    const run = vi.fn();
    await sendItemAction(context, run);
    expect(run).toHaveBeenCalledOnce();
    expect(dispatchAction).not.toHaveBeenCalled();
  });

  it.each([null, undefined, 'go', 3, [{event: {name: 'x'}}]])('ignores %j, which is not an action', async action => {
    const {context, resolveAction, dispatchAction} = contextFor({});
    await sendItemAction(context, action);
    expect(resolveAction).not.toHaveBeenCalled();
    expect(dispatchAction).not.toHaveBeenCalled();
  });

  it('resolves an event with user activation and sends the result', async () => {
    const event = {event: {name: 'open', context: {id: {'@path': 'id'}}}};
    const {context, resolveAction, dispatchAction} = contextFor({event: {name: 'open', context: {id: 7}}});
    await sendItemAction(context, event);
    expect(resolveAction).toHaveBeenCalledWith(event, {userActivation: true});
    expect(dispatchAction).toHaveBeenCalledWith({event: {name: 'open', context: {id: 7}}});
  });

  it('waits for an action that resolves later', async () => {
    const {context, dispatchAction} = contextFor(Promise.resolve({event: {name: 'later'}}));
    await sendItemAction(context, {event: {name: 'later'}});
    expect(dispatchAction).toHaveBeenCalledWith({event: {name: 'later'}});
  });

  it.each([
    {'@call': 'openUrl', args: {url: 'https://example.com'}},
    {call: 'openUrl'},
    {functionCall: {call: 'openUrl'}},
  ])('runs a function call (%j) without sending anything', async action => {
    const {context, resolveAction, dispatchAction} = contextFor({});
    await sendItemAction(context, action);
    expect(resolveAction).toHaveBeenCalledOnce();
    expect(dispatchAction).not.toHaveBeenCalled();
  });

  it('sends nothing when the event resolves to nothing', async () => {
    const {context, dispatchAction} = contextFor(undefined);
    await sendItemAction(context, {event: {name: 'gone'}});
    expect(dispatchAction).not.toHaveBeenCalled();
  });
});

describe('CodeCopyButton', () => {
  const writeText = vi.fn<(text: string) => Promise<void>>();
  const show = (code: string) =>
    render(
      <A2uiChakraProvider>
        <CodeCopyButton code={code} />
      </A2uiChakraProvider>,
    );
  const button = () => screen.getByRole('button');
  const press = () =>
    act(async () => {
      fireEvent.click(button());
    });

  beforeEach(() => {
    writeText.mockReset();
    vi.stubGlobal('navigator', {...navigator, clipboard: {writeText}});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('copies the code and says Copied for two seconds', async () => {
    vi.useFakeTimers();
    writeText.mockResolvedValue(undefined);
    show('npm test');
    expect(button().getAttribute('aria-label')).toBe('Copy code');
    await press();
    expect(writeText).toHaveBeenCalledWith('npm test');
    expect(button().getAttribute('aria-label')).toBe('Copied');
    expect(button().textContent).toBe('Copied');
    act(() => {
      vi.advanceTimersByTime(1999);
    });
    expect(button().textContent).toBe('Copied');
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(button().getAttribute('aria-label')).toBe('Copy code');
  });

  it('offers to copy again as soon as the code changes', async () => {
    writeText.mockResolvedValue(undefined);
    const {rerender} = show('npm test');
    await press();
    expect(button().textContent).toBe('Copied');
    rerender(
      <A2uiChakraProvider>
        <CodeCopyButton code="npm run build" />
      </A2uiChakraProvider>,
    );
    expect(button().textContent).toBe('Copy');
  });

  it('stays as it was when the browser refuses', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    show('npm test');
    await press();
    expect(writeText).toHaveBeenCalledOnce();
    expect(button().textContent).toBe('Copy');
  });

  it('does nothing without a clipboard', async () => {
    vi.stubGlobal('navigator', {...navigator, clipboard: undefined});
    show('npm test');
    await press();
    expect(button().textContent).toBe('Copy');
  });
});
