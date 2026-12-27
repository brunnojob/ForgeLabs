# ForgeLabs

**Turn a failed GitHub Actions check into a source-linked investigation.** Open a public run in your browser, inspect its check annotations, write down what to verify, and export the evidence for a review. If a check does not publish a file and line, ForgeLabs reports that limitation instead of inventing a source link.

[**Explore a real failure**](https://brunnojob.github.io/ForgeLabs/?lang=en&case=ci) · [**Investigate your run**](https://brunnojob.github.io/ForgeLabs/?lang=en&case=own) · [**Install the Action**](#save-a-case-from-your-ci)

[![Quality](https://github.com/brunnojob/ForgeLabs/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/brunnojob/ForgeLabs/actions/workflows/ci.yml) [![GitHub Pages](https://github.com/brunnojob/ForgeLabs/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/brunnojob/ForgeLabs/actions/workflows/pages.yml) [![Action v1.3.0](https://img.shields.io/badge/Action-v1.3.0-2088FF?logo=githubactions&logoColor=white)](https://github.com/brunnojob/ForgeLabs/releases/tag/v1.3.0) [![MIT](https://img.shields.io/badge/License-MIT-25805A)](LICENSE)

[![A short walkthrough of a failed check and its source annotation](public/forge-lab/media/forge-ci-demo.gif)](https://brunnojob.github.io/ForgeLabs/?lang=en&case=ci)

## Quickstart: try the CLI offline

From the repository root with Node.js 22.12 or later, run the demo without installing dependencies or setting a GitHub token.

```sh
node bin/devstart.mjs --demo
```

The demo reads two synthetic checks locally. The type error points to `src/cart.ts:12`. The failed assertion has no source location, so the CLI prints `sem linha confirmada` (no confirmed line). Both checks include a suggested next step.

With the local `forgelabs` binary available, you can also run `npx --offline --yes=false forgelabs --demo`.

## Try it in the browser

1. [Open the guided failure](https://brunnojob.github.io/ForgeLabs/?lang=en&case=ci) and select **Load case evidence**. It uses a [public DevStart Lab run](https://github.com/brunnojob/devstart-lab/actions/runs/38196511827/attempts/1).
2. Open the linked file at the commit reported by the check. Compare the diagnostic with the code, then record your hypothesis and next verification step.
3. Export the investigation as JSON to reopen it, or as Markdown to discuss in a PR.

To investigate **your own public run**, open [My investigation](https://brunnojob.github.io/ForgeLabs/?lang=en&case=own), choose **GitHub Actions**, paste a run URL such as `https://github.com/owner/repo/actions/runs/123456`, and select **Add evidence**. No account or token is needed for public runs. [Five-minute walkthrough](docs/first-ci-investigation.md) · [Sample case JSON](docs/examples/typecheck-case.json)

ForgeLabs reads check annotations, not raw workflow logs. The check must publish an annotation for a file and line link to exist. An observed diagnostic is evidence; a proposed cause or fix remains a hypothesis until you verify it.

**No annotation?** ForgeLabs now shows the failed job, its failed step when GitHub reports one, and a direct link to that job. Open the step, reproduce its command, and configure your CI reporter to publish file and line annotations. It does not guess a source location from a red status. If annotations cannot be read, check the workflow's `actions: read` and `checks: read` permissions. [Investigation guide](docs/first-ci-investigation.md)

[Verified v1.1.0 installation in DevStart Lab](docs/devstart-lab-validation.md): a successful Action run and a preserved JSON case with 10 real failure annotations. This is a same-maintainer validation, not independent adoption.

## Save a case from your CI

Add the following workflow to `.github/workflows/diagnose-ci.yml` on the default branch. Replace **Qualidade** with the exact name of your existing CI workflow. After a failed completion, the job shows a readable diagnosis in the Actions summary and uploads the `forgelab-case-v1` JSON plus a Markdown report.

```yaml
name: Diagnose CI
on:
  workflow_run:
    workflows: [Qualidade]
    types: [completed]
permissions:
  actions: read
  checks: read
jobs:
  evidence:
    if: github.event.workflow_run.conclusion == 'failure'
    runs-on: ubuntu-latest
    steps:
      - uses: brunnojob/ForgeLabs@v1.3.0
        id: forgelab
      - uses: actions/upload-artifact@v4
        with:
          name: forgelab-case
          path: |
            ${{ steps.forgelab.outputs.case-path }}
            ${{ steps.forgelab.outputs.report-markdown-path }}
          retention-days: 7
          if-no-files-found: error
```

After a failure, open the **Diagnose CI** run to see the summary, including the original run, source links, suggested verification, and failed steps without annotations. Download `forgelab-case` to import `case.json` under **My investigation**, or share `report.md`. The Action exposes `case-path`, `report-markdown-path`, and `evidence-count`; the latter may be zero if the failing workflow did not publish check annotations. [Copy the workflow file](docs/examples/diagnose-ci.yml) · [Action and CLI details](docs/forge-lab.md)

For a private repository, the Action reads the run with the workflow token and the permissions above. The browser's public-run form does not request private-repository access. Do not upload artifacts containing secrets or private source evidence to a public location.

## Run locally

Requires Node.js 22.12 or later and Python 3.

```sh
git clone https://github.com/brunnojob/ForgeLabs.git
cd ForgeLabs
npm ci --ignore-scripts
npm run dev
```

Inspect a public run from the checkout:

```sh
node bin/devstart.mjs inspect https://github.com/brunnojob/devstart-lab/actions/runs/38196511827/attempts/1
```

If your project already has the `forgelabs` binary from a local package install,
use `npx forgelabs inspect <run-url>` there. The command reads run metadata,
jobs and check annotations without downloading logs. It prints `file:line`
when available and reports missing locations or missing annotations.
If GitHub limits requests, follow
the wait time on stderr. Set `GH_TOKEN` or `GITHUB_TOKEN` in your environment
for authenticated requests.

`inspect` supports the same `--case`, `--json` and `--fail-on-error` flags as
`ci`. To generate a case from a public run:

```sh
node bin/devstart.mjs ci https://github.com/brunnojob/devstart-lab/actions/runs/38196511827/attempts/1 --case > case.json
```

Render an exported `forgelab-case-v1` artifact offline. Use `-` to read standard input, or give a file path. Markdown is the default. The CLI accepts UTF-8 JSON up to 5 MB, matching the Workbench file limit. Invalid input and unsupported case versions exit with status 2.

```sh
cat case.json | node bin/devstart.mjs render - --format md
node bin/devstart.mjs render case.json --format table
```

`scan` mode uses JDK 21 for the local Java engine; Roslyn analysis uses .NET 10. [Development and installation details](docs/forge-lab.md)

## Contribute a real case

The most useful contribution is a case another developer can reproduce. Include the original public run or a sanitized JSON case, the annotation you observed, the code location if supplied, a hypothesis, and the command that confirms or rejects it. A case without a line annotation is useful too if it documents that limit clearly.

- [Try the Action in a separate example repository](https://github.com/brunnojob/ForgeLabs/issues/3) and report setup friction.
- [Add a lint failure with a real check annotation](https://github.com/brunnojob/ForgeLabs/issues/5).
- [Add a reproducible failing-test investigation](https://github.com/brunnojob/ForgeLabs/issues/13).
- [Share a verified external installation](https://github.com/brunnojob/ForgeLabs/issues/8). The first goal is ten distinct repositories outside this project.

[Contribution guide](CONTRIBUTING.md) · [Open issues](https://github.com/brunnojob/ForgeLabs/issues) · [Report a bug](https://github.com/brunnojob/ForgeLabs/issues/new/choose) · [Security policy](SECURITY.md)

<details>
<summary>Other parts of the workbench</summary>

The [study area](https://brunnojob.github.io/ForgeLabs/?study=1&lang=en) has Python and Git exercises. The workbench also supports diff review, local reports, repository activity notifications, a tool catalog, and a small set of LeetCode links with manual browser-local completion marks. These are separate from CI diagnosis; they do not submit solutions to LeetCode or sync an account.

</details>

ForgeLabs combines study material from [DevStart Lab](https://github.com/brunnojob/devstart-lab) with local analysis from [ForgeScope](https://github.com/brunnojob/ForgeScope) and [PatchScope](https://github.com/brunnojob/patchscope). Created by [Brunno Silveira](https://github.com/brunnojob). [MIT license](LICENSE).
