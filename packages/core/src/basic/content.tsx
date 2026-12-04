// Content components of the basic catalog: Text (Markdown), Image, Icon, Video, AudioPlayer.
import {useContext, useEffect, useState} from 'react';
import {createComponentImplementation, MarkdownComponentContext, useMarkdownRenderer} from '@a2ui/react';
import {AudioPlayerApi, IconApi, ImageApi, TextApi, VideoApi} from '@a2ui/web_core/catalogs/basic/v1';
import {Box, chakra, Flex, Image, Text} from '@chakra-ui/react';
import type {IconComponent} from '../icons';
import {useA2uiTheme} from '../theme';

// ---- content ----------------------------------------------------------------
// Text is Markdown. The app supplies the renderer (MarkdownComponentContext, or MarkdownContext which
// returns sanitized HTML), the same contract the stock basic catalog uses.
const markdownStyles = {
  '& > :first-of-type': {marginTop: 0},
  '& > :last-of-type': {marginBottom: 0},
  // Headings use the theme's heading font (the same as the body font unless the theme sets one) and a readable measure.
  '& h1': {fontFamily: 'heading', fontSize: '4xl', fontWeight: 'medium', lineHeight: '1.1', letterSpacing: '-0.015em', marginBlock: '2'},
  '& h2': {fontFamily: 'heading', fontSize: '3xl', fontWeight: 'medium', lineHeight: '1.18', letterSpacing: '-0.01em', marginBlock: '2'},
  '& h3, & h4': {fontSize: 'md', fontWeight: 'semibold', marginBlock: '2'},
  '& p': {marginBlock: '2'},
  '& ul, & ol': {paddingInlineStart: '5', marginBlock: '2'}, // the CSS reset removes list markers: put them back
  '& ul': {listStyleType: 'disc'},
  '& ol': {listStyleType: 'decimal'},
  '& li': {marginBlock: '1'},
  '& a': {color: 'colorPalette.fg', textDecoration: 'underline'},
  '& code': {fontFamily: 'mono', fontSize: 'sm', bg: 'bg.muted', paddingInline: '1', borderRadius: 'sm'},
  '& table': {borderCollapse: 'collapse'},
  '& th, & td': {border: '1px solid', borderColor: 'border', paddingBlock: '1', paddingInline: '2'},
};

function Markdown({text}: Readonly<{text: string}>) {
  const Custom = useContext(MarkdownComponentContext);
  const render = useMarkdownRenderer();
  const [html, setHtml] = useState<string>();
  useEffect(() => {
    let live = true;
    if (!Custom && render) void Promise.resolve(render(text)).then(h => live && setHtml(h));
    return () => { live = false; };
  }, [Custom, render, text]);
  if (Custom) return <Custom markdown={text} />;
  if (!render) return <>{text}</>;
  return html == null ? null : <Box css={markdownStyles} dangerouslySetInnerHTML={{__html: html}} />;
}

export const ChakraText = createComponentImplementation(TextApi, ({props}) => (
  <Text as="div" fontSize={props.variant === 'caption' ? 'sm' : 'md'} color={props.variant === 'caption' ? 'fg.muted' : undefined}>
    <Markdown text={String(props.text ?? '')} />
  </Text>
));

const IMAGE_SIZE: Record<string, Record<string, string>> = {
  icon: {boxSize: '6'},
  avatar: {boxSize: '10', rounded: 'full'},
  smallFeature: {boxSize: '24'},
  mediumFeature: {boxSize: '48'},
  largeFeature: {boxSize: '72'},
  header: {width: 'full', maxH: '64'},
};
const FIT: Record<string, string> = {contain: 'contain', cover: 'cover', fill: 'fill', none: 'none', scaleDown: 'scale-down'};
export const ChakraImage = createComponentImplementation(ImageApi, ({props, accessibilityRef}) => (
  <Image ref={accessibilityRef} src={String(props.url ?? '')} alt={String(props.description ?? '')} objectFit={FIT[props.fit ?? 'fill']} {...IMAGE_SIZE[props.variant ?? 'mediumFeature']} />
));

export const ChakraIcon = createComponentImplementation(IconApi, ({props}) => {
  // An icon is a name from the catalog's list, or `{svgPath}` with the path data of a 24x24 glyph.
  const icons = useA2uiTheme().icons;
  const name = props.name as unknown;
  const svgPath = typeof name === 'object' && name !== null ? (name as {svgPath?: unknown}).svgPath : undefined;
  if (typeof svgPath === 'string' && svgPath) {
    return (
      <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d={svgPath} />
      </svg>
    );
  }
  const label = typeof name === 'string' ? name : '';
  const Glyph = Object.hasOwn(icons, label) ? ((icons as Partial<Record<string, IconComponent>>)[label] ?? icons.fallback) : icons.fallback;
  return <Glyph aria-label={label || undefined} aria-hidden={label ? undefined : true} size={20} />;
});

export const ChakraVideo = createComponentImplementation(VideoApi, ({props}) => (
  <chakra.video controls src={String(props.url ?? '')} poster={props.posterUrl ? String(props.posterUrl) : undefined} rounded="md" width="full" />
));

export const ChakraAudioPlayer = createComponentImplementation(AudioPlayerApi, ({props}) => (
  <Flex direction="column" gap="1">
    {props.description ? <Text fontSize="sm" color="fg.muted">{String(props.description)}</Text> : null}
    <chakra.audio controls src={String(props.url ?? '')} width="full" rounded="md" />
  </Flex>
));

