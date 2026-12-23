import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

type Props = {
  updates: string[]
  answers: { q: string; a: string }[]
  projects: { name: string; done: number; total: number }[]
  worried: boolean
  doneCount: number
}

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const STAR = 'M50 6 63 35 95 38 71 60 78 92 50 75 22 92 29 60 5 38 37 35Z'

// Each finished task lights one dot; a finished project joins them all
function Constellation({ name, done, total }: Props['projects'][number]) {
  const points = Array.from({ length: total }, (_, i) => [12 + (i * 176) / Math.max(1, total - 1), [38, 14, 30, 8, 42][i % 5]])
  return (
    <div>
      <p className="text-xs">{name}: {done} of {total}</p>
      <svg viewBox="0 0 200 50" className="w-full">
        <polyline points={points.slice(0, done).join(' ')} fill="none" stroke="#FF98A2" strokeWidth={done === total ? 2 : 0.7} />
        {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i < done ? 4 : 2.5} fill={i < done ? '#FF98A2' : '#555'} />)}
      </svg>
    </div>
  )
}

export default function StarBot({ updates, answers, projects, worried, doneCount }: Props) {
  const [index, setIndex] = useState(0)
  const [panel, setPanel] = useState<'update' | 'ask' | 'sky' | null>('update')
  const [answer, setAnswer] = useState('')
  const [party, setParty] = useState(false)
  const [sleepy, setSleepy] = useState(false)
  const [dizzy, setDizzy] = useState(false)
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const start = useRef({ x: 0, y: 0, moved: false })
  const [look, setLook] = useState({ x: 0, y: 0 })
  const [blink, setBlink] = useState(false)
  const bot = useRef<HTMLButtonElement>(null)
  const comet = useRef<HTMLSpanElement>(null)
  const lastDone = useRef(doneCount)
  const list = updates.length ? updates : ['All quiet for now.']
  const newest = list.join('|')

  // A new update arrives as a shooting star
  useEffect(() => {
    setIndex(0)
    if (still()) return
    comet.current?.animate(
      [{ transform: 'translate(-70vw, -70vh)', opacity: 1 }, { transform: 'translate(0, 0)', opacity: 0 }],
      { duration: 1100, easing: 'ease-in' })
  }, [newest])

  useEffect(() => {
    if (panel !== 'update') return
    const id = window.setInterval(() => setIndex((i) => i + 1), 7000)
    return () => window.clearInterval(id)
  }, [panel])

  // Celebrate when a task gets done
  useEffect(() => {
    const more = doneCount > lastDone.current
    lastDone.current = doneCount
    if (!more) return
    setParty(true)
    const id = window.setTimeout(() => setParty(false), 2500)
    return () => window.clearTimeout(id)
  }, [doneCount])

  // Sleep after 30 seconds without activity
  useEffect(() => {
    let id = 0
    const wake = () => {
      setSleepy(false)
      window.clearTimeout(id)
      id = window.setTimeout(() => setSleepy(true), 30_000)
    }
    wake()
    window.addEventListener('pointermove', wake)
    window.addEventListener('keydown', wake)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('pointermove', wake)
      window.removeEventListener('keydown', wake)
    }
  }, [])

  // Eyes follow the mouse and blink
  useEffect(() => {
    const follow = (e: PointerEvent) => {
      const box = bot.current?.getBoundingClientRect()
      if (!box) return
      const dx = e.clientX - (box.left + box.width / 2)
      const dy = e.clientY - (box.top + box.height / 2)
      const d = Math.hypot(dx, dy) || 1
      setLook({ x: (dx / d) * 2.5, y: (dy / d) * 2.5 })
    }
    const id = window.setInterval(() => {
      setBlink(true)
      window.setTimeout(() => setBlink(false), 150)
    }, 3500)
    window.addEventListener('pointermove', follow)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('pointermove', follow)
    }
  }, [])

  function down(e: ReactPointerEvent<HTMLButtonElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, y: e.clientY, moved: false }
    setDrag({ x: 0, y: 0 })
  }

  function move(e: ReactPointerEvent) {
    if (!drag) return
    const x = e.clientX - start.current.x
    const y = e.clientY - start.current.y
    if (Math.hypot(x, y) > 8) start.current.moved = true
    setDrag({ x, y })
  }

  function up() {
    setDrag(null)
    if (!start.current.moved) return
    setDizzy(true)
    window.setTimeout(() => setDizzy(false), 1500)
  }

  function tap() {
    if (start.current.moved) { start.current.moved = false; return }
    if (panel === 'update') setIndex((i) => i + 1)
    else setPanel('update')
  }

  const mood = dizzy ? 'dizzy' : party ? 'party' : worried ? 'worried' : sleepy ? 'sleepy' : 'happy'
  const line = { fill: 'none', stroke: '#000', strokeWidth: 3, strokeLinecap: 'round' as const }
  const tab = 'rounded-full border border-[#FF98A2] bg-black px-3 py-1 text-xs text-[#EFEFEF]'

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
      {panel && (
        <div className="max-h-[50vh] w-60 overflow-y-auto rounded-2xl border border-[#FF98A2] bg-black p-3 text-sm text-[#EFEFEF]">
          {panel === 'update' && <p aria-live="polite">{party ? 'Task done! Great work.' : list[index % list.length]}</p>}
          {panel === 'ask' && (
            <div className="space-y-2">
              {answers.map((x) => <button type="button" key={x.q} className={tab} onClick={() => setAnswer(x.q)}>{x.q}</button>)}
              <p aria-live="polite">{answers.find((x) => x.q === answer)?.a}</p>
            </div>
          )}
          {panel === 'sky' && (projects.length ? projects.map((p) => <Constellation key={p.name} {...p} />) : <p>No approved projects yet.</p>)}
          <button type="button" className="mt-2 text-xs underline" onClick={() => setPanel(null)}>Hide</button>
        </div>
      )}
      <div className="flex gap-1">
        <button type="button" className={tab} onClick={() => setPanel('ask')}>Ask</button>
      </div>
      <div className="relative">
        <span ref={comet} aria-hidden="true" className="pointer-events-none absolute left-8 top-8 text-3xl text-white opacity-0">★</span>
        <button ref={bot} type="button" aria-label="Star helper" onClick={tap}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          className="touch-none rounded-full"
          style={{
            transform: `translate(${drag?.x ?? 0}px, ${drag?.y ?? 0}px)`,
            transition: drag ? 'none' : 'transform 0.6s cubic-bezier(0.3, 1.8, 0.5, 1)',
          }}>
          <svg viewBox="0 0 100 100" className={`h-20 w-20 overflow-visible ${mood === 'party' ? 'motion-safe:animate-spin' : ''}`}>
            <path d={STAR} fill="#FF98A2" stroke="#FF98A2" strokeWidth="8" strokeLinejoin="round" />
            {[40, 60].map((x) =>
              mood === 'dizzy' ? <path key={x} d={`M${x - 4} 44l8 8m0-8l-8 8`} {...line} />
              : mood === 'sleepy' || blink ? <path key={x} d={`M${x - 5} 49h10`} {...line} />
              : <g key={x}><circle cx={x} cy="48" r="6" fill="#fff" /><circle cx={x + look.x} cy={48 + look.y} r="3" /></g>)}
            {mood === 'worried' && <path d="M33 39l12-4M67 39l-12-4" {...line} />}
            {mood === 'party' ? <path d="M41 58q9 16 18 0Z" />
              : <path d={mood === 'worried' ? 'M43 65q7-8 14 0' : 'M43 60q7 6 14 0'} {...line} />}
            {mood === 'sleepy' && <text x="78" y="20" fill="#EFEFEF" fontSize="18">z z</text>}
          </svg>
          {mood === 'party' && ['-left-2 top-0', 'right-0 -top-3', '-right-3 bottom-2', 'left-0 -bottom-2'].map((place) =>
            <span key={place} aria-hidden="true" className={`absolute ${place} text-[#FF98A2] motion-safe:animate-ping`}>★</span>)}
        </button>
      </div>
    </div>
  )
}
