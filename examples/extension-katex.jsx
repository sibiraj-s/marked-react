// Math with marked-katex-extension, https://github.com/UziTech/marked-katex-extension
import { createRoot } from 'react-dom/client';
import { Marked } from 'marked';
import markedKatex from 'marked-katex-extension';
import katex from 'katex';
import Markdown from 'marked-react';

import 'katex/dist/katex.min.css';

const instance = new Marked(markedKatex());

// the extension creates `inlineKatex` and `blockKatex` tokens,
// katex can only create an HTML string, which is set as the content of the element
const math = (token) => {
  const html = katex.renderToString(token.text, { displayMode: token.displayMode, throwOnError: false });
  const Tag = token.displayMode ? 'div' : 'span';

  return <Tag dangerouslySetInnerHTML={{ __html: html }} />;
};

const renderer = {
  inlineKatex: math,
  blockKatex: math,
};

const markdown = `
Inline math $c = \\pm\\sqrt{a^2 + b^2}$ in a sentence.

$$
\\int_0^1 x^2 dx
$$
`;

const root = createRoot(document.getElementById('root'));
root.render(<Markdown instance={instance} renderer={renderer} value={markdown} />);
