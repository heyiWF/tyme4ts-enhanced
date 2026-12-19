import assert from 'node:assert/strict';
import {highlight} from '../docs/wiki-highlight.mjs';

describe('Wiki syntax highlighting', () => {
  it('colors TypeScript tokens and escapes markup in the source', () => {
    const html = highlight("const day = SolarDay.fromYmd(2026, 4, 5); // <br>", 'typescript');
    assert.match(html, /class="hljs-keyword">const</);
    assert.match(html, /class="hljs-title function_">fromYmd</);
    assert.match(html, /class="hljs-comment">\/\/ &lt;br&gt;</);
  });

  it('preserves folded ICS text and does not parse event content as markup', () => {
    const source = 'DTSTART;VALUE=DATE:20270405\r\nSUMMARY:<b>清明节</b>\r\n 续行\r\n';
    const html = highlight(source, 'ical');
    assert.match(html, /class="hljs-keyword">DTSTART</);
    assert.match(html, /class="hljs-attr">VALUE</);
    assert.match(html, /&lt;b&gt;清明节&lt;\/b&gt;/);
    assert.equal(html.replace(/<\/?span[^>]*>/g, '').replaceAll('&#13;', '\r')
      .replaceAll('&lt;', '<').replaceAll('&gt;', '>'), source);
  });
});
