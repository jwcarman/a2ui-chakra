import {Fragment} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Breadcrumb} from '@chakra-ui/react';
import {keyed} from '@jwcarman/a2ui-chakra';
import {BreadcrumbApi} from './catalog/apis';
import {actionOf, objects, textOf} from './shared';

type Crumb = {label: string; action?: () => void};

/** An earlier item: a link-styled button when it has an action, else plain text. */
function Earlier({crumb}: Readonly<{crumb: Crumb}>) {
  const {action} = crumb;
  if (action === undefined) return <Breadcrumb.Item>{crumb.label}</Breadcrumb.Item>;
  return (
    <Breadcrumb.Item>
      <Breadcrumb.Link asChild>
        <button type="button" onClick={() => action()}>
          {crumb.label}
        </button>
      </Breadcrumb.Link>
    </Breadcrumb.Item>
  );
}

/** Where this screen sits. The last item is the current page and never clickable. Items without a label are skipped. */
export const ChakraBreadcrumb = createComponentImplementation(BreadcrumbApi, ({props}) => {
  const crumbs: Crumb[] = objects(props.items).flatMap(i => {
    const label = textOf(i.label);
    return label ? [{label, action: actionOf(i.action)}] : [];
  });
  const last = crumbs.length - 1;
  return (
    <Breadcrumb.Root>
      <Breadcrumb.List>
        {keyed(crumbs).map(({key, item: crumb}, i) => {
          if (i === last) {
            return (
              <Breadcrumb.Item key={key}>
                <Breadcrumb.CurrentLink>{crumb.label}</Breadcrumb.CurrentLink>
              </Breadcrumb.Item>
            );
          }
          return (
            <Fragment key={key}>
              <Earlier crumb={crumb} />
              <Breadcrumb.Separator />
            </Fragment>
          );
        })}
      </Breadcrumb.List>
    </Breadcrumb.Root>
  );
});
