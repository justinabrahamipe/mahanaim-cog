import { Fragment, type ReactNode } from 'react';

// WhatsApp-style formatting for magazine articles, so the youth team can write
// the way they already do in chats:
//   *bold*   _italic_   ~strikethrough~
//   "- " at the start of a line → bullet point
//   "> " at the start of a line → quote
//   web links become clickable
//   "[image:12 caption]" on its own line → a picture (the editor inserts these)
// Rendered as React elements, never as raw HTML, so nothing typed can inject markup.

const MARKS = { '*': 'strong', _: 'em', '~': 's' } as const;
type Mark = keyof typeof MARKS;

// Like WhatsApp: a marker opens after a space/start/bracket and is followed by a
// non-space; it closes after a non-space and before a space/end/punctuation.
// So snake_case_words and 2*3*4 are left alone.
const INLINE = /(^|[\s([{"'“‘])([*_~])(?!\s)(.+?)(?<!\s)\2(?=$|[\s.,!?;:)\]}"'”’…-])/;
const URL = /(https?:\/\/[^\s<]+[^\s<.,!?;:)\]'"”’])/g;

function renderMarks(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = text;
  let i = 0;
  while (rest) {
    const match = INLINE.exec(rest);
    if (!match) {
      out.push(rest);
      break;
    }
    const [whole, lead, mark, inner] = match;
    out.push(rest.slice(0, match.index) + lead);
    const Tag = MARKS[mark as Mark];
    const key = `${keyPrefix}-${i++}`;
    out.push(<Tag key={key}>{renderMarks(inner, key)}</Tag>);
    rest = rest.slice(match.index + whole.length);
  }
  return out;
}

/** One line of text with *bold*, _italic_, ~strike~ and clickable links. */
export function renderInline(text: string, keyPrefix = 'i'): ReactNode[] {
  return text.split(URL).map((part, index) =>
    index % 2 === 1 ? (
      <a key={`${keyPrefix}-u${index}`} href={part} target="_blank" rel="noopener noreferrer">
        {part}
      </a>
    ) : (
      <Fragment key={`${keyPrefix}-t${index}`}>{renderMarks(part, `${keyPrefix}-t${index}`)}</Fragment>
    )
  );
}

// A picture placed in the text: a line on its own like "[image:12]" or
// "[image:12 A caption]". The editor's Insert picture button writes these.
const IMAGE_LINE = /^\s*\[image:(\d+)(?:\s+([^\]]*?))?\s*\]\s*$/;

/** Ids of pictures placed in the text, in order. */
export function inlineImageIds(body: string): number[] {
  return body
    .split(/\r?\n/)
    .map((line) => IMAGE_LINE.exec(line))
    .filter((match): match is RegExpExecArray => Boolean(match))
    .map((match) => Number(match[1]));
}

type Block =
  | { kind: 'image'; id: number; caption: string }
  | { kind: 'p'; text: string }
  | { kind: 'quote'; lines: string[] }
  | { kind: 'list'; items: string[] };

/** Splits an article body into paragraphs, bullet lists and quotes. Each line is its own paragraph. */
export function parseBlocks(body: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const image = IMAGE_LINE.exec(line);
    if (image) {
      blocks.push({ kind: 'image', id: Number(image[1]), caption: image[2]?.trim() ?? '' });
      continue;
    }
    const bullet = /^\s*[-•]\s+(.*)$/.exec(line);
    const quote = /^\s*>\s?(.*)$/.exec(line);
    const last = blocks[blocks.length - 1];
    if (bullet) {
      if (last?.kind === 'list') last.items.push(bullet[1]);
      else blocks.push({ kind: 'list', items: [bullet[1]] });
    } else if (quote) {
      if (last?.kind === 'quote') last.lines.push(quote[1]);
      else blocks.push({ kind: 'quote', lines: [quote[1]] });
    } else {
      blocks.push({ kind: 'p', text: line.trim() });
    }
  }
  return blocks;
}

/** Plain text with the formatting symbols removed, for excerpts and page descriptions. */
export function stripFormatting(text: string): string {
  let out = text
    .split(/\r?\n/)
    .filter((line) => !IMAGE_LINE.test(line))
    .join('\n')
    .replace(/^\s*(?:[-•]|>)\s?/gm, '');
  const global = new RegExp(INLINE.source, 'g');
  for (let previous = ''; previous !== out; ) {
    previous = out;
    out = out.replace(global, '$1$3');
  }
  return out;
}
