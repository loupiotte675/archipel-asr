// Lance plusieurs missions (les deux chemins) dans des iframes cachées. Outil de test.
// eval(await (await fetch('/tools/runall.js?'+Date.now())).text()); RUNALL(['id1','id2'], 1000).then(r => window.__R = r)
window.RUNALL = async (ids, t0, routes = ['clic', 'raccourci']) => { const out = []; let t = t0; window.__R = 'running';
  for (const id of ids) for (const r of routes) { const ifr = document.createElement('iframe'); ifr.style.cssText = 'position:fixed;left:0;top:0;width:420px;height:900px;opacity:0.01;pointer-events:none'; ifr.src = `/?route=${r}&t=${t++}#m=${id}`; document.body.append(ifr); await new Promise((ok) => (ifr.onload = ok)); await new Promise((ok) => setTimeout(ok, 700)); const w = ifr.contentWindow;
    try { for (const s of ['test-solver', 'sv-test', 'sv-run', 'pl-run', 'pt-run', 'm3-run', 'hv-run', 'ps-run', 'ws-run', 'lx-run', 'lx-sol', 'sec-sol', 'bk-sol', 'sup-sol', 'hack-sol']) w.eval(await (await fetch('/tools/' + s + '.js?' + Date.now())).text()); const j = JSON.parse(await w.GO(id)); out.push(`${id} ${r}: ${j.end ? 'OK' : 'FAIL ' + (j.x || '') + ' objs=' + j.objs + ' r=' + JSON.stringify(j.r).slice(0, 200)}${j.err && j.err.length ? ' ERR ' + j.err.join('|').slice(0, 200) : ''}`); } catch (e) { out.push(`${id} ${r}: EXC ${e.message}`); }
    window.__R = out.join('\n') + '\n…'; ifr.remove(); }
  window.__R = out.join('\n'); return window.__R; };
'runall ok';
