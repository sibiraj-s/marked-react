import { cloneElement, createElement, ElementType, isValidElement, ReactElement, ReactNode } from 'react';
import type { Tokens } from 'marked';

import type ReactParser from './ReactParser';

import { joinBase } from './helpers';

export type HeadingLevels = 1 | 2 | 3 | 4 | 5 | 6;
export interface TableFlags {
  header?: boolean;
  align?: 'center' | 'left' | 'right' | null;
}

/**
 * Renders a token that marked does not know, for example one created by a marked extension.
 * Child tokens can be rendered with `this.parser`.
 */
export type TokenRenderer = (this: ReactRenderer, token: Tokens.Generic) => ReactNode;

export type CustomReactRenderer = Partial<ReactRenderer> & { [tokenType: string]: unknown };
export type RendererMethods = keyof ReactRenderer;

const reservedNames = new Set(['elementId', 'elIdList', 'parser', 'hasTokenRenderer', 'renderToken']);

export interface ReactRendererOptions {
  baseURL?: string;
  openLinksInNewTab?: boolean;
  langPrefix?: string;
  renderer?: CustomReactRenderer;
}

class ReactRenderer {
  elIdList: number[] = [];
  parser?: ReactParser;
  #options: ReactRendererOptions;
  #tokenRenderers = new Map<string, TokenRenderer>();

  constructor(options: ReactRendererOptions = {}) {
    const { renderer } = options;

    this.#options = options;

    if (renderer && typeof renderer === 'object') {
      Object.entries(renderer).forEach(([key, value]) => {
        if (reservedNames.has(key) || typeof value !== 'function') {
          return;
        }

        const rendererName = key as keyof ReactRenderer;

        // not a built-in renderer method, renders a custom token of that type
        if (!this[rendererName]) {
          this.#tokenRenderers.set(key, value as TokenRenderer);
          return;
        }

        const rendererFunction = value as (...args: unknown[]) => ReactNode;

        Object.defineProperty(this, rendererName, {
          value(this: ReactRenderer, ...args: unknown[]) {
            this.#incrementElId();
            return rendererFunction.apply(this, args);
          },
          writable: true,
          enumerable: true,
          configurable: true,
        });
      });
    }
  }

  #h<T extends ElementType>(el: T, children: ReactNode = null, props = {}): ReactElement {
    const elProps = {
      key: `marked-react-${this.elementId}`,
      suppressHydrationWarning: true,
    };

    this.#incrementElId();
    return createElement(el, { ...props, ...elProps }, children);
  }

  #incrementElId() {
    this.elIdList[this.elIdList.length - 1] += 1;
  }

  get elementId() {
    return this.elIdList.join('-');
  }

  hasTokenRenderer(type: string) {
    return this.#tokenRenderers.has(type);
  }

  renderToken(token: Tokens.Generic): ReactNode {
    const tokenRenderer = this.#tokenRenderers.get(token.type);

    if (!tokenRenderer) {
      return null;
    }

    const key = `marked-react-${this.elementId}`;
    this.#incrementElId();

    const element = tokenRenderer.call(this, token);
    return isValidElement(element) && element.key === null ? cloneElement(element, { key }) : element;
  }

  heading(children: ReactNode, level: HeadingLevels) {
    return this.#h(`h${level}`, children);
  }

  paragraph(children: ReactNode) {
    return this.#h('p', children);
  }

  link(href: string, text: ReactNode, title: string | null = null) {
    const url = joinBase(href, this.#options.baseURL);
    const target = this.#options.openLinksInNewTab ? '_blank' : null;
    return this.#h('a', text, { href: url, target, title });
  }

  image(src: string, alt: string, title: string | null = null) {
    const url = joinBase(src, this.#options.baseURL);
    return this.#h('img', null, { src: url, alt, title });
  }

  codespan(code: ReactNode, lang: string | null = null) {
    const className = lang ? `${this.#options.langPrefix}${lang}` : null;
    return this.#h('code', code, { className });
  }

  code(code: ReactNode, lang: string | undefined) {
    return this.#h('pre', this.codespan(code, lang));
  }

  blockquote(children: ReactNode) {
    return this.#h('blockquote', children);
  }

  list(children: ReactNode, ordered: boolean, start: number | undefined) {
    return this.#h(ordered ? 'ol' : 'ul', children, ordered && start !== 1 ? { start } : {});
  }

  listItem(children: ReactNode[]) {
    return this.#h('li', children);
  }

  checkbox(checked: ReactNode) {
    return this.#h('input', null, {
      type: 'checkbox',
      disabled: true,
      checked,
    });
  }

  table(children: ReactNode[]) {
    return this.#h('table', children);
  }

  tableHeader(children: ReactNode) {
    return this.#h('thead', children);
  }

  tableBody(children: ReactNode[]) {
    return this.#h('tbody', children);
  }

  tableRow(children: ReactNode[]) {
    return this.#h('tr', children);
  }

  tableCell(children: ReactNode[], flags: TableFlags) {
    const tag = flags.header ? 'th' : 'td';
    return this.#h(tag, children, { align: flags.align });
  }

  strong(children: ReactNode) {
    return this.#h('strong', children);
  }

  em(children: ReactNode) {
    return this.#h('em', children);
  }

  del(children: ReactNode) {
    return this.#h('del', children);
  }

  text(text: ReactNode) {
    return text;
  }

  html(html: ReactNode) {
    return html;
  }

  hr() {
    return this.#h('hr');
  }

  br() {
    return this.#h('br');
  }
}

export default ReactRenderer;
