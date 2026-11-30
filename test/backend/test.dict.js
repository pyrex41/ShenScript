import { equal, ok } from 'node:assert';
import backend from '../../lib/backend.js';
import kernel from '../../lib/kernel.js';
import frontend from '../../lib/frontend.node.js';
import scriptsConfig from '../../scripts/config.js';

// lib/overrides.js replaces the whole dict.kl layer with a Map, so the 43.5
// bucket rule (shen.dict-index) is never reached. Entries written on either side
// of that boundary must still be visible on the other.
describe('native dict and kernel property functions', () => {
  let $;
  before(async () => { $ = await frontend(await kernel(backend())); });

  const run = async source => $.exec(source);

  it('boots the selected kernel', async () => {
    equal(scriptsConfig.kernelVersion, await run('(version)'));
  });

  it('reads entries from the kernel get, arity and unput after native writes', async () => {
    equal(7, await run('(do (put dict-probe colour 7 (value *property-vector*)) (get dict-probe colour (value *property-vector*)))'));
    equal(2, await run('(do (put dict-arity-probe arity 2 (value *property-vector*)) (arity dict-arity-probe))'));
    equal('gone', await run('(do (unput dict-probe colour (value *property-vector*)) (trap-error (get dict-probe colour (value *property-vector*)) (/. E "gone")))'));
  });

  it('reads natively what kernel definitions write', async () => {
    await run('(define dict-defined X Y Z -> X)');
    equal(3, await run('(arity dict-defined)'));
    ok(await run('(element? dict-defined (map (fn fst) (shen.dict-fold (/. K V Acc [(@p K V) | Acc]) (value *property-vector*) [])))') === $.s`true`);
    equal(3, await run('(get dict-defined arity (value *property-vector*))'));
  });

  it('keeps a size-1 dictionary consistent across insert, lookup and removal', async () => {
    equal(3, await run('(let D (shen.dict 1) (do (shen.dict-> D a 1) (shen.dict-> D b 2) (+ (shen.<-dict D a) (shen.<-dict D b))))'));
    equal(1, await run('(let D (shen.dict 1) (do (shen.dict-> D a 1) (shen.dict-> D b 2) (shen.dict-rm D a) (shen.dict-count D)))'));
  });
});
