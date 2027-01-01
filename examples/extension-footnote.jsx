// Footnotes with marked-footnote, https://github.com/bent10/marked-extensions/tree/main/packages/footnote
import { createRoot } from 'react-dom/client';
import { Marked } from 'marked';
import markedFootnote from 'marked-footnote';
import Markdown from 'marked-react';

const renderer = {
  // reference to a footnote in the text
  footnoteRef(token) {
    return (
      <sup>
        <a id={`footnote-ref-${token.label}`} href={`#footnote-${token.label}`}>
          {token.id}
        </a>
      </sup>
    );
  },

  // list of all the footnotes, added once to the document
  footnotes(token) {
    return (
      <section className="footnotes">
        <ol>
          {token.items.map((footnote) => (
            <li key={footnote.label} id={`footnote-${footnote.label}`}>
              {this.parser.parse(footnote.content)}
              <a href={`#footnote-ref-${footnote.label}`}>↩</a>
            </li>
          ))}
        </ol>
      </section>
    );
  },

  // the footnotes are rendered in the list, not where they are defined
  footnote() {
    return null;
  },
};

const markdown = `
Here is a footnote reference[^1], and another one[^note].

[^1]: The first footnote.
[^note]: A footnote with **formatting**.
`;

const Footnotes = ({ value }) => {
  // the extension numbers the footnotes of an instance, use a new instance for each render
  const instance = new Marked(markedFootnote());

  return <Markdown instance={instance} renderer={renderer} value={value} />;
};

const root = createRoot(document.getElementById('root'));
root.render(<Footnotes value={markdown} />);
