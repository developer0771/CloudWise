// Multinomial naive Bayes over a small, inspectable vocabulary. Abstain on unknown text.
const words = (s) => s.toLowerCase().match(/[a-z]+/g) || []
const examples = [
  'college college school university student campus portal students timetable erp registration classes admissions academic',
  'food food delivery meals dinner lunch restaurant restaurant orders takeaway grocery ordering groceries',
  'steady constant uniform flat stable continuous always fixed even',
].map(words)
const vocabulary = new Set(examples.flat())
function profile(text) {
  const tokens = words(text).filter((t) => vocabulary.has(t))
  if (!tokens.length) return
  const scores = examples.map((doc) =>
    tokens.reduce(
      (score, t) =>
        score +
        Math.log(
          (1 + doc.filter((x) => x === t).length) /
            (doc.length + vocabulary.size),
        ),
      0,
    ),
  )
  return scores.indexOf(Math.max(...scores))
}
export function describe(text) {
  const s = text.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, '$1')
  const values = {}
  const fields = {
    users: /(\d+)\s*(?:users?|students?|customers?)\b/,
    storage: /(\d+(?:\.\d+)?)\s*gb\s*(?:of\s+)?(?:storage|disk)/,
    out: /(\d+(?:\.\d+)?)\s*gb\s*(?:of\s+)?(?:data[- ]?out|egress|outbound|transfer|bandwidth)/,
    rps: /(\d+(?:\.\d+)?)\s*(?:rps|req(?:uests?)?(?:\/s| per second))\b/,
  }
  for (const [key, regex] of Object.entries(fields)) {
    const match = regex.exec(s)
    if (match && !/[-.\d]$/.test(s.slice(0, match.index)))
      values[key] = Number(match[1])
  }
  if (/\b(os[- ]?(level )?(access|control)|root access)\b/.test(s))
    values.os =
      !/(no|without|don't need)\s+(?:root|os)|access (?:is )?not required/.test(
        s,
      )
  if (/on[- ]campus|campus[- ]only|private cloud/.test(s)) values.campus = true
  if (/off[- ]campus|public cloud/.test(s)) values.campus = false
  const size = s.match(/\b(small|medium|large) (?:vm|instance)/)?.[1]
  if (size) values.size = size[0].toUpperCase() + size.slice(1)
  const template = profile(
    s.replace(/on[- ]campus|off[- ]campus|campus[- ]only/g, ''),
  )
  if (values.rps === undefined && template !== undefined)
    values.template = template
  return values
}
