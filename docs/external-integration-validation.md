# External Action integration validation

This record validates the setup from issue #3 in a disposable repository outside the ForgeLabs maintainers' project: [NginxL/forgelabs-integration-r05](https://github.com/NginxL/forgelabs-integration-r05).

## Runs and evidence

- Failing CI run: [CI run 47476407811, attempt 1](https://github.com/NginxL/forgelabs-integration-r05/actions/runs/47476407811/attempts/1), at commit [`815ab88`](https://github.com/NginxL/forgelabs-integration-r05/commit/815ab88666396dbcab02faede8741497f384292e).
- Diagnosis run: [Diagnose CI run 47476423446](https://github.com/NginxL/forgelabs-integration-r05/actions/runs/47476423446), which completed successfully.
- Artifact: `forgelab-case`, [available from the diagnosis run's artifacts](https://github.com/NginxL/forgelabs-integration-r05/actions/runs/47476423446#artifacts) (artifact ID `15913294311`).
- Preserved sanitized case: [`examples/external-integration-case.json`](examples/external-integration-case.json).

The CI workflow runs `python scripts/check_invoice.py`. The script deliberately publishes a failure annotation and exits 1. The diagnosis workflow uses `brunnojob/ForgeLabs@v1.2.0` with `actions: read` and `checks: read`, then uploads both generated files.

## Finding and next verification

The run collected two failure annotations:

1. `scripts/check_invoice.py:6`: `Invoice total mismatch: expected 1234 cents, got 1230`.
2. `.github:6`: the generic `Process completed with exit code 1` annotation.

The source-specific finding links to [`scripts/check_invoice.py` at the failing commit, line 6](https://github.com/NginxL/forgelabs-integration-r05/blob/815ab88666396dbcab02faede8741497f384292e/scripts/check_invoice.py#L6). This confirms evidence collection; it does not infer a root cause. The next verification step is to compare `actual_cents` with `expected_cents`, correct the deliberate mismatch, and rerun the check.

The preserved JSON was read with the workbench's `readCase` import validator. It parsed two findings and one note under schema `forgelab-case-v1`. A manual browser file-selection click-through remains separate from this parser-level check.

## Setup observations

The documented workflow ran without changing the Action or its permissions. The generic process-exit annotation appears alongside the deliberate source annotation, so a run can contain duplicate descriptions of the same failed step. The generated `case.json` also contained Portuguese suggested next-step text while the English Markdown report used English headings; neither observation blocked artifact generation or JSON import.
