// The basic catalog's content components, rendered by the Chakra catalog's Text, Image, Avatar, Icon, Video and Audio.
import {createComponentImplementation} from '@a2ui/react';
import {AudioPlayerApi, IconApi, ImageApi, TextApi, VideoApi} from '@a2ui/web_core/catalogs/basic/v1';
import {AudioView, AvatarView, IconView, ImageFrame, TextView, VideoView} from '../chakra/text';
import type {ImageBox} from '../chakra/text';
import {passOn} from './pass';

/** A caption is Text at size sm. */
export const BasicText = createComponentImplementation(TextApi, ({props, ...rest}) => (
  <TextView {...passOn(rest)} props={{text: props.text, size: props.variant === 'caption' ? 'sm' : undefined}} />
));

// The basic catalog's image boxes. The features are the Chakra Image's sm, md and lg squares; an icon is a 1.5rem
// square and a header a full-width banner, which the Chakra Image's three sizes do not have. A Map, so an unexpected
// string can never hit an inherited key.
const IMAGE_BOX = new Map<unknown, ImageBox>([
  ['icon', {boxSize: '6'}],
  ['smallFeature', {boxSize: '24'}],
  ['mediumFeature', {boxSize: '48'}],
  ['largeFeature', {boxSize: '72'}],
  ['header', {width: 'full', maxH: '64'}],
]);

/** An image in the basic variant's box (mediumFeature by default); the avatar variant is an Avatar named by the description. */
export const BasicImage = createComponentImplementation(ImageApi, ({props, ...rest}) => {
  if (props.variant === 'avatar')
    return <AvatarView {...passOn(rest)} props={{name: props.description, url: props.url}} />;
  return (
    <ImageFrame
      url={props.url}
      alt={props.description}
      fit={props.fit}
      box={IMAGE_BOX.get(props.variant) ?? {boxSize: '48'}}
      imageRef={rest.accessibilityRef}
    />
  );
});

/** A named icon is the Chakra Icon. The basic catalog also takes `{svgPath}`, the path data of a 24x24 glyph, which only it can draw. */
export const BasicIcon = createComponentImplementation(IconApi, ({props, ...rest}) => {
  const name = props.name as unknown;
  const svgPath = typeof name === 'object' && name !== null ? (name as {svgPath?: unknown}).svgPath : undefined;
  if (typeof svgPath === 'string' && svgPath) {
    return (
      <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d={svgPath} />
      </svg>
    );
  }
  return <IconView {...passOn(rest)} props={{name: typeof name === 'string' ? name : ''}} />;
});

export const BasicVideo = createComponentImplementation(VideoApi, ({props, ...rest}) => (
  <VideoView {...passOn(rest)} props={{url: props.url, poster: props.posterUrl}} />
));

export const BasicAudioPlayer = createComponentImplementation(AudioPlayerApi, ({props, ...rest}) => (
  <AudioView {...passOn(rest)} props={{url: props.url, title: props.description}} />
));
