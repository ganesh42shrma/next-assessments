export type PyInputKind = 'nums_target' | 'array_only' | 'string_param' | 'two_params' | 'tree' | 'graph' | 'oop' | 'raw'

function pyListHelpers(): string {
  return [
    'class ListNode:',
    '    def __init__(self, val=0, next=None):',
    '        self.val = val',
    '        self.next = next',
    'def arr_to_list(arr):',
    '    if not isinstance(arr, list):',
    '        return arr',
    '    dummy = ListNode(0)',
    '    cur = dummy',
    '    for v in arr:',
    '        cur.next = ListNode(v)',
    '        cur = cur.next',
    '    return dummy.next',
    'def list_to_array(node):',
    '    out = []',
    '    n = node',
    '    c = 0',
    '    while n is not None and c < 10000:',
    '        out.append(n.val)',
    '        n = n.next',
    '        c += 1',
    '    return out',
    'def normalize_result(x):',
    '    try:',
    "        if hasattr(x, 'val') and hasattr(x, 'next'):",
    '            return list_to_array(x)',
    "        if isinstance(x, list) and x and hasattr(x[0], 'val'):",
    '            return [list_to_array(t) for t in x]',
    '    except Exception:',
    '        pass',
    '    return x',
  ].join('\n')
}

export function buildHarnessPy(
  kind: PyInputKind,
  params: { nums?: number[]; target?: number; arr?: any[]; a?: any; b?: any; str?: string; tree?: any; graph?: { n?: number; edges?: Array<[number, number]>; adj?: number[][] }; oop?: { className?: string; ctorArgs?: any[]; method?: string; args?: any[] } },
  candidates: string[],
  primaryFnName: string,
  addTypingImport: boolean
): string {
  const typing = addTypingImport ? 'from typing import List, Dict, Set, Tuple, Optional, Union, Any\n' : ''
  if (kind === 'nums_target') {
    const nums = JSON.stringify(params.nums ?? [])
    const target = JSON.stringify(params.target ?? 0)
    return `\n${typing}if __name__ == "__main__":\n    import json\n    nums = ${nums}\n    target = ${target}\n    try:\n        try:\n            _sol = Solution()\n        except Exception:\n            _sol = None\n        if _sol is not None and hasattr(_sol, '${primaryFnName}'):\n            res = getattr(_sol, '${primaryFnName}')(nums, target)\n        else:\n            res = ${primaryFnName}(nums, target)\n    except Exception:\n        res = None\n    print(json.dumps(res))\n`
  }
  if (kind === 'array_only') {
    const arr = JSON.stringify(params.arr ?? [])
    return `\n${typing}if __name__ == "__main__":\n    import json\n    arr = ${arr}\n    try:\n        try:\n            _sol = Solution()\n        except Exception:\n            _sol = None\n        if _sol is not None and hasattr(_sol, '${primaryFnName}'):\n            res = getattr(_sol, '${primaryFnName}')(arr)\n        else:\n            res = ${primaryFnName}(arr)\n    except Exception:\n        res = None\n    print(json.dumps(res))\n`
  }
  if (kind === 'two_params') {
    const a = JSON.stringify(params.a)
    const b = JSON.stringify(params.b)
    return [
      '',
      typing + 'if __name__ == "__main__":',
      '    import json',
      `    a = ${a}`,
      `    b = ${b}`,
      '    ' + pyListHelpers().split('\n').join('\n    '),
      `    candidates = ${JSON.stringify(candidates)}`,
      '    def try_call(fn_name):',
      '        res = None',
      '        _sol = None',
      '        try:',
      '            try:',
      '                _sol = Solution()',
      '            except Exception:',
      '                _sol = None',
      '            if _sol is not None and hasattr(_sol, fn_name):',
      '                res = getattr(_sol, fn_name)(a, b)',
      '            else:',
      '                fn = globals().get(fn_name, None)',
      '                if callable(fn):',
      '                    res = fn(a, b)',
      '                else:',
      '                    res = None',
      '        except Exception:',
      '            # Retry with ListNode conversion if arrays are numeric',
      '            aa = arr_to_list(a) if isinstance(a, list) and all(isinstance(x, (int, float)) for x in a) else a',
      '            bb = arr_to_list(b) if isinstance(b, list) and all(isinstance(bx, (int, float)) for bx in b) else b',
      '            try:',
      '                if _sol is not None and hasattr(_sol, fn_name):',
      '                    res = getattr(_sol, fn_name)(aa, bb)',
      '                else:',
      '                    fn2 = globals().get(fn_name, None)',
      '                    if callable(fn2):',
      '                        res = fn2(aa, bb)',
      '                    else:',
      '                        res = None',
      '            except Exception:',
      '                res = None',
      '        return res',
      '    res = None',
      '    for fn in candidates:',
      '        res = try_call(fn)',
      '        if res is not None:',
      '            break',
      '    print(json.dumps(normalize_result(res)))',
      '',
    ].join('\n')
  }
  if (kind === 'string_param') {
    const s = JSON.stringify(params.str ?? '')
    return `\n${typing}if __name__ == "__main__":\n    import json\n    param = ${s}\n    try:\n        try:\n            _sol = Solution()\n        except Exception:\n            _sol = None\n        if _sol is not None and hasattr(_sol, '${primaryFnName}'):\n            res = getattr(_sol, '${primaryFnName}')(param)\n        else:\n            res = ${primaryFnName}(param)\n    except Exception:\n        res = None\n    print(json.dumps(res))\n`
  }
  if (kind === 'tree') {
    const tree = JSON.stringify(params.tree ?? null)
    return [
      '',
      typing + 'if __name__ == "__main__":',
      '    import json',
      '    class TreeNode:',
      '        def __init__(self, val=0, left=None, right=None):',
      '            self.val = val',
      '            self.left = left',
      '            self.right = right',
      '    def array_to_tree(arr):',
      '        if not arr:',
      '            return None',
      '        nodes = [None if v is None else TreeNode(v) for v in arr]',
      '        i = 0',
      '        for j in range(1, len(nodes), 2):',
      '            if nodes[i] is not None:',
      '                nodes[i].left = nodes[j] if j < len(nodes) else None',
      '                nodes[i].right = nodes[j+1] if j+1 < len(nodes) else None',
      '            i += 1',
      '        return nodes[0] if nodes else None',
      '    def tree_to_array(root):',
      '        out = []',
      '        q = [root]',
      '        c = 0',
      '        while q and c < 10000:',
      '            n = q.pop(0)',
      '            if n is None:',
      '                out.append(None)',
      '            else:',
      '                out.append(n.val)',
      '                q.append(n.left)',
      '                q.append(n.right)',
      '            c += 1',
      '        while out and out[-1] is None:',
      '            out.pop()',
      '        return out',
      `    root = array_to_tree(${tree})`,
      '    try:',
      '        _sol = None',
      '        try:',
      '            _sol = Solution()',
      '        except Exception:',
      '            _sol = None',
      `        if _sol is not None and hasattr(_sol, '${primaryFnName}'):
            res = getattr(_sol, '${primaryFnName}')(root)
        else:
            res = ${primaryFnName}(root)`,
      '    except Exception:',
      '        res = None',
      '    out = tree_to_array(res) if hasattr(res, "left") or hasattr(res, "right") else res',
      '    print(json.dumps(out))',
      '',
    ].join('\n')
  }
  if (kind === 'graph') {
    const n = JSON.stringify(params.graph?.n ?? null)
    const edges = JSON.stringify(params.graph?.edges ?? [])
    const adj = JSON.stringify(params.graph?.adj ?? null)
    return [
      '',
      typing + 'if __name__ == "__main__":',
      '    import json',
      '    def build_adj_from_edges(n, edges):',
      '        g = [[] for _ in range(n)]',
      '        for u, v in edges:',
      '            g[u].append(v)',
      '            if v < len(g):',
      '                g[v].append(u)',
      '        return g',
      `    N = ${n}`,
      `    EDGES = ${edges}`,
      `    ADJ = ${adj}`,
      '    graph = ADJ if isinstance(ADJ, list) else (build_adj_from_edges(N, EDGES) if N is not None else None)',
      '    try:',
      '        _sol = None',
      '        try:',
      '            _sol = Solution()',
      '        except Exception:',
      '            _sol = None',
      `        if _sol is not None and hasattr(_sol, '${primaryFnName}'):
            res = getattr(_sol, '${primaryFnName}')(graph)
        else:
            res = ${primaryFnName}(graph)`,
      '    except Exception:',
      '        res = None',
      '    print(json.dumps(res))',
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
      typing + 'if __name__ == "__main__":',
      '    import json',
      `    cls_name = ${className}`,
      `    ctor_args = ${ctorArgs}`,
      `    method = ${method}`,
      `    args = ${args}`,
      '    try:',
      '        C = globals().get(cls_name, None)',
      '        if C is None and "Solution" in globals():',
      '            C = globals()["Solution"]',
      '        res = None',
      '        if C is not None:',
      '            inst = C(*ctor_args)',
      '            if method and hasattr(inst, method):',
      '                res = getattr(inst, method)(*args)',
      '            else:',
      `                fn = globals().get('${primaryFnName}', None)`,
      '                if callable(fn):',
      '                    res = fn(*args)',
      '        print(json.dumps(res))',
      '    except Exception:',
      '        print(json.dumps(None))',
      '',
    ].join('\n')
  }
  return `\n${typing}if __name__ == "__main__":\n    import json\n    try:\n        try:\n            _sol = Solution()\n        except Exception:\n            _sol = None\n        if _sol is not None and hasattr(_sol, '${primaryFnName}'):\n            res = getattr(_sol, '${primaryFnName}')()\n        else:\n            res = ${primaryFnName}()\n    except Exception:\n        res = None\n    print(json.dumps(res))\n`
}


