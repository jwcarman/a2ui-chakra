import {createComponentImplementation} from '@a2ui/react';
import {Avatar, Blockquote, Box, chakra, DataList, Flex, Heading, Image, Link, QrCode, Text} from '@chakra-ui/react';
import {
  AudioApi,
  AvatarApi,
  BlockquoteApi,
  CodeBlockApi,
  DataListApi,
  HeadingApi,
  IconApi,
  ImageApi,
  LinkApi,
  QrCodeApi,
  TextApi,
  VideoApi,
} from '../catalog/chakra/text';
import type {IconComponent} from '../icons';
import {useA2uiTheme} from '../theme';
import {keyed, toText} from '../text';
import {Markdown} from './markdown';
import {readList} from './lists';
import {toneFg} from './tone';
import {isEmptyValue} from '../display';
import {ValueCell, asValueFormat} from './value';
import {CodeCopyButton} from './copy-button';
import type {ViewProps} from './view';

// Text and media components of the Chakra catalog.

const HEADING = {1: {as: 'h1', size: '3xl'}, 2: {as: 'h2', size: '2xl'}, 3: {as: 'h3', size: 'xl'}} as const;

export const HeadingView = ({props}: ViewProps<typeof HeadingApi>) => {
  const level: 1 | 2 | 3 = props.level === 1 || props.level === 3 ? props.level : 2;
  return <Heading {...HEADING[level]}>{toText(props.text)}</Heading>;
};

export const ChakraHeading = createComponentImplementation(HeadingApi, HeadingView);

const TEXT_SIZE: Record<string, string> = {sm: 'sm', md: 'md', lg: 'lg'};

export const TextView = ({props}: ViewProps<typeof TextApi>) => (
  <Text as="div" fontSize={TEXT_SIZE[String(props.size)] ?? 'md'} color={toneFg(props.tone)}>
    <Markdown text={toText(props.text)} />
  </Text>
);

