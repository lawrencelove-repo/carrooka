import React, { useEffect, useReducer, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { colours, newMatch, points, targets, timeline } from './game.js'
import './style.css'

const storageKey = 'carooka-frame-v1'
const title = value => value[0].toUpperCase() + value.slice(1)

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (saved?.entries?.[saved.index]?.frame && saved.names?.length === 2) return saved
  } catch {
    // A fresh frame still works when browser storage is unavailable.
  }
  return newMatch()
}

function describe(action) {
  if (action.type === 'pot') return `Potted ${action.count ?? 1} ${action.target} · +${points[action.target] * (action.count ?? 1)}`
  if (action.type === 'foul' && action.reds) return `Foul · ${action.reds} red removed`
  if (action.type === 'miss' && action.target) return `Missed ${action.target}`
  return title(action.type)
}

function App() {
  const [match, dispatch] = useReducer(timeline, null, load)
  const [panel, setPanel] = useState(null)
  const [count, setCount] = useState(0)
  const frame = match.entries[match.index].frame
  const playable = targets(frame)
  const done = frame.phase === 'done'
  const names = match.names.map((name, i) => name.trim() || `Player ${i + 1}`)
  const remaining = frame.colours.reduce((sum, colour) => sum + points[colour], 0) +
    (frame.phase === 'red' || frame.phase === 'nominate' ? frame.reds * 8 + (frame.phase === 'nominate' ? 7 : 0) : 0)
  const winner = frame.scores[0] > frame.scores[1] ? 0 : 1

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(match))
    } catch {
      // Keep the current frame playable without persistence.
    }
  }, [match])

  function record(action) {
    dispatch(action)
    setPanel(null)
  }

  function open(next, initial = 0) {
    setCount(initial)
    setPanel(panel === next ? null : next)
  }

  return (
    <main>
      <header>
        <div><p className="eyebrow">Carrooka snooker</p><h1>Scorekeeper</h1></div>
        <button onClick={() => open('reset')}>New frame</button>
      </header>
      <section className="scoreboard" aria-label="Scores">
        {names.map((name, player) => (
          <div className={frame.turn === player && !done ? 'player active' : 'player'} key={player}>
            <input aria-label={`Player ${player + 1} name`} maxLength={32} value={match.names[player]}
              placeholder={`Player ${player + 1}`}
              onChange={event => dispatch({ type: 'name', player, name: event.target.value })} />
            <strong aria-label={`${name}: ${frame.scores[player]} points`}>{frame.scores[player]}</strong>
            <small>{done ? 'Final score' : frame.turn === player ? 'At the board' : 'Waiting'}</small>
          </div>
        ))}
      </section>
      <section className="stats" aria-label="Frame statistics">
        <div><span>Break</span><strong>{frame.break}</strong></div>
        <div><span>Reds left</span><strong>{frame.reds}</strong></div>
        <div><span>Points left</span><strong>{remaining}</strong></div>
      </section>
      <section className="table">
        <div className="table-heading">
          <div role="status">
            <h2>{done ? frame.scores[0] === frame.scores[1] ? 'Frame drawn' : `${names[winner]} wins` :
              frame.phase === 'red' ? 'Pot a red' : frame.phase === 'nominate' && !frame.retry ?
                'Pot a nominated colour' : `Pot ${playable[0]}`}</h2>
            <p>{done ? 'Frame complete' : frame.phase === 'nominate' ? 'Respot the colour after a pot.' :
              frame.phase === 'clear' ? 'Leave potted colours off the board.' : 'Record every red potted in the shot.'}</p>
          </div>
          {frame.bonus && <span className="bonus">Bonus shot available</span>}
        </div>
        <div className="counters">
          {['red', ...colours].map(target => (
            <button className="counter" key={target} disabled={!playable.includes(target) || Boolean(panel)}
              aria-label={`Pot ${target} for ${points[target]} point${points[target] === 1 ? '' : 's'}`}
              onClick={() => record({ type: 'pot', target })}>
              <span className={`disc ${target}`}>{points[target]}</span>{title(target)}
            </button>
          ))}
        </div>
        {!done && !panel && <div className="actions">
          <button onClick={() => frame.bonus && frame.phase === 'nominate' && !frame.retry
            ? open('miss') : record({ type: 'miss', target: frame.retry })}>Miss</button>
          <button className="foul" onClick={() => frame.reds ? open('foul') : record({ type: 'foul' })}>Foul</button>
          {frame.phase === 'red' && frame.reds > 1 && <button onClick={() => open('reds', 2)}>Multiple reds</button>}
          {frame.bonus && <button onClick={() => record({ type: 'pass' })}>Pass turn</button>}
        </div>}
        {panel && <div className="panel">
          {panel === 'reset' && <>
            <p>Start a fresh frame. Who breaks?</p>
            {names.map((name, player) => <button key={player} onClick={() => record({ type: 'reset', player })}>{name}</button>)}
          </>}
          {panel === 'miss' && <>
            <p>Which colour was nominated? The bonus shot keeps the same target.</p>
            {playable.map(target => <button key={target} onClick={() => record({ type: 'miss', target })}>{title(target)}</button>)}
          </>}
          {(panel === 'reds' || panel === 'foul') && <>
            <label>{panel === 'reds' ? 'Reds potted in this shot' : 'Reds removed on the foul'}
              <select value={count} onChange={event => setCount(Number(event.target.value))}>
                {Array.from({ length: frame.reds + 1 }, (_, index) => index)
                  .slice(panel === 'reds' ? 2 : 0).map(value => <option key={value}>{value}</option>)}
              </select>
            </label>
            <button onClick={() => record(panel === 'reds' ? { type: 'pot', target: 'red', count } :
              { type: 'foul', reds: count })}>Record {panel === 'reds' ? 'pot' : 'foul'}</button>
          </>}
          <button onClick={() => setPanel(null)}>Cancel</button>
        </div>}
      </section>
      <section className="history">
        <div className="table-heading">
          <h2>Shot history</h2>
          <div className="actions">
            <button disabled={match.index === 0} onClick={() => record({ type: 'undo' })}>↶ Undo</button>
            <button disabled={match.index === match.entries.length - 1}
              onClick={() => record({ type: 'redo' })}>↷ Redo</button>
          </div>
        </div>
        {match.index === 0 ? <p>No shots recorded yet.</p> :
          <ol reversed>{match.entries.slice(1, match.index + 1).reverse().map(({ action, player, frame: entry }, index) =>
            <li key={match.index - index}><span><b>{names[player]}</b> · {describe(action)}</span>
              <span className="history-score">{entry.scores.join(' – ')}</span></li>)}</ol>}
      </section>
      <footer><a href="https://carrooka.com/films">How to play Carrooka</a><span>Frame saved on this device</span></footer>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
