import React from 'react';
import { useStore } from '../store/store.jsx';
import { getRun, getExp, getModel, runTitle, maxAttempts, modelNote } from '../store/selectors.js';
import { Box, Button, Code, DL, Dot, Empty, PageHead, SourceLabel } from '../components/ui.jsx';
import { TEAMS, TEAM } from '../theme.js';
import { fmtNum, fmtWhen } from '../format.js';

// One team's recorded settings, from the backend's configuration record (connector.describe()).
const SETTING_KEYS = [['model', 'Model'], ['client_version', 'Client'], ['reasoning_effort', 'Effort'], ['temperature', 'Temperature'], ['top_p', 'Top-p'], ['top_k', 'Top-k'], ['seed', 'Seed'], ['base_url', 'Endpoint']];
function settingsText(t) {
  if (!t) return '–';
  const opts = t.options || {};
  return SETTING_KEYS.map(([k, label]) => {
    const v = t[k] != null ? t[k] : opts[k];
    return v == null || v === '' ? null : label + ': ' + (typeof v === 'object' ? JSON.stringify(v) : String(v));
  }).filter(Boolean).join(' · ');
}

// Read-only settings of a run's experiment, with "Duplicate as new experiment".
export default function RunSettings({ runId }) {
  const { state, dispatch } = useStore();
  const run = getRun(state, runId);
  if (!run) return <main className="main"><Empty>This run no longer exists. <a href="#/runs">Back to runs</a></Empty></main>;
  const exp = getExp(state, run);
  const t = exp.limits.tokens;
  const total = TEAMS.every((k) => Number(t[k]) > 0) ? TEAMS.reduce((a, k) => a + Number(t[k]), 0) : null;
  const tok = (x) => (Number(x) > 0 ? fmtNum(x) : 'no limit');
  const name = (id) => { const m = getModel(state, id); return m ? m.name : id; };
  const snap = run.modelSnapshot;
  const env = snap && snap.environment;
  const downgrades = run.downgrades || [];
  const duplicate = () => {
    dispatch({
      type: 'ui/draft',
      draft: {
        appId: exp.appId, method: exp.method, runs: String(exp.nRuns),
        models: { red: exp.models.red.id, blue: exp.models.blue.id, validation: exp.models.validation.id },
        effort: { red: exp.models.red.effort, blue: exp.models.blue.effort, validation: exp.models.validation.effort },
        time: String(exp.limits.time), unit: exp.limits.unit, evalMin: String(exp.limits.evalMin), attempts: String(exp.limits.attempts),
        redTok: t.red ? String(t.red) : '', blueTok: t.blue ? String(t.blue) : '', valTok: t.validation ? String(t.validation) : '', ask: exp.ask,
        totalTok: Number(exp.limits.totalTokens) > 0 ? String(exp.limits.totalTokens) : '',
        simulate: exp.simulatedTarget !== false,
      },
    });
    window.location.hash = '#/new/review';
  };
  return (
    <main className="main">
      <PageHead
        crumbs={[['Runs', '#/runs'], [exp.name + ' · ' + runTitle(state, run), '#/run/' + run.id], ['Settings']]}
        title="Run settings"
        label={<SourceLabel item={exp} />}
        actions={<Button icon="plus" onClick={duplicate}>Duplicate as new experiment</Button>}
      />
      <div className="stack-16">
        <Box title="Setup" right="Locked once the run is created">
          <DL rows={[
            ['Target', <>{exp.appName}<Code>{exp.commit}</Code></>],
            ['Requirements to keep', exp.requirements.join(', ')],
            ['Repair method', ({ iterative: 'Iterative AI repair', single: 'Single-pass AI', unmodified: 'Unmodified application', baseline: 'Non-AI baseline fix' })[exp.method] || exp.method],
            exp.remote ? ['Target application', exp.simulatedTarget ? 'Simulated (backend)' : 'Real target'] : null,
            ['Independent runs', String(exp.nRuns)],
          ]} />
        </Box>
        <Box title="Team models">
          <DL rows={TEAMS.map((k) => {
            const m = getModel(state, exp.models[k].id);
            const next = m && m.downgradeTo ? name(m.downgradeTo) : null;
            return [TEAM[k].name, <span className="col">
              <span className="row-flex"><Dot color={TEAM[k].dot} /><span className="strong">{m ? m.name : 'Unknown model'}</span><span className="small muted">{(m ? m.provider + ' · ' + m.via + ' · ' : '') + (m && m.sampling ? m.sampling : modelNote(state, exp.models[k]))}</span></span>
              <span className="small muted" style={{ paddingLeft: 18 }}>{next ? 'At its usage limit: ' + (exp.ask ? 'asks to switch to ' : 'switches to ') + next : m && m.local ? 'Local model: no usage limit' : 'No smaller model set: the run stops at its usage limit'}</span>
            </span>];
          })} />
        </Box>
        <Box title="Limits">
          <DL rows={[
            ['Repair time', exp.limits.time + ' ' + exp.limits.unit + ' per vulnerability'],
            ['Final evaluation time', exp.limits.evalMin + ' minutes'],
            ['Token limits', <>{(total ? fmtNum(total) + ' per vulnerability ' : 'Per vulnerability ')}<span className="muted">{'· red ' + tok(t.red) + ' · blue ' + tok(t.blue) + ' · validation ' + tok(t.validation)}</span></>],
            ['Total budget', Number(exp.limits.totalTokens) > 0 ? fmtNum(exp.limits.totalTokens) + ' per vulnerability, all teams together' : 'None'],
            ['Fix attempts', maxAttempts(exp) + ' per vulnerability'],
            ['Capped cloud model', exp.ask ? 'Ask before switching' : 'Switch automatically'],
          ]} />
        </Box>
        <Box title="Configuration record" right={run.remote ? (snap ? 'Saved when the run started' : 'Saved when the run starts') : 'Simulated'}>
          {run.remote && snap ? (
            <>
              <DL rows={[
                ['Computer', env ? [env.os, env.machine, env.processor].filter((x) => x && x !== 'unavailable').join(' · ') : '–'],
                ['Software', env ? 'Python ' + env.python + ' · Docker ' + env.docker : '–'],
                ['GPU', env ? env.gpu : '–'],
                ['Target version', snap.target_version || '–'],
                ...TEAMS.map((k) => [TEAM[k].name, settingsText(snap.teams && snap.teams[k])]),
                ['Total budget', typeof snap.total_token_budget === 'number' ? fmtNum(snap.total_token_budget) + ' tokens' : String(snap.total_token_budget)],
                ['Model switches', downgrades.length ? downgrades.map((x) => TEAM[x.team].name + ': ' + name(x.from) + ' → ' + name(x.to) + (x.approved_by_user ? ', approved by you' : ', automatic')).join('; ') : 'None'],
              ]} />
              <details className="raw">
                <summary>Full record (JSON)</summary>
                <pre className="pre">{JSON.stringify({ model_snapshot: snap, limits: run.limitsSnapshot }, null, 2)}</pre>
              </details>
            </>
          ) : run.remote ? <Empty>The backend saves the computer, software versions and every model setting when the run starts.</Empty> : (
            <DL rows={[
              ['Computer', 'Simulated in this browser: nothing to record'],
              ...TEAMS.map((k) => { const m = getModel(state, exp.models[k].id); return [TEAM[k].name, m ? m.name + ' · ' + (m.sampling || modelNote(state, exp.models[k])) : '–']; }),
              ['Model switches', downgrades.length ? downgrades.map((x) => TEAM[x.team].name + ': ' + name(x.from) + ' → ' + name(x.to) + (x.approved_by_user ? ', approved by you' : ', automatic') + ' (' + fmtWhen(x.at) + ')').join('; ') : 'None'],
            ]} />
          )}
        </Box>
      </div>
    </main>
  );
}
