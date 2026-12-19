import hljs from 'highlight.js/lib/core';
import typescript from 'highlight.js/lib/languages/typescript';

hljs.registerLanguage('typescript', typescript);
// Only parse the property header. Event descriptions and folded lines are text.
hljs.registerLanguage('ical', () => ({
  contains: [{
    begin: /^[A-Z][A-Z0-9-]*(?=[;:])/,
    beginScope: 'keyword',
    end: /:|$/,
    contains: [
      {scope: 'attr', match: /[A-Z-]+(?==)/},
      {scope: 'string', match: /"[^"\r\n]*"|[^;=:\r\n]+/}
    ]
  }]
}));

export function highlight(source: string, language: 'typescript' | 'ical') {
  // HTML parsing normalizes CRLF. Preserve the original iCalendar line endings.
  return hljs.highlight(source, {language}).value.replace(/\r/g, '&#13;');
}
