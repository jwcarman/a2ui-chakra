import {useContext, useEffect, useState} from 'react';
import {MarkdownComponentContext, useMarkdownRenderer} from '@a2ui/react';
import {Box} from '@chakra-ui/react';

// Text is Markdown. The app supplies the renderer (MarkdownComponentContext, or MarkdownContext which returns
// sanitized HTML), the same contract the stock basic catalog uses.
const markdownStyles = {
  '& > :first-of-type': {marginTop: 0},
  '& > :last-of-type': {marginBottom: 0},
  // Headings use the theme's heading font (the same as the body font unless the theme sets one) and a readable measure.
  '& h1': {
    fontFamily: 'heading',
    fontSize: '4xl',
    fontWeight: 'medium',
    lineHeight: '1.1',
    letterSpacing: '-0.015em',
    marginBlock: '2',
  },
  '& h2': {
    fontFamily: 'heading',
    fontSize: '3xl',
    fontWeight: 'medium',
    lineHeight: '1.18',
    letterSpacing: '-0.01em',
    marginBlock: '2',
  },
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

/** Markdown text through the app's renderer; plain text when the app supplies none. */
export function Markdown({text}: Readonly<{text: string}>) {
  const Custom = useContext(MarkdownComponentContext);
  const render = useMarkdownRenderer();
  const [html, setHtml] = useState<string>();
  useEffect(() => {
    let live = true;
    if (!Custom && render) void Promise.resolve(render(text)).then(h => live && setHtml(h));
    return () => {
      live = false;
    };
  }, [Custom, render, text]);
  if (Custom) return <Custom markdown={text} />;
  if (!render) return <>{text}</>;
  return html == null ? null : <Box css={markdownStyles} dangerouslySetInnerHTML={{__html: html}} />;
}
