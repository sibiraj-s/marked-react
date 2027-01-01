import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Marked, MarkedExtension } from 'marked';

import Markdown, { MarkdownProps } from '../src/Markdown';

const render = (props: MarkdownProps) => renderToStaticMarkup(createElement(Markdown, props));

describe('Marked instance options', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should run walkTokens of the instance', () => {
    const extension: MarkedExtension = {
      walkTokens(token) {
        if (token.type === 'heading') {
          token.depth += 1;
        }
      },
    };

    const html = render({ instance: new Marked(extension), value: '# Title\n\ntext' });

    expect(html).toBe('<h2>Title</h2><p>text</p>');
  });

  it('should run the preprocess hook of the instance', () => {
    const instance = new Marked({ hooks: { preprocess: (markdown) => markdown.replace('World', 'React') } });

    expect(render({ instance, value: '# Hello World' })).toBe('<h1>Hello React</h1>');
  });

  it('should tell the hooks whether the markdown is parsed inline', () => {
    const blocks: (boolean | undefined)[] = [];
    const instance = new Marked({
      hooks: {
        preprocess(markdown) {
          blocks.push(this.block);
          return markdown;
        },
      },
    });

    render({ instance, value: 'a' });
    render({ instance, value: 'a', isInline: true });

    expect(blocks).toEqual([true, false]);
  });

  it('should run the processAllTokens hook of the instance', () => {
    const instance = new Marked({
      hooks: { processAllTokens: (tokens) => tokens.filter((token) => token.type !== 'heading') },
    });

    expect(render({ instance, value: '# Title\n\ntext' })).toBe('<p>text</p>');
  });

  it('should not run the postprocess hook of the instance', () => {
    const postprocess = vi.fn<(html: string) => string>((html) => html);
    const instance = new Marked({ hooks: { postprocess } });

    expect(render({ instance, value: 'text' })).toBe('<p>text</p>');
    expect(postprocess).not.toHaveBeenCalled();
  });

  it('should use the gfm and breaks options of the instance', () => {
    const value = 'line one\nline two ~~gone~~';

    expect(render({ value })).toBe('<p>line one\nline two <del>gone</del></p>');
    expect(render({ instance: new Marked({ breaks: true }), value })).toBe(
      '<p>line one<br/>line two <del>gone</del></p>',
    );
    expect(render({ instance: new Marked({ gfm: false }), value })).toBe('<p>line one\nline two ~~gone~~</p>');
  });

  it('should prefer the gfm and breaks props over the options of the instance', () => {
    const value = 'line one\nline two ~~gone~~';
    const instance = new Marked({ breaks: true, gfm: false });

    expect(render({ instance, value, breaks: false, gfm: true })).toBe('<p>line one\nline two <del>gone</del></p>');
  });

  it('should skip hooks and walkTokens of an async instance', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const walkTokens = vi.fn<() => Promise<void>>(async () => {});
    const instance = new Marked({ async: true, walkTokens });

    const html = render({ instance, value: '# Title' });

    expect(html).toBe('<h1>Title</h1>');
    expect(walkTokens).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('async marked instances are not supported');
  });
});
