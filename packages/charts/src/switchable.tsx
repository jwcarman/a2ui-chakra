import {useState} from 'react';
import type {ReactNode} from 'react';
import {Box, Flex, Heading, SegmentGroup} from '@chakra-ui/react';

export type View = {id: string; label: string; node: ReactNode};

/**
 * The same rows drawn another way. Only views that keep the meaning are offered (a donut only for data that was a share
 * of a whole), so switching is a change of look, never of content.
 */
export const Switchable = ({title, views}: {title?: string; views: View[]}) => {
  const [picked, setPicked] = useState(views[0]?.id);
  const view = views.find(v => v.id === picked) ?? views[0];
  return (
    <Box>
      <Flex justify="space-between" align="center" gap="3" mb="3" wrap="wrap">
        {title ? (
          <Heading size="sm" fontFamily="body">
            {title}
          </Heading>
        ) : (
          <span />
        )}
        {views.length > 1 ? (
          <SegmentGroup.Root size="xs" value={view?.id} onValueChange={e => setPicked(e.value ?? views[0]?.id)} aria-label="View as">
            <SegmentGroup.Indicator />
            <SegmentGroup.Items items={views.map(v => ({value: v.id, label: v.label}))} />
          </SegmentGroup.Root>
        ) : null}
      </Flex>
      {view?.node}
    </Box>
  );
};
