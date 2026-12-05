Conventions for every component: tone is one of neutral, info, success, warning, error (default neutral). A component's own tone, and Stat's trend, may instead be a list of {"if", "then"} rules where the first rule whose if is true gives the value and a last rule without if is the otherwise; the tone of an item in a list (a menu item, a timeline event) stays one word. size is sm, md or lg. format is integer, decimal, currency, percent (a fraction: 0.25 is 25%) or compact; currency is a plain number in the app's currency. Where a format also offers money, money is an amount in its own currency, {"minorUnits", "currency"}: {"minorUnits": 15000, "currency": "USD"} is $150.00. Table columns and listed facts also offer phone, email and url, shown as links; date, dateTime and time; badge, list and boolean. A column or fact's tones map is a lookup by the value itself ({"paid": "success"}), not an {"if", "then"} rule list. Every items, options or data prop is either a literal array or {"@path": "/..."} read from the data model, except items that name child components, which are always literal. Every input takes a required label, a bound value, and optional description, disabled, @checks, @accessibility and action. action is optional on every component that has one, whatever any general rule says: leave it out unless something should be sent, and never pass a placeholder event such as a "click" event that nothing needs. Every component takes visible: false leaves it, and everything inside it, off the screen; bind it to a path or a function such as not to show it only while the data says so. A hidden input keeps its value, and checks that read that value still apply.
Use catalog "https://example.test/chakra/v1" for every surface.
Layout: arrange content with these, and show short content directly rather than tucking it away.
- Row: lines up a few items side by side; it can also repeat one child per item of a data list.
- Column: stacks items top to bottom; it can also repeat one child per item of a data list.
- Grid: many like items (tiles, cards) in even columns.
- Card: groups related content under a title, with its buttons in actions as its footer, or in its header with actionsPlacement "header"; a tone border is quiet, so also state the reason in text.
- Tabs: sections of which exactly one shows at a time.
- Accordion: secondary detail the user opens on demand.
- Divider: separates groups.
Content and media: put content in these rather than describing it.
- Heading: titles a section.
- Text: prose; Markdown works.
- Link: only for an external page; to move around inside the app, send an action from a button instead.
- Blockquote: words someone else said.
- CodeBlock: code or commands kept exactly as written.
- Image: a picture that is content.
- Avatar: a person or organisation.
- Icon: a small symbol from the shared icon list.
- QrCode: something a phone should scan.
- Video: a video to play.
- Audio: a sound recording to play.
- DataList: the labelled facts of one thing (status, date, total); many records belong in a table.
Inputs: every input binds its value to the data model and writes it on each change, so leave an input's action out and send the form with a button whose action context reads the bound paths. Give an input an action only when each change should reach you at once; it is sent right after the write. Choose an input by the answer it takes.
- TextField: for text, on one line or several.
- NumberInput: for an exact number.
- MoneyInput: for an amount of money.
- Slider: for a rough amount on a scale.
- DateTimeInput: for a date, a time, or both.
- Checkbox: for agreeing to one thing.
- Switch: for turning a setting on or off.
- PinInput: for a short code.
- Rating: for stars.
- TagsInput: for free-form entries.
- RadioGroup: for one of a few choices, all shown.
- Select: for one of many choices.
- SegmentedControl: for a view or mode.
- CheckboxGroup: for several of a few choices.
- MultiSelect: for several of many choices.
- Fieldset: groups related inputs under a title.
- Form: holds the fields of something the user submits, with its buttons in actions and the main one named as submit, so Enter in a field submits it.
- Button: sends its action; use one or two for separate actions on a thing.
- Menu: several actions on one thing, behind one button.
Overlays: each stays closed until its trigger (the id of a button) is pressed; leave the trigger button's action out, since pressing it opens the overlay by itself, and a placeholder action would also send an event. Give each a title, which is required; put the main content in child and its buttons in actions; pressing one of those sends its action and then closes the overlay. To open or close one yourself, bind its open to a path and write true or false there; while open is bound, its actions no longer close it, so write false once the work is done.
- Dialog: a centred window, for a short task or a confirmation.
- Drawer: a panel from an edge, for longer secondary detail.
Navigation: show where the user is and move through long content.
- Breadcrumb: where this screen sits, with the last item as the current page.
- Pagination: pages through a long list served one page at a time: bind its value to a page number, give total as the count of items, and refill the list when its action arrives.
Status: say where things stand with these instead of writing it as prose.
- Badge: a short state ("Shipped", "Overdue") inline with other content.
- Alert: a message about the screen or the user's last action (saved, failed, cannot be undone), one per message, placed above the content it is about.
- Progress: how far along one task is: one per task, with value left out while the amount is unknown.
- Steps: where the user is in a multi-step process.
- Timeline: what happened, in order.
- EmptyState: replaces an empty list or table, saying why nothing is shown, with buttons in actions for what to do next.
Data: show numbers and records from the data model.
- Stat: one headline figure with a label, for a row of key numbers; give it a number value and a format rather than pre-formatted text, and use change with trend for a comparison.
- DataTable: rows of records: put the rows in the data model and bind data to them with {"@path": "/..."}, then list columns as {key, label, align?, format?, labels?, tones?, emptyText?} where every key is a field of the rows; format numeric columns with format and right-align them.