export const ChakraText = createComponentImplementation(TextApi, TextView);

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/** The address when it is an absolute http, https or mailto URL, otherwise undefined (relative, other schemes, garbage). */
const safeUrl = (url: unknown): string | undefined => {
  if (typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  try {
    return SAFE_PROTOCOLS.has(new URL(trimmed).protocol) ? trimmed : undefined;
  } catch {
    return undefined;
  }
};

/** An external link. Only http, https and mailto addresses become links; anything else is shown as plain text. */
export const ChakraLink = createComponentImplementation(LinkApi, ({props}) => {
  const label = toText(props.text);
  const href = safeUrl(props.url);
  if (!href) return <Text>{label}</Text>;
  const web = /^https?:/i.test(href);
  return (
    <Link
      href={href}
      target={web ? '_blank' : undefined}
      rel={web ? 'noopener noreferrer' : undefined}
      alignSelf="flex-start"
    >
      {label}
    </Link>
  );
});

export const ChakraBlockquote = createComponentImplementation(BlockquoteApi, ({props}) => {
  const source = props.source ? toText(props.source) : undefined;
  return (
    <Blockquote.Root>
      <Blockquote.Content>{toText(props.text)}</Blockquote.Content>
      {source ? <Blockquote.Caption>{source}</Blockquote.Caption> : null}
    </Blockquote.Root>
  );
});

/** Preformatted code in a scrollable monospace block, with a title, a language label and a copy button. */
export const ChakraCodeBlock = createComponentImplementation(CodeBlockApi, ({props}) => {
  const code = toText(props.code);
  const title = props.title ? toText(props.title) : undefined;
  const language = props.language ? toText(props.language) : undefined;
  return (
    <Box borderWidth="1px" rounded="md" bg="bg.muted" overflow="hidden">
      <Flex align="center" justify="space-between" gap="2" px="3" py="1" borderBottomWidth="1px">
        <Flex gap="2" align="baseline" minW="0">
          {title ? (
            <Text textStyle="sm" fontWeight="medium" truncate>
              {title}
            </Text>
          ) : null}
          {language ? (
            <Text textStyle="xs" color="fg.muted">
              {language}
            </Text>
          ) : null}
        </Flex>
        <CodeCopyButton code={code} />
      </Flex>
      <Box as="pre" m="0" p="3" overflowX="auto" fontFamily="mono" textStyle="sm" tabIndex={0}>
        <code>{code}</code>
      </Box>
    </Box>
  );
});

const IMAGE_BOX: Record<string, string> = {sm: '24', md: '48', lg: '72'};
const FIT: Record<string, string> = {
  contain: 'contain',
  cover: 'cover',
  fill: 'fill',
  none: 'none',
  scaleDown: 'scale-down',
};

/** The box an image fills: a square of a size token, or a full-width banner capped at a height. */
export type ImageBox = {boxSize: string} | {width: 'full'; maxH: string};

type ImageFrameProps = Readonly<{
  url: unknown;
  alt: unknown;
  fit: unknown;
  box: ImageBox;
  imageRef?: (element: Element | null) => void;
}>;

/** The one Image look: the picture fitted into its box. The Chakra Image picks a square by `size`; the basic adapter also uses the basic catalog's icon and banner boxes. */
export function ImageFrame({url, alt, fit, box, imageRef}: ImageFrameProps) {
  return <Image ref={imageRef} src={toText(url)} alt={toText(alt)} objectFit={FIT[String(fit)] ?? 'fill'} {...box} />;
}

export const ImageView = ({props, accessibilityRef}: ViewProps<typeof ImageApi>) => (
  <ImageFrame
    url={props.url}
    alt={props.alt}
    fit={props.fit}
    box={{boxSize: IMAGE_BOX[String(props.size)] ?? '48'}}
    imageRef={accessibilityRef}
  />
);

export const ChakraImage = createComponentImplementation(ImageApi, ImageView);

type ChakraSize = 'sm' | 'md' | 'lg';
const sizeFor = (size: unknown): ChakraSize => (size === 'sm' || size === 'lg' ? size : 'md');

/** A person or organisation: the image when there is one, otherwise their initials. */
export const AvatarView = ({props}: ViewProps<typeof AvatarApi>) => {
  const name = toText(props.name);
  const url = typeof props.url === 'string' && props.url !== '' ? props.url : undefined;
  return (
    <Avatar.Root size={sizeFor(props.size)} alignSelf="flex-start">
      <Avatar.Fallback name={name} />
      {url ? <Avatar.Image src={url} alt={name} /> : null}
    </Avatar.Root>
  );
};

export const ChakraAvatar = createComponentImplementation(AvatarApi, AvatarView);

const ICON_PX: Record<ChakraSize, number> = {sm: 16, md: 20, lg: 28};

export const IconView = ({props}: ViewProps<typeof IconApi>) => {
  const icons = useA2uiTheme().icons;
  const name = typeof props.name === 'string' ? props.name : '';
  const Glyph = Object.hasOwn(icons, name)
    ? ((icons as Partial<Record<string, IconComponent>>)[name] ?? icons.fallback)
    : icons.fallback;
  const color = toneFg(props.tone);
  return (
    <Box as="span" display="inline-flex" alignSelf="flex-start" color={color}>
      <Glyph aria-label={name || undefined} aria-hidden={name ? undefined : true} size={ICON_PX[sizeFor(props.size)]} />
    </Box>
  );
};

export const ChakraIcon = createComponentImplementation(IconApi, IconView);

/**
 * A scannable code for a URL or short text. Always dark modules on a light ground with a quiet zone, even in dark
 * mode: many scanners cannot read an inverted code. The `light` class scopes Chakra's light tokens to it.
 */
export const ChakraQrCode = createComponentImplementation(QrCodeApi, ({props}) => (
  <Box className="light" bg="bg" color="fg" p="2" rounded="md" alignSelf="flex-start">
    <QrCode.Root value={toText(props.value)} size={sizeFor(props.size)}>
      <QrCode.Frame>
        <QrCode.Pattern />
      </QrCode.Frame>
    </QrCode.Root>
  </Box>
));

export const VideoView = ({props}: ViewProps<typeof VideoApi>) => (
  <chakra.video
    controls
    src={toText(props.url)}
    poster={props.poster ? toText(props.poster) : undefined}
    rounded="md"
    width="full"
  />
);

export const ChakraVideo = createComponentImplementation(VideoApi, VideoView);

export const AudioView = ({props}: ViewProps<typeof AudioApi>) => (
  <Flex direction="column" gap="1">
    {props.title ? (
      <Text fontSize="sm" color="fg.muted">
        {toText(props.title)}
      </Text>
    ) : null}
    <chakra.audio controls src={toText(props.url)} width="full" rounded="md" />
  </Flex>
);

export const ChakraAudio = createComponentImplementation(AudioApi, AudioView);

type Fact = {
  label: string;
  value: unknown;
  format?: unknown;
  labels?: Record<string, string>;
  tones?: Record<string, string>;
  emptyText?: string;
};
// A fact with an empty value is kept only when it has emptyText to show in its place.
const isFact = (v: unknown): v is Fact => {
  if (v == null || typeof v !== 'object' || Array.isArray(v)) return false;
  const {label, value, emptyText} = v as Record<string, unknown>;
  return (
    typeof label === 'string' &&
    label !== '' &&
    (!isEmptyValue(value) || (typeof emptyText === 'string' && emptyText !== ''))
  );
};

/** Labelled facts about one thing. Malformed entries are skipped; a value is shown with its format, or as text without one. */
export const ChakraDataList = createComponentImplementation(DataListApi, ({props}) => {
  const facts = readList(props.items, isFact);
  return (
    <DataList.Root orientation={props.orientation === 'vertical' ? 'vertical' : 'horizontal'}>
      {keyed(facts).map(({key, item}) => (
        <DataList.Item key={key}>
          <DataList.ItemLabel>{item.label}</DataList.ItemLabel>
          <DataList.ItemValue>
            <ValueCell
              value={item.value}
              format={asValueFormat(item.format)}
              labels={item.labels}
              tones={item.tones}
              emptyText={item.emptyText}
            />
          </DataList.ItemValue>
        </DataList.Item>
      ))}
    </DataList.Root>
  );
});

export const TEXT_UI = [
  ChakraHeading,
  ChakraText,
  ChakraLink,
  ChakraBlockquote,
  ChakraCodeBlock,
  ChakraImage,
  ChakraAvatar,
  ChakraIcon,
  ChakraQrCode,
  ChakraVideo,
  ChakraAudio,
  ChakraDataList,
];
