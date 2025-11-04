export type JsInputKind = 'nums_target' | 'array_only' | 'string_param' | 'two_params' | 'tree' | 'graph' | 'oop' | 'raw'

function jsListHelpers(): string {
  return [
    'function ListNode(val, next){ this.val = (val===undefined?0:val); this.next = (next===undefined?null:next); }',
    'function arrToList(arr){ if(!Array.isArray(arr)) return arr; let dummy=new ListNode(0), cur=dummy; for(const v of arr){ cur.next=new ListNode(v); cur=cur.next; } return dummy.next; }',
    'function listToArray(node){ const out=[]; let n=node; const limit=10000; let c=0; while(n && c<limit){ out.push(n.val); n=n.next; c++; } return out; }',
    'function normalizeResult(x){ try { if (x && typeof x===\'object\' && (\'val\' in x) && (\'next\' in x)) return listToArray(x); if (Array.isArray(x) && x.length && x[0] && typeof x[0]===\'object\' && (\'val\' in x[0])) return x.map(listToArray); } catch {} return x; }',
  ].join('\n')
}

function callCandidateFunctionJS(candidates: string[]): string {
  return [
    'function tryCall(fnName, a, b){',
    '  let res;',
    '  try { const inst = new Solution(); res = inst[fnName] ? inst[fnName](a, b) : undefined; } catch { try { res = (typeof eval(fnName)===\'function\') ? eval(fnName)(a, b) : undefined; } catch { res = undefined; } }',
    '  return res;',
    '}',
    `const __candidates = ${JSON.stringify(candidates)};`,
    'function invokeCandidates(a, b){ let out; for (let i=0;i<__candidates.length;i++){ out = tryCall(__candidates[i], a, b); if (!(out === null || typeof out === \"undefined\")) break; } return out; }',
  ].join('\n')
}

