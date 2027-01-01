import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Marked, TokenizerAndRendererExtension, Tokens } from 'marked';

import Markdown, { MarkdownProps, TokenRenderer } from '../src';

const render = (props: MarkdownProps) => renderToStaticMarkup(createElement(Markdown, props));

// inline extension without child tokens: $x^2$
const math: TokenizerAndRendererExtension = {
  name: 'math',
  level: 'inline',
  start: (src) => src.indexOf('$'),
  tokenizer(src) {
    const match = /^\$([^$\n]+?)\$/.exec(src);
    return match ? { type: 'math', raw: match[0], text: match[1] } : undefined;
  },
  renderer: (token) => `<span class="html-math">${token.text}</span>`,
};

// inline extension with child tokens: ==marked **text**==
const highlight: TokenizerAndRendererExtension = {
  name: 'highlight',
  level: 'inline',
  start: (src) => src.indexOf('=='),
  tokenizer(src) {
    const match = /^==([^=\n]+?)==/.exec(src);
    return match
      ? { type: 'highlight', raw: match[0], text: match[1], tokens: this.lexer.inlineTokens(match[1]) }
      : undefined;
  },
  renderer: () => '',
};

// block extension with child tokens: :::note\ncontent\n:::
const note: TokenizerAndRendererExtension = {
  name: 'note',
  level: 'block',
  start: (src) => src.indexOf(':::'),
  tokenizer(src) {
    const match = /^:::note\n([\s\S]+?)\n:::(?:\n|$)/.exec(src);
    return match
      ? { type: 'note', raw: match[0], text: match[1], tokens: this.lexer.blockTokens(match[1]) }
      : undefined;
  },
  renderer: () => '',
};

const mathRenderer: TokenRenderer = (token) => createElement('span', { className: 'math' }, token.text);

describe('Marked extensions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should render the tokens of an inline extension with a custom renderer', () => {
    const instance = new Marked({ extensions: [math] });
    const html = render({ instance, value: 'Euler: $e^x$ and **bold**', renderer: { math: mathRenderer } });

    expect(html).toBe('<p>Euler: <span class="math">e^x</span> and <strong>bold</strong></p>');
  });

  it('should render the tokens of an extension in inline mode', () => {
    const instance = new Marked({ extensions: [math] });
    const html = render({ instance, isInline: true, value: '$a$ + $b$', renderer: { math: mathRenderer } });

    expect(html).toBe('<span class="math">a</span> + <span class="math">b</span>');
  });

  it('should render the tokens of an extension inside other tokens', () => {
    const instance = new Marked({ extensions: [math] });
    const value = '- item $a$\n\n| head |\n| --- |\n| **$b$** |';
    const html = render({ instance, value, renderer: { math: mathRenderer } });

    expect(html).toContain('<li>item <span class="math">a</span></li>');
    expect(html).toContain('<td><strong><span class="math">b</span></strong></td>');
  });

  it('should render child tokens of an inline extension with the parser', () => {
    const highlightRenderer: TokenRenderer = function highlightRenderer(token) {
      return createElement('mark', null, this.parser?.parseInline(token.tokens));
    };

    const instance = new Marked({ extensions: [highlight] });
    const html = render({
      instance,
      value: 'some ==marked **text**== here',
      renderer: { highlight: highlightRenderer },
    });

    expect(html).toBe('<p>some <mark>marked <strong>text</strong></mark> here</p>');
  });

  it('should render child tokens of a block extension with the parser', () => {
    const noteRenderer: TokenRenderer = function noteRenderer(token) {
      return createElement('aside', null, this.parser?.parse(token.tokens ?? []));
    };

    const instance = new Marked({ extensions: [note] });
    const html = render({
      instance,
      value: '# Title\n\n:::note\nHello *there*\n\n- one\n:::\n\nafter',
      renderer: { note: noteRenderer },
    });

    expect(html).toBe('<h1>Title</h1><aside><p>Hello <em>there</em></p><ul><li>one</li></ul></aside><p>after</p>');
  });

  it('should not require keys on the elements of custom tokens', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const instance = new Marked({ extensions: [math] });

    render({ instance, value: '$a$ $b$ $c$', renderer: { math: mathRenderer } });

    expect(error).not.toHaveBeenCalled();
  });

  it('should keep the key set by the renderer of a custom token', () => {
    const keys: string[] = [];
    const keyed: TokenRenderer = function keyed(token) {
      keys.push(this.elementId);
      return createElement('span', { key: this.elementId }, token.text);
    };

    const instance = new Marked({ extensions: [math] });
    const html = render({ instance, value: '$a$ $b$', renderer: { math: keyed } });

    expect(html).toBe('<p><span>a</span> <span>b</span></p>');
    expect(new Set(keys).size).toBe(2);
  });

  it('should accept non element return values from the renderer of a custom token', () => {
    const instance = new Marked({ extensions: [math] });

    expect(render({ instance, value: 'a $b$ c', renderer: { math: (token: Tokens.Generic) => token.text } })).toBe(
      '<p>a b c</p>',
    );
    expect(render({ instance, value: 'a $b$ c', renderer: { math: () => null } })).toBe('<p>a  c</p>');
  });

  it('should warn and skip a custom token without a renderer', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const instance = new Marked({ extensions: [math] });
    const html = render({ instance, value: 'Euler: $e^x$ end' });

    expect(html).toBe('<p>Euler:  end</p>');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('No renderer found for the token "math"');
  });

  it('should never use the html renderer of an extension', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const instance = new Marked({ extensions: [math] });

    expect(render({ instance, value: '$a$' })).not.toContain('html-math');
    expect(render({ instance, value: '$a$', renderer: { math: mathRenderer } })).not.toContain('html-math');
    expect(warn).toHaveBeenCalled();
  });

  it('should not treat custom token renderers as built-in renderer overrides', () => {
    const html = render({ value: '# Title', renderer: { math: mathRenderer, notAFunction: 'x' } });

    expect(html).toBe('<h1>Title</h1>');
  });

  it('should support extensions added with use()', () => {
    const instance = new Marked();
    instance.use({ extensions: [math] });

    expect(render({ instance, value: '$a$', renderer: { math: mathRenderer } })).toBe(
      '<p><span class="math">a</span></p>',
    );
  });

  it('should walk the child tokens of an extension', () => {
    const types: string[] = [];
    const instance = new Marked({ extensions: [highlight], walkTokens: (token) => void types.push(token.type) });

    render({ instance, value: '==a **b**==', renderer: { highlight: () => null } });

    expect(types).toEqual(['paragraph', 'highlight', 'text', 'strong', 'text']);
  });
});
