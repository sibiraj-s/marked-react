// Emoji shortcodes with marked-emoji, https://github.com/UziTech/marked-emoji
import { createRoot } from 'react-dom/client';
import { Marked } from 'marked';
import { markedEmoji } from 'marked-emoji';
import Markdown from 'marked-react';

const emojis = {
  heart: '❤️',
  tada: '🎉',
  octocat: 'https://github.githubassets.com/images/icons/emoji/octocat.png',
};

const instance = new Marked(markedEmoji({ emojis }));

const renderer = {
  // the extension creates an `emoji` token with the name and the value of the emoji
  emoji(token) {
    if (token.emoji.startsWith('https://')) {
      return <img className="emoji" alt={token.name} src={token.emoji} width="20" height="20" />;
    }

    return (
      <span role="img" aria-label={token.name}>
        {token.emoji}
      </span>
    );
  },
};

const markdown = 'I :heart: marked-react! :tada: :octocat:';

const root = createRoot(document.getElementById('root'));
root.render(<Markdown instance={instance} renderer={renderer} value={markdown} />);
