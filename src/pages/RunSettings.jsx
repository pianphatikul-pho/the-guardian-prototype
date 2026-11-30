import React from 'react';
import { useStore } from '../store/store.jsx';
import { getRun, getExp, getModel, runTitle, maxAttempts, modelNote } from '../store/selectors.js';
import { Box, Button, Code, DL, Dot, Empty, PageHead, SourceLabel } from '../components/ui.jsx';
import { TEAMS, TEAM } from '../theme.js';
import { fmtNum } from '../format.js';

// Read-only settings of a run's experiment, with "Duplicate as new experiment".
export default function RunSettings({ runId }) {
  const { state, dispatch } = useStore();
  const run = getRun(state, runId);
  if (!run) return <main className="main"><Empty>This run no longer exists. <a href="#/runs">Back to runs</a></Empty></main>;
  const exp = getExp(state, run);
  const t = exp.limits.tokens;
  const total = TEAMS.every((k) => Number(t[k]) > 0) ? TEAMS.reduce((a, k) => a + Number(t[k]), 0) : null;
  const tok = (x) => (Number(x) > 0 ? fmtNum(x) : 'no limit');
  const duplicate = () => {
    dispatch({
      type: 'ui/draft',
      draft: {
        appId: exp.appId, method: exp.method, runs: String(exp.nRuns),
        models: { red: exp.models.red.id, blue: exp.models.blue.id, validation: exp.models.validation.id },
        effort: { red: exp.models.red.effort, blue: exp.models.blue.effort, validation: exp.models.validation.effort },
        time: String(exp.limits.time), unit: exp.limits.unit, evalMin: String(exp.limits.evalMin), attempts: String(exp.limits.attempts),
        redTok: t.red ? String(t.red) : '', blueTok: t.blue ? String(t.blue) : '', valTok: t.validation ? String(t.validation) : '', ask: exp.ask,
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
            return [TEAM[k].name, <span className="row-flex"><Dot color={TEAM[k].dot} /><span className="strong">{m ? m.name : 'Unknown model'}</span><span className="small muted">{(m ? m.provider + ' · ' + m.via + ' · ' : '') + modelNote(state, exp.models[k])}</span></span>];
          })} />
        </Box>
        <Box title="Limits">
          <DL rows={[
            ['Repair time', exp.limits.time + ' ' + exp.limits.unit + ' per vulnerability'],
            ['Final evaluation time', exp.limits.evalMin + ' minutes'],
            ['Token limits', <>{(total ? fmtNum(total) + ' per vulnerability ' : 'Per vulnerability ')}<span className="muted">{'· red ' + tok(t.red) + ' · blue ' + tok(t.blue) + ' · validation ' + tok(t.validation)}</span></>],
            ['Fix attempts', maxAttempts(exp) + ' per vulnerability'],
            ['Capped cloud model', exp.ask ? 'Ask before switching' : 'Switch automatically'],
          ]} />
        </Box>
      </div>
    </main>
  );
}
