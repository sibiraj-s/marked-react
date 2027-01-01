// GitHub style alerts with marked-alert, https://github.com/bent10/marked-extensions/tree/main/packages/alert
import { createRoot } from 'react-dom/client';
import { Marked } from 'marked';
import markedAlert from 'marked-alert';
import Markdown from 'marked-react';

const instance = new Marked(markedAlert());

const renderer = {
  // the extension turns a blockquote that starts with [!NOTE], [!TIP], [!WARNING]... into an `alert` token
  alert(token) {
    const { variant, title } = token.meta;

    return (
      <div className={`markdown-alert markdown-alert-${variant}`}>
        <p className="markdown-alert-title">{title}</p>
        {this.parser.parse(token.tokens)}
      </div>
    );
  },
};

const markdown = `
> [!NOTE]
> Highlights information that users should take into account.

> [!WARNING]
> Critical content demanding **immediate** attention.
`;

const root = createRoot(document.getElementById('root'));
root.render(<Markdown instance={instance} renderer={renderer} value={markdown} />);
