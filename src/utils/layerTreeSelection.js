export function diffLayerSelection(previousIds = [], nextIds = []) {
  const previous = [...new Set((previousIds || []).map(Number).filter(Number.isFinite))]
  const next = [...new Set((nextIds || []).map(Number).filter(Number.isFinite))]
  const previousSet = new Set(previous)
  const nextSet = new Set(next)
  return {
    added: next.filter(id => !previousSet.has(id)),
    removed: previous.filter(id => !nextSet.has(id)),
  }
}