import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

describe('offline CLI demo', () => {
  it('diagnoses both checks without fetch, credentials or guessed locations', () => {
    const result = spawnSync(process.execPath, [
      '--import', 'data:text/javascript,globalThis.fetch=undefined', 'bin/devstart.mjs', '--demo',
    ], { encoding: 'utf8', env: {} });
    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    expect(result.stdout).toContain('typecheck · src/cart.ts:12');
    expect(result.stdout).toContain('TS2322');
    expect(result.stdout).toContain('unit tests · sem linha confirmada');
    expect(result.stdout).toContain('AssertionError');
    expect(result.stdout).toContain('Próximo passo: Compare os valores');
    expect(result.stdout).not.toContain('https://');
  });

  it('rejects extra arguments instead of silently ignoring them', () => {
    const result = spawnSync(process.execPath, ['bin/devstart.mjs', '--demo', 'extra'], { encoding: 'utf8', env: {} });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('--demo');
  });
});
