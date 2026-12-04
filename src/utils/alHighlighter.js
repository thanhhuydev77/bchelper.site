const AL_CONTROL = new Set([
  'begin',
  'end',
  'if',
  'then',
  'else',
  'for',
  'to',
  'downto',
  'do',
  'while',
  'repeat',
  'until',
  'case',
  'of',
  'exit',
  'with',
  'return',
])

const AL_KEYWORDS = new Set([
  'table',
  'tableextension',
  'page',
  'pageextension',
  'codeunit',
  'report',
  'reportextension',
  'query',
  'xmlport',
  'enum',
  'enumextension',
  'interface',
  'controladdin',
  'permissionset',
  'permissionsetextension',
  'profile',
  'entitlement',
  'namespace',
  'using',
  'extends',
  'implements',
  'procedure',
  'trigger',
  'var',
  'local',
  'internal',
  'protected',
  'event',
  'fields',
  'field',
  'keys',
  'key',
  'fieldgroups',
  'fieldgroup',
  'layout',
  'area',
  'group',
  'repeater',
  'part',
  'systempart',
  'usercontrol',
  'cuegroup',
  'grid',
  'fixed',
  'actions',
  'action',
  'actionref',
  'customaction',
  'dataset',
  'dataitem',
  'column',
  'requestpage',
  'rendering',
  'labels',
  'addfirst',
  'addlast',
  'addbefore',
  'addafter',
  'modify',
  'movefirst',
  'movelast',
  'movebefore',
  'moveafter',
  'views',
  'view',
  'value',
  'true',
  'false',
  'temporary',
  'array',
  'and',
  'or',
  'not',
  'xor',
  'in',
  'div',
  'mod',
  'as',
  'is',
  'indataset',
  'runonclient',
  'withevents',
  'suppressdispose',
  'securityfiltering',
  'database',
])

const AL_TYPES = new Set([
  'integer',
  'biginteger',
  'decimal',
  'boolean',
  'text',
  'code',
  'date',
  'time',
  'datetime',
  'duration',
  'guid',
  'option',
  'char',
  'byte',
  'blob',
  'media',
  'mediaset',
  'record',
  'recordref',
  'fieldref',
  'recordid',
  'dialog',
  'file',
  'instream',
  'outstream',
  'dictionary',
  'list',
  'jsonobject',
  'jsonarray',
  'jsontoken',
  'jsonvalue',
  'httpclient',
  'httprequestmessage',
  'httpresponsemessage',
  'httpheaders',
  'httpcontent',
  'textbuilder',
  'errorinfo',
  'datascope',
  'objecttype',
  'label',
  'variant',
  'moduleinfo',
  'isolatedstorage',
  'sessionsettings',
  'navapp',
  'reportformat',
  'textencoding',
  'executionmode',
  'securityfilter',
  'transactiontype',
  'verb',
  'secrettext',
  'cookie',
  'testpage',
  'testrequestpage',
  'notification',
  'filterpagebuilder',
  'xmldocument',
  'xmlelement',
  'xmlnode',
  'xmlnodelist',
  'xmlattribute',
  'xmlbuffer',
  'bigtext',
  'dateformula',
  'tableconnectiontype',
  'executioncontext',
])

function escapeHtml (str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function wrap (cls, rawText) {
  return `<span class="${cls}">${escapeHtml(rawText)}</span>`
}

export function isJsonCode (rawCode, hint = '') {
  if (/json/i.test(hint)) return true
  const trimmed = rawCode.trimStart()
  return trimmed.startsWith('{') || /^"[^"\n]+"\s*:/.test(trimmed)
}

function highlightJson (rawCode) {
  const tokenRe = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/g
  let out = ''
  let lastIndex = 0

  for (const match of rawCode.matchAll(tokenRe)) {
    const idx = match.index
    const tok = match[0]
    if (idx > lastIndex) {
      out += escapeHtml(rawCode.slice(lastIndex, idx))
    }

    if (tok.startsWith('/*') || tok.startsWith('//')) {
      out += wrap('al-cmt', tok)
    } else if (tok.startsWith('"')) {
      const after = rawCode.slice(idx + tok.length)
      const isKey = /^[ \t]*:/.test(after)
      out += wrap(isKey ? 'al-prop' : 'al-str', tok)
    } else if (tok === 'true' || tok === 'false' || tok === 'null') {
      out += wrap('al-kw', tok)
    } else {
      out += wrap('al-num', tok)
    }

    lastIndex = idx + tok.length
  }

  if (lastIndex < rawCode.length) {
    out += escapeHtml(rawCode.slice(lastIndex))
  }
  return out
}

function highlightAl (rawCode) {
  const tokenRe = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:''|[^'\n])*'|"(?:""|[^"\n])*"|(?:^|\n)[ \t]*#(?:if|else|elif|endif|pragma|region|endregion)\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b/g
  let out = ''
  let lastIndex = 0

  for (const match of rawCode.matchAll(tokenRe)) {
    const idx = match.index
    const tok = match[0]
    if (idx > lastIndex) {
      out += escapeHtml(rawCode.slice(lastIndex, idx))
    }

    const first = tok[0]
    if (tok.startsWith('/*') || tok.startsWith('//')) {
      out += wrap('al-cmt', tok)
    } else if (first === "'") {
      out += wrap('al-str', tok)
    } else if (first === '"') {
      out += wrap('al-prop', tok)
    } else if (tok.includes('#')) {
      const hashPos = tok.indexOf('#')
      out += escapeHtml(tok.slice(0, hashPos)) + wrap('al-dir', tok.slice(hashPos))
    } else if (/^\d/.test(tok)) {
      out += wrap('al-num', tok)
    } else {
      const lower = tok.toLowerCase()
      const before = rawCode.slice(0, idx)
      const after = rawCode.slice(idx + tok.length)

      if (AL_CONTROL.has(lower)) {
        out += wrap('al-ctrl', tok)
      } else if (AL_KEYWORDS.has(lower)) {
        out += wrap('al-kw', tok)
      } else if (AL_TYPES.has(lower)) {
        out += wrap('al-type', tok)
      } else if (/\[[ \t]*$/.test(before)) {
        out += wrap('al-attr', tok)
      } else if (after.startsWith('::')) {
        out += wrap('al-type', tok)
      } else if (/^[ \t]*\(/.test(after)) {
        out += wrap('al-fn', tok)
      } else if (/(?:^|\n)[ \t]*$/.test(before) && /^[ \t]*=(?![=>])/.test(after)) {
        out += wrap('al-prop', tok)
      } else {
        out += escapeHtml(tok)
      }
    }

    lastIndex = idx + tok.length
  }

  if (lastIndex < rawCode.length) {
    out += escapeHtml(rawCode.slice(lastIndex))
  }
  return out
}

export function highlightCode (rawCode, hint = '') {
  if (!rawCode) return ''
  return isJsonCode(rawCode, hint) ? highlightJson(rawCode) : highlightAl(rawCode)
}