export function buildHarnessJS(
  kind: JsInputKind,
  params: { nums?: number[]; target?: number; arr?: any[]; a?: any; b?: any; str?: string; tree?: any; graph?: { n?: number; edges?: Array<[number, number]>; adj?: number[][] }; oop?: { className?: string; ctorArgs?: any[]; method?: string; args?: any[] } },
  candidates: string[],
  primaryFnName: string
): string {
  if (kind === 'nums_target') {
    const nums = JSON.stringify(params.nums ?? [])
    const target = JSON.stringify(params.target ?? 0)
    return `\n;(() => {\n  const nums = ${nums};\n  const target = ${target};\n  let res;\n  try { const inst = new Solution(); res = inst.${primaryFnName}(nums, target); } catch { try { res = ${primaryFnName}(nums, target); } catch { res = null; } }\n  console.log(JSON.stringify(res === undefined ? null : res));\n})();\n`
  }
  if (kind === 'array_only') {
    const arr = JSON.stringify(params.arr ?? [])
    return `\n;(() => {\n  const arr = ${arr};\n  let res;\n  try { const inst = new Solution(); res = inst.${primaryFnName}(arr); } catch { try { res = ${primaryFnName}(arr); } catch { res = null; } }\n  console.log(JSON.stringify(res === undefined ? null : res));\n})();\n`
  }
  if (kind === 'two_params') {
    const a = JSON.stringify(params.a)
    const b = JSON.stringify(params.b)
    return [
      '',
      ';(() => {',
      `  const a = ${a};`,
      `  const b = ${b};`,
      `  ${jsListHelpers()}`,
      `  ${callCandidateFunctionJS(candidates)}`,
      '  function isNumArray(v){ return Array.isArray(v) && v.every(x=>typeof x===\'number\') }',
      '  let res = invokeCandidates(a, b);',
      '  if (res === null || typeof res === \"undefined\") {',
      '    const aa = isNumArray(a) ? arrToList(a) : a;',
      '    const bb = isNumArray(b) ? arrToList(b) : b;',
      '    res = invokeCandidates(aa, bb);',
      '  }',
      '  const out = normalizeResult(res);',
      '  console.log(JSON.stringify(out === undefined ? null : out));',
      '})();',
      '',
    ].join('\n')
  }
  if (kind === 'string_param') {
    const s = JSON.stringify(params.str ?? '')
    return `\n;(() => {\n  const param = ${s};\n  let res;\n  try { const inst = new Solution(); res = inst.${primaryFnName}(param); } catch { try { res = ${primaryFnName}(param); } catch { res = null; } }\n  console.log(JSON.stringify(res === undefined ? null : res));\n})();\n`
  }
  if (kind === 'tree') {
    const tree = JSON.stringify(params.tree ?? null)
    return [
      '',
      ';(() => {',
      '  function TreeNode(val,left,right){ this.val = (val===undefined?0:val); this.left = (left===undefined?null:left); this.right = (right===undefined?null:right); }',
      '  function arrayToTree(arr){ if(!arr) return null; const nodes = arr.map(v => (v===null||v===undefined)?null:new TreeNode(v)); let i=0; for(let j=1;j<nodes.length;j+=2){ if(nodes[i]){ nodes[i].left = nodes[j]||null; nodes[i].right = nodes[j+1]||null; } i++; } return nodes[0]||null; }',
      '  function treeToArray(root){ const out=[]; const q=[root]; const limit=10000; let c=0; while(q.length && c<limit){ const n=q.shift(); if(!n){ out.push(null); } else { out.push(n.val); q.push(n.left); q.push(n.right); } c++; } while(out.length && out[out.length-1]==null) out.pop(); return out; }',
      `  const root = arrayToTree(${tree});`,
      `  let res;`,
      '  try { const inst = new Solution(); if (typeof inst["' + primaryFnName + '"] === "function") res = inst["' + primaryFnName + '"](root); else res = ' + primaryFnName + '(root); } catch { try { res = ' + primaryFnName + '(root); } catch { res = null; } }',
      '  const out = (res && typeof res === "object" && ("left" in res || "right" in res)) ? treeToArray(res) : res;',
      '  console.log(JSON.stringify(out === undefined ? null : out));',
      '})();',
      '',
    ].join('\n')
  }
  if (kind === 'graph') {
    const n = JSON.stringify(params.graph?.n ?? null)
    const edges = JSON.stringify(params.graph?.edges ?? [])
    const adj = JSON.stringify(params.graph?.adj ?? null)
    return [
      '',
      ';(() => {',
      '  function buildAdjFromEdges(n, edges){ const g=Array.from({length:n},()=>[]); for(const [u,v] of edges){ g[u].push(v); g[v]?.push?.(u); } return g; }',
      `  const N = ${n};`,
      `  const EDGES = ${edges};`,
      `  const ADJ = ${adj};`,
      '  const graph = (ADJ && Array.isArray(ADJ)) ? ADJ : (N !== null ? buildAdjFromEdges(N, EDGES) : null);',
      '  let res;',
      '  try { const inst = new Solution(); if (typeof inst["' + primaryFnName + '"] === "function") res = inst["' + primaryFnName + '"](graph); else res = ' + primaryFnName + '(graph); } catch { try { res = ' + primaryFnName + '(graph); } catch { res = null; } }',
      '  console.log(JSON.stringify(res === undefined ? null : res));',
      '})();',
      '',
    ].join('\n')
  }
  if (kind === 'oop') {
    const className = JSON.stringify(params.oop?.className ?? 'Solution')
    const ctorArgs = JSON.stringify(params.oop?.ctorArgs ?? [])
    const method = JSON.stringify(params.oop?.method ?? primaryFnName)
    const args = JSON.stringify(params.oop?.args ?? [])
    return [
      '',
      ';(() => {',
      '  function call(){',
      '    const clsName = ' + className + ';',
      '    const ctorArgs = ' + ctorArgs + ';',
      '    const method = ' + method + ';',
      '    const args = ' + args + ';',
      '    let C = null; try { C = eval(clsName); } catch { C = (typeof Solution !== "undefined" ? Solution : null); }',
      '    if (!C) { return null; }',
      '    const inst = new C(...ctorArgs);',
      '    if (method && typeof inst[method] === "function") return inst[method](...args);',
      '    try { const fn = eval(' + JSON.stringify(primaryFnName) + '); if (typeof fn === "function") return fn(...args); } catch {}',
      '    return null;',
      '  }',
      '  let res = null; try { res = call(); } catch { res = null; }',
      '  console.log(JSON.stringify(res === undefined ? null : res));',
      '})();',
      '',
    ].join('\n')
  }
  return `\n;(() => { try { let res; try { const inst = new Solution(); res = inst.${primaryFnName}(); } catch { res = ${primaryFnName}(); } console.log(JSON.stringify(res === undefined ? null : res)); } catch(e){ console.log(''); } })();\n`
}


