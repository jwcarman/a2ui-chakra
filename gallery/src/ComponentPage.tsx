import {Button, Card, Heading, HStack, Stack, Text} from '@chakra-ui/react';
import {Rendered} from './Rendered';
import type {ActionListener} from './catalog';
import type {ComponentEntry, Sample} from './samples';

/** One component's samples, each rendered live in its own message processor. */
export function ComponentPage({
  entry,
  group,
  onAction,
  onEdit,
}: Readonly<{
  entry: ComponentEntry;
  group: string;
  onAction: ActionListener;
  onEdit: (sample: Sample) => void;
}>) {
  return (
    <Stack gap="6">
      <Stack gap="1">
        <Text textStyle="sm" color="fg.muted">
          {group}
        </Text>
        <Heading as="h1" size="2xl">
          {entry.name}
        </Heading>
      </Stack>
      {entry.samples.map(sample => (
        <Card.Root key={sample.title} variant="outline">
          <Card.Header>
            <HStack justify="space-between" gap="4">
              <Heading as="h2" size="md">
                {sample.title}
              </Heading>
              <Button size="xs" variant="ghost" onClick={() => onEdit(sample)}>
                Edit JSON
              </Button>
            </HStack>
          </Card.Header>
          <Card.Body>
            <Rendered messages={sample.messages} onAction={onAction} />
          </Card.Body>
        </Card.Root>
      ))}
    </Stack>
  );
}
