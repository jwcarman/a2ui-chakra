import {useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {ButtonGroup, IconButton, Pagination} from '@chakra-ui/react';
import {LuChevronLeft, LuChevronRight} from 'react-icons/lu';
import {PaginationApi} from './catalog/apis';
import {actionOf, clampInt, toNumber} from './shared';

const DEFAULT_PAGE_SIZE = 10;

/** The page size: a whole number of at least 1, else the default. */
const pageSizeOf = (v: unknown): number => {
  const n = toNumber(v);
  return n === undefined || n < 1 ? DEFAULT_PAGE_SIZE : Math.floor(n);
};

/**
 * Pages through a long list served page by page. Choosing a page writes it to the bound `page` first and then sends
 * the action, so an action context that reads the page path carries the new page. Hidden when there is one page.
 */
export const ChakraPagination = createComponentImplementation(PaginationApi, ({props}) => {
  // A literal page has a writer that does nothing, so the component also remembers the page the user chose. That
  // choice holds while `page` still has the value it had then; once `page` changes (the write landed, or the agent
  // sent a new one), `page` wins.
  const [chosen, setChosen] = useState<{page: number; over: unknown} | undefined>(undefined);
  const count = Math.max(0, Math.floor(toNumber(props.count) ?? 0));
  const pageSize = pageSizeOf(props.pageSize);
  const pages = Math.ceil(count / pageSize);
  if (pages <= 1) return null;
  const current = chosen !== undefined && Object.is(chosen.over, props.page) ? chosen.page : props.page;
  const page = clampInt(current, 1, pages, 1);
  const choose = (next: number) => {
    setChosen({page: next, over: props.page});
    props.setPage?.(next);
    actionOf(props.action)?.();
  };
  return (
    <Pagination.Root count={count} pageSize={pageSize} page={page} onPageChange={e => choose(e.page)}>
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
