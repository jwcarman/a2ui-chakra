import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import {A2uiChakraProvider} from '../../src/provider';
import {renderMessages, surface} from '../../src/testing';

afterEach(cleanup);

const ID = 'https://example.test/chakra/instant/v1';
const NY = 'America/New_York';
const instant = createChakraCatalog(defineChakraCatalog({id: ID, dateTime: 'instant'}));
const local = createChakraCatalog(defineChakraCatalog({id: ID}));

const picker = (props: Record<string, unknown> = {}): A2uiComponent[] => [
  {id: 'root', component: 'DateTimeInput', label: 'When', type: 'datetime', value: {'@path': '/v'}, ...props},
];

function mount(
  components: A2uiComponent[],
  model: Record<string, unknown>,
  opts: {catalog?: typeof instant; timeZone?: string} = {},
) {
  return renderMessages(surface(components, model, ID), {
    catalog: opts.catalog ?? instant,
    theme: opts.timeZone === undefined ? {} : {timeZone: opts.timeZone},
  });
}

type Processor = ReturnType<typeof renderMessages>['processor'];
const modelValue = (processor: Processor, path: string): unknown =>
  processor.model.surfacesMap.get('s1')?.dataModel.get(path);
const field = () => screen.getByLabelText('When') as HTMLInputElement;

describe('DateTimeInput with dateTime: "instant"', () => {
  it("shows an instant as the wall time in the provider's zone, and writes what is typed as an instant", () => {
    const {processor} = mount(picker(), {v: '2026-11-30T14:30:00.000Z'}, {timeZone: NY});
    expect(field().type).toBe('datetime-local');
    expect(field().value).toBe('2026-11-30T09:30');
    fireEvent.change(field(), {target: {value: '2026-12-01T08:00'}});
    expect(modelValue(processor, '/v')).toBe('2026-12-01T13:00:00.000Z');
    expect(field().value).toBe('2026-12-01T08:00');
  });

  it('reads an instant written with an offset', () => {
    mount(picker(), {v: '2026-11-30T15:30:00+01:00'}, {timeZone: NY});
    expect(field().value).toBe('2026-11-30T09:30');
  });

  it('writes an empty value when the field is cleared', () => {
    const {processor} = mount(picker(), {v: '2026-11-30T14:30:00.000Z'}, {timeZone: NY});
    fireEvent.change(field(), {target: {value: ''}});
    expect(modelValue(processor, '/v')).toBe('');
  });

  it('shows a zone-less value as the wall time it is, and leaves the data alone until the user edits it', async () => {
    const {processor} = mount(picker(), {v: '2026-11-30T09:30'}, {timeZone: NY});
    expect(field().value).toBe('2026-11-30T09:30');
    expect(modelValue(processor, '/v')).toBe('2026-11-30T09:30');
    await userEvent.click(field());
    await userEvent.tab();
    expect(modelValue(processor, '/v')).toBe('2026-11-30T09:30');
  });

  it('gives the input min and max as wall times in the zone', () => {
    mount(picker({min: '2026-11-02T14:00:00.000Z', max: '2026-12-31T22:59:00Z'}), {v: ''}, {timeZone: NY});
    expect(field().min).toBe('2026-11-02T09:00');
    expect(field().max).toBe('2026-12-31T17:59');
  });

  it('leaves a date or a time as they are', async () => {
    const {processor} = mount(picker({type: 'date'}), {v: '2026-12-03'}, {timeZone: NY});
    expect(field().value).toBe('12/03/2026');
    await userEvent.clear(field());
    await userEvent.type(field(), '12/4/2026');
    await userEvent.tab();
    expect(modelValue(processor, '/v')).toBe('2026-12-04');
    cleanup();
    const time = mount(picker({type: 'time'}), {v: '09:30'}, {timeZone: NY});
    expect(field().value).toBe('09:30');
    fireEvent.change(field(), {target: {value: '10:45'}});
    expect(modelValue(time.processor, '/v')).toBe('10:45');
  });
});

describe('DateTimeInput without dateTime: "instant"', () => {
  it.each([undefined, NY, 'Asia/Tokyo'])('writes a zone-less date and time, provider timeZone %s', zone => {
    const {processor} = mount(picker(), {v: '2026-12-03T09:30'}, {catalog: local, timeZone: zone});
    expect(field().value).toBe('2026-12-03T09:30');
    fireEvent.change(field(), {target: {value: '2026-12-03T10:15'}});
    expect(modelValue(processor, '/v')).toBe('2026-12-03T10:15');
  });
});

describe('the provider timeZone', () => {
  it('throws on a name Intl does not know', () => {
    // React reports the render error on console.error before rethrowing it.
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      expect(() =>
        render(
          <A2uiChakraProvider timeZone="Mars/Olympus">
            <span />
          </A2uiChakraProvider>,
        ),
      ).toThrow(/Mars\/Olympus/);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('does not change the basic formatDate function, which shows a time in the offset it was written with', async () => {
    // Documented in docs/guides/providers.md: formatDate formats "…Z" in UTC, not in the provider's zone.
    mount(
      [
        {
          id: 'root',
          component: 'Text',
          text: {'@call': 'formatDate', args: {value: {'@path': '/v'}, format: 'HH:mm'}},
        },
      ],
      {v: '2026-11-30T14:30:00.000Z'},
      {timeZone: NY},
    );
    expect(await screen.findByText('14:30')).toBeTruthy();
  });
});
