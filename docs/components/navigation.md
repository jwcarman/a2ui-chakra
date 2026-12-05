<!-- Generated from the catalog by scripts/docs-components.ts; edit the catalog or that script, not this page. -->

# Navigation

Components that move the user between pages: where they are, and the next page of a long list.

!!! note "On every component"
    Every component also takes `visible` and `weight`:

    - `visible` (boolean or binding): false leaves the component off the screen, with everything inside it. Bind it to show the component only while the data says so; see [Getting Started](../guides/getting-started.md#showing-a-component-only-when-the-data-says-so).
    - `weight` (number): inside a Row or Column, a child with a weight grows by that factor.

## Breadcrumb

The trail of pages that leads to the current one.

**When to use it:** where this screen sits, with the last item as the current page.

| Property | Type | Description |
| --- | --- | --- |
| `items` (required) | object[] (bindable) | The trail from the top down, each {"label", "action"?}, or a binding like {"@path": "/trail"} to such an array. The last item is the current page and is not pressable. |

[Live example](../../gallery/#/Breadcrumb){ .md-button }

## Pagination

Page-by-page navigation through a long list that is served one page at a time.

**When to use it:** pages through a long list served one page at a time: bind its value to a page number, give total as the count of items, and refill the list when its action arrives.

| Property | Type | Description |
| --- | --- | --- |
| `value` (required) | number (bindable) | The current page, starting at 1. Bind it to the data model, e.g. {"@path": "/page"}; the page chosen is written there. |
| `total` (required) | number (bindable) | How many items there are in all, not how many pages. Nothing shows when there are none. |
| `pageSize` | number | How many items are on one page; default 10. |
| `action` | object | Sent after a page is chosen, once the new page is written. Leave it out unless something should be sent; a paged list needs it to load the new page. |

[Live example](../../gallery/#/Pagination){ .md-button }
