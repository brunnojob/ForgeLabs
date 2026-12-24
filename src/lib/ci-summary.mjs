import { checkEvidence } from './workbench.mjs';
import { parseRun } from './ci-diagnostics.mjs';

const LIMIT = 20;

export function plain(value, max = 500) {
  const text = String(value ?? '').replace(/[\x00-\x1f\x7f]/g, ' ').trim().slice(0, max);
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/([\\`*_{}\[\]()#+.!|])/g, '\\$1');
}

export function renderCiSummary(report, url) {
  const { owner, repository, run, attempt } = parseRun(url);
  const runLink = `https://github.com/${owner}/${repository}/actions/runs/${run}${attempt ? `/attempts/${attempt}` : ''}`;
  const { findings } = checkEvidence(report, 'en');
  const lines = [
    '## ForgeLabs CI evidence',
    '',
    `**${plain(report.repository)}** · ${plain(report.conclusion ?? report.status)} · ${report.failedJobs} failed job(s) · ${findings.length} failure annotation(s)`,
    '',
    `[Open the original run](${runLink}) · Download the case JSON artifact to import into [ForgeLabs](https://brunnojob.github.io/ForgeLabs/?lang=en&case=own).`,
    '',
  ];
  if (findings.length) {
    lines.push('### Check annotations', '');
    for (const row of findings.slice(0, LIMIT)) {
      const location = row.path ? ` · ${plain(row.path, 200)}${row.line ? `:${row.line}` : ''}` : '';
      lines.push(`- **${plain(row.title, 100)}${location}**: ${plain(row.detail)}`);
      if (row.source) lines.push(`  [Open source at the reported line](${row.source})`);
      if (row.next) lines.push(`  Next: ${plain(row.next)}`);
    }
    if (findings.length > LIMIT) lines.push(`- ${findings.length - LIMIT} more annotation(s) in the case JSON.`);
    lines.push('');
  }
  if (report.missing.length) {
    lines.push('### Jobs without a source annotation', '');
    for (const row of report.missing.slice(0, LIMIT)) {
      const jobPrefix = `https://github.com/${owner}/${repository}/actions/runs/${run}/job/`;
      const jobLink = typeof row.jobUrl === 'string' && row.jobUrl.startsWith(jobPrefix) &&
        /^[1-9]\d*$/.test(row.jobUrl.slice(jobPrefix.length))
        ? ` · [Open job](${row.jobUrl})` : '';
      const reason = row.reason === 'unavailable'
        ? 'Annotations could not be read. Check Actions and Checks read permissions.'
        : 'No failure annotation. Inspect the step and reproduce its command.';
      lines.push(`- **${plain(row.job, 100)}**${row.step ? ` · step: ${plain(row.step, 100)}` : ''}${jobLink} · ${reason}`);
    }
    if (report.missing.length > LIMIT) lines.push(`- ${report.missing.length - LIMIT} more job(s) in the case JSON.`);
    lines.push('');
  }
  if (report.incomplete) lines.push('**Partial diagnosis:** some jobs or annotations could not be read.', '');
  lines.push('A source location is shown only when a check publishes a file and line. Verify the finding before changing code.', '');
  return lines.join('\n');
}
