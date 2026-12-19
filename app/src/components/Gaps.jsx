import React from 'react';
import { moduleById, roleShort } from '../lib/model.js';

const STATUS = { open: ['Open', 'weak'], drafted: ['Answer drafted', 'flagged'], closed: ['In the curriculum', 'current'] };

export default function Gaps({ data, gaps, onOpenModule, onSetStatus }) {
  const sorted = [...gaps].sort((a, b) => (a.status === 'closed') - (b.status === 'closed') || b.asked - a.asked);
  return (
    <>
      <p className="note" style={{ marginBottom: 12, maxWidth: '80ch' }}>
        Every question RampTime can't answer from the approved curriculum lands here, counted and routed to the module's owner. It's the cheapest voice-of-the-field signal product marketing gets: what new hires ask is what prospects will ask them next.
      </p>
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Question</th><th>Asked</th><th>By</th><th>Belongs in</th><th>Owner</th><th>Status</th><th /></tr></thead>
          <tbody>
            {sorted.map((g) => {
              const m = moduleById(data, g.module);
              const [label, cls] = STATUS[g.status];
              return (
                <tr key={g.id}>
                  <td><b>{g.q}</b>{g.note && <div className="pain-cell" style={{ marginTop: 3 }}>{g.note}</div>}</td>
                  <td><b>{g.asked}</b></td>
                  <td>{g.roles.map((r) => roleShort(data, r)).join(', ')}</td>
                  <td>{m ? <button className="toggle-link" onClick={() => onOpenModule(m.id)}>{m.title}</button> : '–'}</td>
                  <td>{g.owner}</td>
                  <td><span className={`chip ${cls}`}>{label}</span></td>
                  <td>{g.status !== 'closed' && <button className="btn small" onClick={() => onSetStatus(g.id, 'closed')}>Mark answered</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
