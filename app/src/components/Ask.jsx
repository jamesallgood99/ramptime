import React, { useState } from 'react';
import { Icon } from './ui.jsx';
import { moduleById } from '../lib/model.js';

export default function Ask({ data, live, busy, history, onAsk, onOpenModule, onGo }) {
  const [role, setRole] = useState('sdr');
  const [q, setQ] = useState('');
  const submit = (text) => {
    const t = (text ?? q).trim();
    if (!t) return;
    onAsk(role, t);
    setQ('');
  };
  return (
    <div className="ask">
      <div className="panel composer">
        <div className="row">
          <label className="field" style={{ flex: '0 0 200px' }}>
            Asking as
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {data.roles.filter((r) => r.id !== 'all').map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </label>
          <label className="field" style={{ flex: 1 }}>
            Your question
            <input type="text" value={q} placeholder="How do I handle the NorthPeak objection?" onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />
          </label>
          <button className="btn primary" style={{ alignSelf: 'flex-end' }} disabled={busy || !q.trim()} onClick={() => submit()}><Icon name="send" />Ask</button>
        </div>
        <p className="note">RampTime answers only from the approved curriculum for your role. When it can't, it says so and logs the question for the module's owner.{!live && ' Demo mode answers the sample questions below. Add an API key to ask anything.'}</p>
        {!live && (
          <div className="row" style={{ gap: 6 }}>
            {data.ask_demo.map((x) => <button key={x.q} className="btn small" onClick={() => submit(x.q)}>{x.q}</button>)}
          </div>
        )}
      </div>

      <div className="section answers">
        {history.length === 0 && <div className="empty">Ask something a new hire would ask in their first week.</div>}
        {[...history].reverse().map((h, i) => (
          <div key={history.length - i} className={`panel answer ${h.answered ? '' : 'unanswered'}`}>
            <div className="answer-q"><span className="chip neutral">{data.roles.find((r) => r.id === h.role)?.short}</span><b>{h.q}</b></div>
            <p>{h.a}</p>
            {h.cites?.length > 0 && (
              <div className="trace">
                {h.cites.map((id) => moduleById(data, id) && (
                  <button key={id} className="chip src-a" onClick={() => onOpenModule(id)}>{moduleById(data, id).title}</button>
                ))}
              </div>
            )}
            {!h.answered && (
              <div className="gap-logged"><Icon name="gap" className="i14" />Logged as a curriculum gap{h.owner ? ` for ${h.owner}` : ''}. <button className="toggle-link" onClick={() => onGo('gaps')}>See all gaps</button></div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
