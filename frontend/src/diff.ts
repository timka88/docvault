// Pure TypeScript word-level LCS Visual Diff for DocVault version history

export interface DiffToken {
  type: 'eq' | 'add' | 'del';
  text: string;
}

export interface DiffResult {
  tokens: DiffToken[];
  added: number;
  removed: number;
}

function tokenize(text: string): string[] {
  return text.split(/(\s+|[.,;:!?()«»"']+)/).filter((t) => t.length > 0);
}

export function computeWordDiff(oldText: string, newText: string): DiffResult {
  const a = tokenize(oldText);
  const b = tokenize(newText);

  // Guard for very large texts: fall back to line-level diff if token product is huge
  if (a.length * b.length > 400_000) {
    return computeLineDiff(oldText, newText);
  }

  const m = a.length;
  const n = b.length;
  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
    }
  }

  const raw: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      raw.push({ type: 'eq', text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: 'del', text: a[i] });
      i++;
    } else {
      raw.push({ type: 'add', text: b[j] });
      j++;
    }
  }
  while (i < m) raw.push({ type: 'del', text: a[i++] });
  while (j < n) raw.push({ type: 'add', text: b[j++] });

  return mergeTokens(raw);
}

function computeLineDiff(oldText: string, newText: string): DiffResult {
  const a = oldText.split('\n');
  const b = newText.split('\n');
  const m = a.length;
  const n = b.length;
  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
    }
  }

  const raw: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      raw.push({ type: 'eq', text: `${a[i]}\n` });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: 'del', text: `${a[i]}\n` });
      i++;
    } else {
      raw.push({ type: 'add', text: `${b[j]}\n` });
      j++;
    }
  }
  while (i < m) raw.push({ type: 'del', text: `${a[i++]}\n` });
  while (j < n) raw.push({ type: 'add', text: `${b[j++]}\n` });

  return mergeTokens(raw);
}

function mergeTokens(raw: DiffToken[]): DiffResult {
  const tokens: DiffToken[] = [];
  let added = 0;
  let removed = 0;
  for (const tok of raw) {
    if (tok.type === 'add' && tok.text.trim()) added++;
    if (tok.type === 'del' && tok.text.trim()) removed++;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === tok.type) {
      prev.text += tok.text;
    } else {
      tokens.push({ ...tok });
    }
  }
  return { tokens, added, removed };
}
