export const colours = ['yellow', 'green', 'brown', 'blue', 'pink', 'black']
export const points = Object.fromEntries(['red', ...colours].map((name, index) => [name, index + 1]))

export function newFrame(turn = 0) {
  return { scores: [0, 0], turn, reds: 15, colours, phase: 'red', break: 0, bonus: false, retry: null }
}

export function targets(frame) {
  if (frame.phase === 'red') return ['red']
  if (frame.phase === 'nominate') return frame.retry ? [frame.retry] : frame.colours
  if (frame.phase === 'clear') return frame.colours.slice(0, 1)
  return []
}

export function shot(frame, action) {
  const allowed = targets(frame)
  if (!allowed.length) return frame
  if (action.type === 'pot') {
    const { target, count = 1 } = action
    if (!allowed.includes(target) || !Number.isInteger(count) || count < 1 ||
        (target === 'red' ? count > frame.reds : count !== 1)) return frame
    const value = points[target] * count
    const scores = frame.scores.map((score, player) => score + (player === frame.turn ? value : 0))
    const reds = frame.reds - (target === 'red' ? count : 0)
    const remaining = frame.phase === 'clear' ? frame.colours.slice(1) : frame.colours
    const phase = target === 'red' ? 'nominate' : reds > 0 ? 'red' : remaining.length ? 'clear' : 'done'
    return { ...frame, scores, reds, colours: remaining, phase, break: frame.break + value, retry: null }
  }
  if (action.type === 'miss' && frame.bonus) {
    if (frame.phase === 'nominate' && !allowed.includes(action.target)) return frame
    return { ...frame, bonus: false, retry: frame.phase === 'nominate' ? action.target : null }
  }
  if (!['miss', 'foul', 'pass'].includes(action.type)) return frame
  const removed = action.type === 'foul' ? action.reds ?? 0 : 0
  if (!Number.isInteger(removed) || removed < 0 || removed > frame.reds) return frame
  const reds = frame.reds - removed
  return { ...frame, reds, turn: 1 - frame.turn, bonus: action.type === 'foul', break: 0, retry: null, phase: reds ? 'red' : 'clear' }
}

export function timeline(state, action) {
  if (action.type === 'name') {
    return { ...state, names: state.names.map((name, index) => index === action.player ? action.name : name) }
  }
  if (action.type === 'undo') return { ...state, index: Math.max(0, state.index - 1) }
  if (action.type === 'redo') return { ...state, index: Math.min(state.entries.length - 1, state.index + 1) }
  if (action.type === 'reset') return newMatch(state.names, action.player)
  const current = state.entries[state.index].frame
  const frame = shot(current, action)
  if (frame === current) return state
  const entries = [...state.entries.slice(0, state.index + 1), { frame, action, player: current.turn }]
  return { ...state, entries, index: entries.length - 1 }
}

export function newMatch(names = ['Player 1', 'Player 2'], turn = 0) {
  return { names, entries: [{ frame: newFrame(turn) }], index: 0 }
}
