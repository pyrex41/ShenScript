// KLambda reader. It has no kernel configuration, so bin/yggdrasil-build.js
// works whatever SHEN_KERNEL holds.
import parsimmon from 'parsimmon';

const { alt, createLanguage, regexp, string } = parsimmon;

const language = createLanguage({
  whitespace: _ => regexp(/\s*/m),
  numeric:    _ => regexp(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?(?![^\s()])/).map(Number),
  textual:    _ => regexp(/[^"]*/m).trim(string('"')),
  symbolic:   _ => regexp(/[^\s()]+/).map(Symbol.for),
  value:      r => alt(r.numeric, r.textual, r.symbolic, r.form),
  form:       r => r.value.trim(r.whitespace).many().wrap(string('('), string(')')),
  file:       r => r.value.trim(r.whitespace).many()
});
const parseFile = s => language.file.tryParse(s);
const parseForm = s => parseFile(s)[0];

export { parseFile, parseForm };
