# marked-react

> Render Markdown as React components using [marked].

[![Tests](https://github.com/sibiraj-s/marked-react/actions/workflows/tests.yml/badge.svg)](https://github.com/sibiraj-s/marked-react/actions/workflows/tests.yml)
[![Version](https://badgen.net/npm/v/marked-react)](https://npmjs.com/marked-react)
[![License](https://badgen.net/npm/license/marked-react)](https://github.com/sibiraj-s/marked-react/blob/master/LICENSE)

## TL;DR

- Uses [marked](https://marked.js.org/) to parse markdown
- Renders actual react elements instead of using `dangerouslySetInnerHTML`
- HTML in markdown is rendered as plain text

[Demo]

## Installation

```bash
$ npm i marked-react
```

## Usage

```js
import ReactDOM from 'react-dom';
import Markdown from 'marked-react';

const domContainer = document.getElementById('root');
const root = ReactDOM.createRoot(domContainer);
root.render(<Markdown># Hello world!</Markdown>);
```

### Component Props

- **value**[`string`] - Markdown content.
- **baseURL** [`string`] - A prefix url for any relative link.
- **openLinksInNewTab** [`boolean`] - Attribute `target=_blank` will be added to link elements
- **langPrefix** [`string`] - A string to prefix the className in a `<code>` block. Useful for syntax highlighting. Defaults to `language-`.
- **breaks** [`boolean`] - Add `br` tag on single line breaks. Requires `gfm` to be `true`
- **gfm** [`boolean`] - Use approved [Github Flavoured Markdown](https://github.github.com/gfm/)
- **isInline**[`boolean`] - Parse [inline](https://marked.js.org/using_advanced#inline) markdown.
- **renderer** [`object`] - Custom renderer. Override how an element is rendered, or render the tokens of a marked extension.
- **instance** [`Marked`] - A custom [marked instance](https://marked.js.org/using_advanced#instance), to use marked extensions, hooks, `walkTokens` or a custom tokenizer.

## Syntax highlight code blocks

An example with [react-lowlight]

```js
import ReactDOM from 'react-dom';
import Markdown from 'marked-react';
import Lowlight from 'react-lowlight';
import javascript from 'highlight.js/lib/languages/javascript';

Lowlight.registerLanguage('js', javascript);

const renderer = {
  code(snippet, lang) {
    return <Lowlight key={this.elementId} language={lang} value={snippet} />;
  },
};

const markdown = 'console.log("Hello world!")';

const domContainer = document.getElementById('root');
const root = ReactDOM.createRoot(domContainer);
root.render(<Markdown value={markdown} renderer={renderer} />);
```

Some awesome options available to highlight code

- [react-syntax-highlighter]
- [react-lowlight]
- [react-refractor]

## Marked extensions

Pass a [marked instance](https://marked.js.org/using_advanced#instance) to use [marked extensions](https://marked.js.org/using_pro#extensions). The tokenizer, `walkTokens` and the `preprocess` and `processAllTokens` hooks of the instance are used as is.

The renderer of a marked extension returns an HTML string, which cannot be rendered as a React element. Add a method named after the token type to the `renderer` to render the token with React instead.

```js
import { Marked } from 'marked';
import Markdown from 'marked-react';

// highlights text, ==like this==
const highlight = {
  name: 'highlight',
  level: 'inline',
  start: (src) => src.indexOf('=='),
  tokenizer(src) {
    const match = /^==([^=\n]+?)==/.exec(src);

    if (match) {
      return {
        type: 'highlight',
        raw: match[0],
        text: match[1],
        tokens: this.lexer.inlineTokens(match[1]),
      };
    }
  },
};

const instance = new Marked({ extensions: [highlight] });

const renderer = {
  // called with the token, child tokens can be rendered with `this.parser`
  highlight(token) {
    return <mark>{this.parser.parseInline(token.tokens)}</mark>;
  },
};

root.render(<Markdown instance={instance} renderer={renderer} value="Some ==highlighted **text**==" />);
```

- Use `this.parser.parseInline(tokens)` for inline tokens and `this.parser.parse(tokens)` for block tokens. Write the renderer as a method or a `function`, an arrow function has no `this`.
- A token without a renderer is not rendered, and a warning is logged.
- The `gfm` and `breaks` options of the instance are used, unless they are set as props.
- Async instances are not supported, since React renders synchronously. The `postprocess` hook is not called, since no HTML string is created.
- In TypeScript, use the `TokenRenderer` type for these methods.

Examples with some of the marked extensions

- [marked-katex-extension](./examples/extension-katex.jsx)
- [marked-alert](./examples/extension-alert.jsx)
- [marked-footnote](./examples/extension-footnote.jsx)
- [marked-emoji](./examples/extension-emoji.jsx)

Extensions that only change the HTML renderer of marked, like `marked-gfm-heading-id`, have no effect. Override the matching method of the `renderer` instead.

[marked]: https://marked.js.org/
[demo]: https://sibiraj-s.github.io/marked-react/
[react-lowlight]: https://github.com/rexxars/react-lowlight
[react-refractor]: https://github.com/rexxars/react-refractor
[react-syntax-highlighter]: https://github.com/react-syntax-highlighter/react-syntax-highlighter
