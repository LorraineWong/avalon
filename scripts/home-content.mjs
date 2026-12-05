// Localize the readable homepage using the same structure in every language.
// English remains in the source document; other languages are build-only copy.
export function localizeHome(html, language, copy) {
  if (language.id === 'en') return html;
  const translated = copy[language.id];
  const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const anchors = {players: 'players', merlin: 'role-merlin', percival: 'role-percival', assassin: 'role-assassin'};
  const used = new Set();
  const result = html.replace(/(<([a-z][\w-]*)\b[^>]*\bdata-home-copy="([^"]+)"[^>]*>)([\s\S]*?)(<\/\2>)/g, (match, open, tag, key, original, close) => {
    const text = translated?.[key];
    if (typeof text !== 'string' || !text.trim()) throw Error('Missing homepage content: ' + language.id + '/' + key);
    used.add(key);
    const links = new Set();
    const content = escape(text).replace(/\{\{([^|{}]+)\|([^{}]+)\}\}/g, (match, name, label) => {
      if (!Object.hasOwn(anchors, name) || key !== 'playersText' || !label.trim()) throw Error('Invalid homepage link: ' + language.id + '/' + name);
      links.add(name);
      return '<a href="how-to-play/' + language.route + '/#' + anchors[name] + '">' + label + '</a>';
    });
    if (content.includes('{{') || content.includes('}}')) throw Error('Unresolved homepage link: ' + language.id + '/' + key);
    if (key === 'playersText' && links.size !== Object.keys(anchors).length) throw Error('Missing homepage guide links: ' + language.id);
    return open + content + close;
  });
  if (!used.size || Object.keys(translated).some(key => !used.has(key))) throw Error('Homepage content keys do not match: ' + language.id);
  return result;
}
