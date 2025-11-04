export type CInputKind = 'nums_target' | 'array_only' | 'string_param' | 'two_params' | 'tree' | 'graph' | 'oop' | 'raw'

function cJsonHelper(): string {
  return [
    '#include <stdio.h>',
    '#include <stdlib.h>',
    '#include <string.h>',
    '',
    'void printJsonInt(int val) {',
    '    printf("%d", val);',
    '}',
    'void printJsonArray(int* arr, int size) {',
    '    printf("[");',
    '    for (int i = 0; i < size; i++) {',
    '        if (i > 0) printf(",");',
    '        printf("%d", arr[i]);',
    '    }',
    '    printf("]");',
    '}',
    'void printJsonString(char* s) {',
    '    printf("\\"");',
    '    while (*s) {',
    '        if (*s == \'\\\\\') printf("\\\\\\\\");',
    '        else if (*s == \'\\"\') printf("\\\\\\"");',
    '        else printf("%c", *s);',
    '        s++;',
    '    }',
    '    printf("\\"");',
    '}',
  ].join('\n')
}

function cListHelpers(): string {
  return [
    'struct ListNode {',
    '    int val;',
    '    struct ListNode *next;',
    '};',
    '',
    'struct ListNode* arrToList(int* arr, int arrSize) {',
    '    if (arrSize == 0) return NULL;',
    '    struct ListNode* dummy = (struct ListNode*)malloc(sizeof(struct ListNode));',
    '    dummy->val = 0;',
    '    dummy->next = NULL;',
    '    struct ListNode* cur = dummy;',
    '    for (int i = 0; i < arrSize; i++) {',
    '        struct ListNode* node = (struct ListNode*)malloc(sizeof(struct ListNode));',
    '        node->val = arr[i];',
    '        node->next = NULL;',
    '        cur->next = node;',
    '        cur = cur->next;',
    '    }',
    '    struct ListNode* res = dummy->next;',
    '    free(dummy);',
    '    return res;',
    '}',
    '',
    'int* listToArray(struct ListNode* node, int* returnSize) {',
    '    int* out = (int*)malloc(10000 * sizeof(int));',
    '    int count = 0;',
    '    struct ListNode* n = node;',
    '    while (n && count < 10000) {',
    '        out[count++] = n->val;',
    '        n = n->next;',
    '    }',
    '    *returnSize = count;',
    '    return out;',
    '}',
  ].join('\n')
}

export function buildHarnessC(
  kind: CInputKind,
  params: { nums?: number[]; target?: number; arr?: any[]; a?: any; b?: any; str?: string; tree?: any; graph?: { n?: number; edges?: Array<[number, number]>; adj?: number[][] }; oop?: { className?: string; ctorArgs?: any[]; method?: string; args?: any[] } },
  candidates: string[],
  primaryFnName: string
): string {
  const jsonHelper = cJsonHelper()
  const listHelper = cListHelpers()
  
  if (kind === 'nums_target') {
    const nums = JSON.stringify(params.nums ?? [])
    const target = JSON.stringify(params.target ?? 0)
    return [
      '',
      jsonHelper,
      listHelper,
      '',
      'int main() {',
      `    int nums[] = ${nums};`,
      `    int numsSize = sizeof(nums) / sizeof(nums[0]);`,
      `    int target = ${target};`,
      '    int returnSize;',
      `    int* result = ${primaryFnName}(nums, numsSize, target, &returnSize);`,
      '    if (result) {',
      '        printJsonArray(result, returnSize);',
      '        free(result);',
      '    } else {',
      '        printf("null");',
      '    }',
      '    printf("\\n");',
      '    return 0;',
      '}',
      '',
    ].join('\n')
  }
  
  if (kind === 'array_only') {
    const arr = JSON.stringify(params.arr ?? [])
    return [
      '',
      jsonHelper,
      listHelper,
      '',
      'int main() {',
      `    int arr[] = ${arr};`,
      `    int arrSize = sizeof(arr) / sizeof(arr[0]);`,
      '    int returnSize;',
      `    int* result = ${primaryFnName}(arr, arrSize, &returnSize);`,
      '    if (result) {',
      '        printJsonArray(result, returnSize);',
      '        free(result);',
      '    } else {',
      '        printf("null");',
      '    }',
      '    printf("\\n");',
      '    return 0;',
      '}',
      '',
    ].join('\n')
  }
  
  if (kind === 'two_params') {
    const a = JSON.stringify(params.a)
    const b = JSON.stringify(params.b)
    return [
      '',
      jsonHelper,
      listHelper,
      '',
      'int main() {',
      `    int a[] = ${a};`,
      `    int aSize = sizeof(a) / sizeof(a[0]);`,
      `    int b[] = ${b};`,
      `    int bSize = sizeof(b) / sizeof(b[0]);`,
      '    struct ListNode* l1 = arrToList(a, aSize);',
      '    struct ListNode* l2 = arrToList(b, bSize);',
      '    struct ListNode* result = addTwoNumbers(l1, l2);',
      '    if (result) {',
      '        int returnSize;',
      '        int* arr = listToArray(result, &returnSize);',
      '        printJsonArray(arr, returnSize);',
      '        free(arr);',
      '    } else {',
      '        printf("null");',
      '    }',
      '    printf("\\n");',
      '    return 0;',
      '}',
      '',
    ].join('\n')
  }
  
  if (kind === 'string_param') {
    const s = JSON.stringify(params.str ?? '')
    return [
      '',
      jsonHelper,
      '',
      'int main() {',
      `    char* param = ${s};`,
      `    int result = ${primaryFnName}(param);`,
      '    printJsonInt(result);',
      '    printf("\\n");',
      '    return 0;',
      '}',
      '',
    ].join('\n')
  }
  
  if (kind === 'tree') {
    const tree = JSON.stringify(params.tree ?? null)
    return [
      '',
      jsonHelper,
      '',
      'struct TreeNode {',
      '    int val;',
      '    struct TreeNode *left;',
      '    struct TreeNode *right;',
      '};',
      '',
      'int main() {',
      `    // Tree input: ${tree}`,
      '    // Note: C tree construction is complex, using simplified approach',
      '    printf("null\\n");',
      '    return 0;',
      '}',
      '',
    ].join('\n')
  }
  
  if (kind === 'graph') {
    return [
      '',
      jsonHelper,
      '',
      'int main() {',
      '    printf("null\\n");',
      '    return 0;',
      '}',
      '',
    ].join('\n')
  }
  
  if (kind === 'oop') {
    return [
      '',
      jsonHelper,
      '',
      'int main() {',
      '    printf("null\\n");',
      '    return 0;',
      '}',
      '',
    ].join('\n')
  }
  
  return [
    '',
    jsonHelper,
    '',
    'int main() {',
    `    // Call ${primaryFnName}`,
    '    printf("null\\n");',
    '    return 0;',
    '}',
    '',
  ].join('\n')
}

