// A syntax theme drawn from the site palette (see src/styles/tokens.css).
// Every foreground keeps at least 4.5:1 contrast against the code background (#0a0a0a).
/** @type {import('shiki').ThemeRegistrationRaw} */
export const shikiTheme = {
  name: 'amxgh-dark',
  type: 'dark',
  colors: {
    'editor.background': '#0a0a0a',
    'editor.foreground': '#b3b3b3',
  },
  settings: [
    { settings: { foreground: '#b3b3b3' } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#808080' } },
    {
      scope: ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.control', 'keyword.operator.new'],
      settings: { foreground: '#91a4c2' },
    },
    { scope: ['string', 'string.quoted', 'string.template', 'markup.inline.raw'], settings: { foreground: '#a9b89c' } },
    {
      scope: ['constant.numeric', 'constant.language', 'constant.character', 'support.constant', 'variable.other.constant'],
      settings: { foreground: '#c9ab8c' },
    },
    { scope: ['entity.name.function', 'support.function', 'meta.function-call'], settings: { foreground: '#d4d4d4' } },
    {
      scope: ['entity.name.type', 'entity.name.class', 'support.type', 'support.class', 'entity.other.inherited-class'],
      settings: { foreground: '#b9c5d8' },
    },
    { scope: ['variable', 'variable.parameter', 'meta.definition.variable'], settings: { foreground: '#b3b3b3' } },
    { scope: ['punctuation', 'keyword.operator', 'meta.brace', 'meta.delimiter'], settings: { foreground: '#959595' } },
    { scope: ['entity.name.tag', 'meta.tag'], settings: { foreground: '#91a4c2' } },
    { scope: ['entity.other.attribute-name'], settings: { foreground: '#c9ab8c' } },
    { scope: ['markup.heading'], settings: { foreground: '#d4d4d4' } },
    { scope: ['invalid', 'invalid.illegal'], settings: { foreground: '#d79a9a' } },
  ],
};
