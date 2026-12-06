# Forms & Validation

Every input writes its value to the data model at the path its `value` binds. A field shows one message at a time, in
this order:

1. the error your app gives it through `errors`;
2. a parse error (a MoneyInput's text that is not an amount);
3. the message from its rule's `validate`;
4. a built-in message (a TextField of type `tel`, `email` or `url`, or a MoneyInput's amount);
5. its first failing `@checks`, the checks the agent wrote into the surface.

## Checks the agent writes

An input's `@checks` hold the agent's own validation, each with its error message, using the basic catalog's functions
(`required` and the others). A failing check shows in place of the input's description and holds back a Button whose
own `@checks` read it.

## Form rules and errors from the app

A form library, or a contract outside the surface, can give the inputs rules and errors with `A2uiFormProvider`. They
are keyed by the absolute data-model path each input's `value` is bound to. A field in a template resolves against its
row, so a `qty` field in the fourth item is `/items/3/qty`; a literal value is never asked about.

```tsx
<A2uiFormProvider rulesFor={path => contract.rulesFor(path)} errors={errors} clearError={path => drop(path)}>
  <A2uiSurface surface={surface} />
</A2uiFormProvider>
```

- `rulesFor(path)` returns the field's fixed rules, `{required?, maxLength?, validate?}`, or undefined.
    - `required` shows Chakra's indicator on the label and sets `aria-required` on the control.
    - `maxLength` caps a TextField.
    - `validate(value)` returns a message or undefined, and runs once the user has left the field once.
- `errors` holds the current errors by path: the server's, or the app's own check at submit. Each shows until the user
  edits its field, which calls `clearError(path)`.

Without an `A2uiFormProvider` nothing changes. Every input in the catalog takes part, and so does an extension input
built from the catalog's parts (see [Extending the Catalog](extending.md#inputs-that-behave-like-the-catalogs)).

## Built-in messages and Forms

A built-in message shows once the field has been left once. Inside a Form, submit and Enter are held while any enabled
input shows a built-in or parse error. Focus moves to the first one, first selecting the Tab it is on and opening the
Accordion section it is in (and each panel around it). A held submit also starts the app's own `validate` on that
field. [Formats](formats.md#phone-email-and-url) covers what each built-in check accepts.

## Submitting

A [`Form`](../components/inputs.md#form) is a real `<form>`:

```json
{"id": "invite", "component": "Form", "submit": "save", "child": "fields", "actions": ["cancel", "save"]}
```

- Its `submit` Button must be inside it, among its `actions` or under its `child`. `validate` reports one that is not.
  In a Dialog, put the buttons in the Form's actions, not the Dialog's.
- It is the form's only submit button, so Enter in a one-line field presses it, as in any HTML form. Enter never submits
  from a multiline TextField, a Select or MultiSelect, which take Enter to pick an option, or a TagsInput, which takes
  Enter for a new tag.
- The press is the Button's own: its action is sent through the app's action handler as usual, and its `@checks` still
  hold it back, as does a built-in error above.
- Its actions sit in one row on the right, in the order given, as do the actions of a Card, Dialog or Drawer.

### Adding the app's own buttons to a Form's row

An app that shows a surface in a dialog of its own puts its buttons, such as Cancel, in the Form's action row through
`FormExtraActionsContext`, rather than drawing a second footer:

```tsx
import {FormExtraActionsContext} from '@jwcarman/a2ui-chakra';

<FormExtraActionsContext.Provider value={<Button variant="outline" onClick={close}>Cancel</Button>}>
  <A2uiSurface surface={surface} />
</FormExtraActionsContext.Provider>
```

They come before the Form's own actions. They are the app's own elements: pressing one sends nothing to the agent and
does not submit the form.

### Showing a surface in the app's own Dialog or Drawer

The lists of a Select, MultiSelect and Menu open in a portal. In the catalog's Dialog and Drawer they open inside the
overlay, so choosing from one is not a click outside it. An app that shows a surface in its own Chakra Dialog or Drawer
gives its content to `OverlayContentContext`, so the lists open inside that too:

```tsx
import {OverlayContentContext} from '@jwcarman/a2ui-chakra';

const content = useRef<HTMLDivElement>(null);

<Dialog.Content ref={content}>
  <OverlayContentContext.Provider value={content}>
    <A2uiSurface surface={surface} />
  </OverlayContentContext.Provider>
</Dialog.Content>
```

Without it a list opens in the page's body. A real browser copes, but a test in jsdom, which runs no closing animation,
can be left with a dialog that was dismissed by the pick and still shows, unclickable.

Submitting is the action handler's job, not the renderer's. Every `event` action reaches the `MessageProcessor`'s
handler with its `surfaceId`, `sourceComponentId` and resolved context. On the submit's event the app checks the
values and fills the `A2uiFormProvider`'s `errors`, sending nothing, when they fail. Otherwise it sends the command,
and puts the server's field errors in `errors`.

## Submitting, and closing a Dialog when it worked

A Dialog or Drawer whose `open` is bound to a path (`"open": {"@path": "/ui/invite"}`) opens and closes when the path
changes, and writes the path when the user opens or closes it. A function cannot be written, so it must be a path.

While bound, pressing one of its actions does not close it. The app writes `false` once the command succeeded, and
leaves it open, with the field errors showing, when it failed. Unbound, an overlay opens from its trigger and closes
after an action.

`useCloseOverlay()` closes the Dialog or Drawer a component is inside, for an extension component that closes its
Dialog once its command succeeds. It sends nothing to the agent.
