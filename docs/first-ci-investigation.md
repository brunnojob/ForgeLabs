# Investigate a failed CI check in five minutes

1. Open [A CI check failed](https://brunnojob.github.io/ForgeLabs/?lang=en&case=ci) and select **Load case evidence**.
2. Inspect the evidence for the [public GitHub Actions attempt](https://github.com/brunnojob/devstart-lab/actions/runs/38196511827/attempts/1). The `verify` job failed at `npm run typecheck`, and the test and build steps were skipped. Read the check's message and note its file and line when the annotation provides them.
3. Open the referenced file at the run's commit. Compare the code at that location with the diagnostic and write down a hypothesis.
4. Choose the smallest check that could confirm the hypothesis, such as rerunning `npm run typecheck` after addressing the reported diagnostic. Record what result you expect before running it.
5. Export the case as JSON to reopen it later, or as Markdown to share the evidence, hypothesis, and next check in a review.

If a check reports a message without a source location, use the check name and message to choose what to inspect. File and line come from the annotations published by CI.

If the failed job has **no failure annotations**, ForgeLabs lists the failing step (when the Jobs API provides it) and links to the job. Inspect that step's command and output in GitHub, reproduce it locally, then configure the test, linter, or compiler integration to publish check annotations with source locations. The workbench does not fetch raw job logs or infer a root cause. If the annotation request failed, verify the token's Actions and Checks read permissions before trying again.

## Import a saved case

[Download the JSON example](examples/typecheck-case.json). Open [My investigation](https://brunnojob.github.io/ForgeLabs/?lang=en&case=own), select **JSON report or case**, choose the file, and select **Add evidence**. The sample includes one annotation from the public run. Look for `src/main.ts:72` and the review plan in the imported case. This works without fetching annotations from GitHub.

## Practice with a failing Python test

This beginner example takes about five minutes and requires only Python 3.
From the repository root, run:

```sh
python -m unittest discover -s docs/examples/python-test-failure -v
```

One test should pass. The other should report `1230 != 1234`.
[Import the synthetic case](examples/python-test-case.json) in **My
investigation**. Open the [test at the reported line](examples/python-test-failure/test_invoice.py#L8)
and follow its call to `to_cents`. Why does `2.50` pass even though
`12.34` fails? Write your hypothesis before reading the answer.

<details>
<summary>Cause and verification</summary>

Converting to an integer after multiplying by ten drops the last decimal
place before it can become cents. Multiply the decimal amount by 100
before converting to an integer. Rerun the command and check that both
tests pass. The temporary local change is enough for the exercise.

</details>

To see a GitHub annotation, copy the
[manual example workflow](examples/python-test-failure.yml) to
`.github/workflows/` in a practice fork on its default branch. Start
**Sample Python test failure** from the Actions tab. The deliberately
failing run publishes an error annotation at the same file and line.

## Generate the same case from the CLI

From the ForgeLabs checkout, run:

```sh
node bin/devstart.mjs ci https://github.com/brunnojob/devstart-lab/actions/runs/38196511827/attempts/1 --case > case.json
```

Open **My investigation** (**Minha investigação**) and import the JSON report to inspect the generated case.

## Try it in your repository

Copy the [example workflow](examples/diagnose-ci.yml) into `.github/workflows/`. Change `Qualidade` to the exact name of your upstream CI workflow. Once the diagnosis workflow is on the default branch, trigger a CI failure that publishes a check annotation. Download the `forgelab-case` artifact and import its `case.json` into the workbench. Compare the finding to the original check and record what you would verify next.

For a complete external-repository example, see the [integration validation record](external-integration-validation.md), its public failing and diagnosis runs, and the [preserved case JSON](examples/external-integration-case.json).
