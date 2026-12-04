import {Fragment, useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Breadcrumb, ButtonGroup, IconButton, Pagination} from '@chakra-ui/react';
import {LuChevronLeft, LuChevronRight} from 'react-icons/lu';
import {BreadcrumbApi, PaginationApi} from '../catalog/chakra/navigation';
import {keyed, toText} from '../text';
import {useInputValue} from './shells';
import {clampInt, objects, toNumber} from './inputs/shared';

type Crumb = {label: string; action?: unknown};

/** An earlier item: a link-styled button when it has an action, else plain text. */
function Earlier({crumb, send}: Readonly<{crumb: Crumb; send: (action: unknown) => void}>) {
  if (crumb.action == null) return <Breadcrumb.Item>{crumb.label}</Breadcrumb.Item>;
  return (
    <Breadcrumb.Item>
      <Breadcrumb.Link asChild>
        <button type="button" onClick={() => send(crumb.action)}>
          {crumb.label}
        </button>
      </Breadcrumb.Link>
    </Breadcrumb.Item>
  );
}

/** Where this screen sits. The last item is the current page and never pressable. Items without a label are skipped. */
export const ChakraBreadcrumb = createComponentImplementation(BreadcrumbApi, ({props, context}) => {
  const crumbs = objects(props.items).flatMap((i): Crumb[] => {
    const label = toText(i.label).trim();
    return label ? [{label, action: i.action}] : [];
  });
  // The binder does not resolve an action nested inside an `items` list, so the item's action is sent through the
  // component's context, which resolves its data paths from the item's own place in the data model.
  const send = (action: unknown) => {
    if (typeof action === 'function') (action as () => void)();
    else if (action != null && typeof action === 'object') void context.dispatchAction(action as Record<string, unknown>);
  };
  const last = crumbs.length - 1;
  return (
    <Breadcrumb.Root>
      <Breadcrumb.List>
        {keyed(crumbs).map(({key, item: crumb}, i) =>
          i === last ? (
            <Breadcrumb.Item key={key}>
              <Breadcrumb.CurrentLink>{crumb.label}</Breadcrumb.CurrentLink>
            </Breadcrumb.Item>
          ) : (
            <Fragment key={key}>
              <Earlier crumb={crumb} send={send} />
              <Breadcrumb.Separator />
            </Fragment>
          ),
        )}
      </Breadcrumb.List>
    </Breadcrumb.Root>
  );
});

const DEFAULT_PAGE_SIZE = 10;

/** The page size: a whole number of at least 1, else the default. */
const pageSizeOf = (v: unknown): number => {
  const n = toNumber(v);
  return n === undefined || n < 1 ? DEFAULT_PAGE_SIZE : Math.floor(n);
};

/**
 * Pages through a long list served page by page. Choosing a page writes it to the bound `value` first and then sends
 * the action, so an action context that reads the page path carries the new page. Hidden when there is one page or none.
 */
export const ChakraPagination = createComponentImplementation(PaginationApi, ({props}) => {
  // A literal page has a writer that does nothing, so the component also remembers the page the user chose. That
  // choice holds while `value` still has the value it had then; once `value` changes (the write landed, or the agent
  // sent a new one), `value` wins.
  const [chosen, setChosen] = useState<{page: number; over: unknown} | undefined>(undefined);
  const {write} = useInputValue(props);
  const total = Math.max(0, Math.floor(toNumber(props.total) ?? 0));
  const pageSize = pageSizeOf(props.pageSize);
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const current = chosen !== undefined && Object.is(chosen.over, props.value) ? chosen.page : props.value;
  const page = clampInt(current, 1, pages, 1);
  const choose = (next: number) => {
    setChosen({page: next, over: props.value});
    write(next);
  };
  return (
    <Pagination.Root count={total} pageSize={pageSize} page={page} onPageChange={e => choose(e.page)}>
      <ButtonGroup variant="ghost" size="sm" wrap="wrap">
        <Pagination.PrevTrigger asChild>
          <IconButton aria-label="Previous page">
            <LuChevronLeft />
          </IconButton>
        </Pagination.PrevTrigger>
        <Pagination.Items
          render={p => (
            <IconButton variant={{base: 'ghost', _selected: 'outline'}} aria-label={`Page ${p.value}`}>
              {p.value}
            </IconButton>
          )}
        />
        <Pagination.NextTrigger asChild>
          <IconButton aria-label="Next page">
            <LuChevronRight />
          </IconButton>
        </Pagination.NextTrigger>
      </ButtonGroup>
    </Pagination.Root>
  );
});

export const NAVIGATION_UI = [ChakraBreadcrumb, ChakraPagination];
