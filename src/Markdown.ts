import { createElement, Fragment } from 'react';
import { Marked, MarkedOptions, Token } from 'marked';

import ReactParser from './ReactParser';
import ReactRenderer, { ReactRendererOptions } from './ReactRenderer';

type LexerOptions = Pick<MarkedOptions, 'breaks' | 'gfm'>;

export interface MarkdownProps extends ReactRendererOptions, LexerOptions {
  value?: string;
  children?: string;
  isInline?: boolean;
  instance?: Marked;
}

const validateComponentProps = (props: MarkdownProps) => {
  if (props.value && typeof props.value !== 'string') {
    throw new TypeError(`[marked-react]: Expected value to be of type string but got ${typeof props.value}`);
  }

  if (props.children && typeof props.children !== 'string') {
    throw new TypeError(`[marked-react]: Expected children to be of type string but got ${typeof props.children}`);
  }
};

const defaultProps = {
  isInline: false,
  baseURL: undefined,
  openLinksInNewTab: true,
  langPrefix: 'language-',
  renderer: undefined,
};

const markedInstance = new Marked();

let hasWarnedAsync = false;

const warnAsyncOnce = () => {
  if (hasWarnedAsync) {
    return;
  }

  hasWarnedAsync = true;
  // eslint-disable-next-line no-console
  console.warn('[marked-react]: async marked instances are not supported, hooks and walkTokens are skipped');
};

// convert input markdown into tokens, the same way marked does before rendering
const lex = (marked: Marked, markdown: string, options: MarkedOptions, isInline: boolean): Token[] => {
  const blockType = !isInline;

  // react renders synchronously, async hooks and walkTokens cannot be awaited
  if (options.async) {
    warnAsyncOnce();
    return blockType ? marked.Lexer.lex(markdown, options) : marked.Lexer.lexInline(markdown, options);
  }

  const { hooks, walkTokens } = options;

  if (hooks) {
    hooks.options = options;
    hooks.block = blockType;
  }

  const source = hooks ? hooks.preprocess(markdown) : markdown;
  const lexer = hooks ? hooks.provideLexer(blockType) : blockType ? marked.Lexer.lex : marked.Lexer.lexInline;
  const tokens = lexer(source, options);
  const processedTokens = hooks ? hooks.processAllTokens(tokens) : tokens;

  if (walkTokens) {
    marked.walkTokens(processedTokens, walkTokens);
  }

  return processedTokens;
};

const Markdown = (props: MarkdownProps) => {
  validateComponentProps(props);

  const options = { ...defaultProps, ...props };
  const marked = options.instance ?? markedInstance;

  // lexer options, the options of the instance are kept for its extensions, hooks and tokenizer to work
  const lexerOptions: MarkedOptions = {
    ...marked.defaults,
    breaks: options.breaks ?? marked.defaults.breaks ?? false,
    gfm: options.gfm ?? marked.defaults.gfm ?? true,
  };

  const markdownString = options.value ?? options.children ?? '';
  const tokens = lex(marked, markdownString, lexerOptions, options.isInline);

  // parser options
  const parserOptions = {
    renderer: new ReactRenderer({
      renderer: options.renderer,
      baseURL: options.baseURL,
      openLinksInNewTab: options.openLinksInNewTab,
      langPrefix: options.langPrefix,
    }),
  };

  const parser = new ReactParser(parserOptions);
  const children = options.isInline ? parser.parseInline(tokens) : parser.parse(tokens);

  return createElement(Fragment, null, children);
};

export default Markdown;
