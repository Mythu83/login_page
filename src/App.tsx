import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import data from './data.json'
type Role = 'Admin' | 'CEO' | 'Manager' | 'Finance' | 'Team Lead' | 'Member'
type Status = 'finance' | 'revise' | 'ceo' | 'rejected' | 'lead' | 'members'
type Task = { title: string; who: string; done: boolean; note: string; proof?: string; file?: string; fileName?: string; doneOn?: string; due?: string; priority?: string; review?: 'submitted' | 'returned'; comment?: string; blocker?: string; escalated?: boolean; seconds?: number; startedAt?: number }
type Report = { who: string; date: string; task: string; text: string }
type Purchase = { item: string; type: string; amount: number }
type Project = {
  id: string; name: string; team: string; members: string[]; due: string; description: string; budgetUse: string
  budget: number; revenue: number; message: string; status: Status; tasks: Task[]; purchases: Purchase[]; log: string[]; reports?: Report[]; updates?: string[]; changedOn?: string
  help?: { from: string; to: string; question: string; answer?: string }[]
  requests?: (Purchase & { status: 'Pending' | 'Accepted' | 'Rejected' })[]
  subs?: { name: string; monthly: number; renews: string }[]
}
import StarBot from './StarBot'

const users: { name: string; role: Role; email: string }[] = [
  { name: 'Vikram Das', role: 'Admin', email: 'admin@northstar.test' },
  { name: 'Anita Rao', role: 'CEO', email: 'ceo@northstar.test' },
  { name: 'Rahul Menon', role: 'Manager', email: 'manager@northstar.test' },
  { name: 'Sneha Iyer', role: 'Finance', email: 'finance@northstar.test' },
  { name: 'Divya Nair', role: 'Team Lead', email: 'lead@northstar.test' },
  { name: 'Arun Kumar', role: 'Member', email: 'arun@northstar.test' },
  { name: 'Priya Sharma', role: 'Member', email: 'priya@northstar.test' },
  { name: 'Meena Ravi', role: 'Member', email: 'meena@northstar.test' },
  { name: 'Karthik Raj', role: 'Member', email: 'karthik@northstar.test' },
]

const adminPages = ['Overview', 'History', 'Approvals', 'Budget',
  'Daily brief', 'Risk radar', 'Approval tracker', 'Workload', 'Budget what-if', 'Tasks',
  'Value score', 'Purchase requests', 'Overspend alerts', 'Subscriptions',
  'Daily progress', 'Task assigner', 'Proof review', 'Blockers', 'Kanban', 'Standup', 'Skill match', 'Team',
  'My day', 'Focus timer', 'My progress', 'Feedback inbox', 'Ask a teammate', 'Leave planner']

const pages: Record<Role, string[]> = {
  Admin: adminPages,
  CEO: ['Overview', 'Approvals', 'Budget', 'History'],
  Manager: ['Daily brief', 'Risk radar', 'Approval tracker', 'Workload', 'Budget what-if', 'Projects', 'Assign project', 'Tasks', 'Teams'],
  Finance: ['Overview', 'Budget', 'Value score', 'Purchase requests', 'Overspend alerts', 'Subscriptions'],
  'Team Lead': ['Projects', 'Daily progress', 'Task assigner', 'Proof review', 'Blockers', 'Kanban', 'Standup', 'Skill match', 'Purchase requests', 'Team'],
  Member: ['My projects', 'Tasks', 'My day', 'Focus timer', 'My progress', 'Feedback inbox', 'Ask a teammate', 'Leave planner'],
}

const labels: Record<Status, string> = {
  finance: 'With Finance', revise: 'New proposal requested', ceo: 'Waiting for CEO',
  rejected: 'Rejected', lead: 'Approved, with team lead', members: 'Approved, with members',
}

const card = 'rounded-2xl border border-white/15 bg-white/[0.07] py-6 px-5 text-sm leading-7 text-[#EFEFEF] shadow-lg shadow-black/40 backdrop-blur-md'
const field = 'w-full rounded-[11px] border border-[#EFEFEF]/25 bg-black px-3 py-2 text-[#EFEFEF] placeholder:text-[#8C8C8C]'
const button = 'rounded-2xl bg-[#FF98A2] px-5 py-3 font-black uppercase text-black hover:bg-[#EFEFEF] disabled:opacity-40'
const plain = 'rounded-2xl border border-[#FF98A2] bg-black px-5 py-3 font-black uppercase text-[#EFEFEF] hover:bg-[#FF98A2] hover:text-black disabled:opacity-40'
const waitingTone = 'border border-[#8C8C8C] text-[#EFEFEF]'
const doneTone = 'bg-[#FF98A2] text-black'
const stopTone = 'border border-[#FF98A2] text-[#FF98A2]'
const tones: Record<Status, string> = { finance: waitingTone, revise: stopTone, ceo: waitingTone, rejected: stopTone, lead: doneTone, members: doneTone }
const initials = (name: string) => name.split(' ').map((w) => w[0]).join('')
const money = (n: number) => `$${n.toLocaleString()}`
const spentOn = (p: Project) => p.purchases.reduce((sum, x) => sum + x.amount, 0)
const approved = (p: Project) => p.status === 'lead' || p.status === 'members'
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

// Simple rules, so every flag can be explained
function risk(p: Project): { level: 'Red' | 'Amber' | 'Green'; why: string } {
  const left = daysBetween(today(), p.due)
  const done = percent(p)
  if (done === 100) return { level: 'Green', why: 'All tasks are done' }
  if (left < 0) return { level: 'Red', why: `Overdue by ${-left} days, ${done}% done` }
  if (left <= 14 && done < 50) return { level: 'Amber', why: `${left} days left, only ${done}% done` }
  const last = p.reports?.[p.reports.length - 1]?.date ?? p.changedOn
  if (p.status === 'members' && last && daysBetween(last, today()) >= 3) return { level: 'Amber', why: `No report for ${daysBetween(last, today())} days` }
  return { level: 'Green', why: `${left} days left, ${done}% done` }
}

const skills: Record<string, string[]> = {
  'Arun Kumar': ['build', 'board', 'frontend'],
  'Priya Sharma': ['design', 'sketch', 'layout', 'chart'],
  'Meena Ravi': ['backlog', 'define', 'backend', 'plan'],
  'Karthik Raj': ['test', 'review'],
}

const STORE = 'northstar-projects-v1'
const proposals = data.proposals

// In data.json, "day:3" means three days from today
const withDates = <T,>(value: unknown): T => JSON.parse(JSON.stringify(value).replace(/day:(-?\d+)/g, (_, n) => new Date(Date.now() + Number(n) * 86_400_000).toLocaleDateString('en-CA')))
const today = () => new Date().toLocaleDateString('en-CA')
const percent = (p: Project) => p.tasks.length ? Math.round((p.tasks.filter((t) => t.done).length / p.tasks.length) * 100) : 0

function load(): Project[] {
  try { return JSON.parse(localStorage.getItem(STORE) ?? '[]') } catch { return [] }
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return <div className={card}><p className="text-xs text-[#8C8C8C]">{label}</p><p className="text-xl font-bold">{value}</p></div>
}

type Chart = { title: string; note?: string; groups: { name: string; bars: [string, number, string, string][] }[] }

// Each bar is [label, value, text to show, colour]
function BarChart({ title, note, groups }: Chart) {
  const max = Math.max(1, ...groups.flatMap((g) => g.bars.map((b) => b[1])))
  return (
    <section className={`${card} space-y-4`}>
      <h2 className="text-lg">{title}</h2>
      {note && <p className="text-xs text-[#8C8C8C]">{note}</p>}
      {groups.map((g) => (
        <div key={g.name} className="space-y-1">
          {g.name && <b>{g.name}</b>}
          {g.bars.map(([label, value, text, color]) => (
            <div key={label} className="flex items-center gap-3 text-xs">
              <span className="w-28 shrink-0">{label}</span>
              <div className="h-3 flex-1 rounded-full bg-[#EFEFEF]/10"><div className={`h-full rounded-full ${color}`} style={{ width: `${(value / max) * 100}%` }} /></div>
              <span className="w-20 text-right">{text}</span>
            </div>
          ))}
        </div>
      ))}
      {!groups.length && <p className="text-[#8C8C8C]">No data for this graph yet.</p>}
    </section>
  )
}

const about: Record<string, string> = {
  Overview: 'All projects with their status, budget and details.',
  Projects: 'The projects you can see, and where each one stands.',
  'My projects': 'The projects you have been assigned to.',
  'Assign project': 'Pick a proposal, set its budget and send it to Finance.',
  Approvals: 'Projects waiting for the CEO to approve or reject.',
  History: 'Who did what, and when.',
  Budget: 'Approved money, what has been spent, savings and expected profit.',
  Tasks: 'Each task, who is doing it, its proof and its latest update.',
  Teams: 'What each team member is working on.',
  Team: 'What each team member is working on.',
  'Daily brief': 'Today at a glance: problems, finished work and reports.',
  'Risk radar': 'Which projects may miss their deadline. Red is overdue, Amber needs watching, Green is fine.',
  'Approval tracker': 'Who has each project now, and for how long.',
  Workload: 'Who is free and who is busy, so you can share work fairly.',
  'Budget what-if': 'Try different team sizes and days to estimate a cost.',
  'Value score': 'Which proposals earn the most for each dollar spent.',
  'Purchase requests': 'Tools the team lead asks for, which Finance accepts or rejects.',
  'Overspend alerts': 'Projects spending money faster than work is getting done.',
  Subscriptions: 'Monthly tools and when they renew.',
  'Daily progress': 'How much work is done today, with members’ reports.',
  'Task assigner': 'Choose who does each task, by when and how urgently.',
  'Proof review': 'Check members’ proof, then approve it or send it back.',
  Blockers: 'Members who are stuck and need help.',
  Kanban: 'Tasks arranged by stage: To do, In progress, In review, Done.',
  Standup: 'What each member did yesterday and today.',
  'Skill match': 'Suggests the best person for each task.',
  'My day': 'What to work on first today.',
  'Focus timer': 'Record the time you spend on a task.',
  'My progress': 'Your finished tasks, timeliness and reporting streak.',
  'Feedback inbox': 'Comments, approvals and updates from your team lead.',
  'Ask a teammate': 'Get help from someone on the same project.',
  'Leave planner': 'Mark the days you will be away.',
}
function AddTask({ projects, people, onAdd }: { projects: Project[]; people: string[]; onAdd: (p: Project, title: string, who: string, due: string) => void }) {
  const [projectId, setProjectId] = useState('')
  const [title, setTitle] = useState('')
  const [who, setWho] = useState('')
  const [due, setDue] = useState('')
  const [message, setMessage] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    const project = projects.find((p) => p.id === projectId)
    const name = title.trim()
    if (!project || !name) return
    if (project.tasks.some((t) => t.title.toLowerCase() === name.toLowerCase())) return setMessage('That task already exists.')
    onAdd(project, name, who || people[0], due)
    setTitle('')
    setDue('')
    setMessage(`Added “${name}”.`)
  }

  return (
    <details className={card}>
      <summary className="cursor-pointer font-black uppercase">Add task</summary>
      {!projects.length ? <p>You need an approved project first.</p> : (
        <form onSubmit={submit} className="mt-3 space-y-3">
          <select required aria-label="Project" className={field} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Choose a project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input required aria-label="Task" placeholder="Task name" className={field} value={title} onChange={(e) => setTitle(e.target.value)} />
          {people.length > 1 && (
            <select aria-label="Assign to" className={field} value={who || people[0]} onChange={(e) => setWho(e.target.value)}>
              {people.map((n) => <option key={n}>{n}</option>)}
            </select>
          )}
          <label className="block">Due date (optional)<input type="date" className={field} value={due} onChange={(e) => setDue(e.target.value)} /></label>
          <button className={button}>Add task</button>
          <p aria-live="polite">{message}</p>
        </form>
      )}
    </details>
  )
}
function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [message, setMessage] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setMessage('Creating account…')
    try {
      const res = await fetch('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const body = await res.json()
      if (res.ok) return setMessage(`Account created for ${body.email}.`)
      setMessage(Array.isArray(body.detail) ? body.detail[0].msg : body.detail ?? 'Could not register.')
    } catch {
      setMessage('Cannot reach the server.')
    }
  }

  return (
    <details className={`${card} mt-4`}>
      <summary className="cursor-pointer font-black uppercase">Create account</summary>
      <form onSubmit={submit} className="mt-3 space-y-3">
        <input required minLength={2} maxLength={50} placeholder="Name" aria-label="Name" className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input required type="email" placeholder="Email" aria-label="New email" className={field} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input required type="password" minLength={8} placeholder="Password (8 or more)" aria-label="New password" className={field} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button className={button}>Register</button>
        <p aria-live="polite">{message}</p>
      </form>
    </details>
  )
}

export default function App() {
  const [user, setUser] = useState<(typeof users)[number] | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [page, setPage] = useState('')
  const [projects, setProjects] = useState<Project[]>(load)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [choice, setChoice] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [, setTick] = useState(0)
  const [leaves, setLeaves] = useState<Record<string, string[]>>(() => {
    try { return JSON.parse(localStorage.getItem('northstar-leave') ?? '{}') } catch { return {} }
  })
  const away = (name: string, date: string) => (leaves[name] ?? []).includes(date)

  useEffect(() => {
    try { localStorage.setItem('northstar-leave', JSON.stringify(leaves)) } catch { /* storage unavailable */ }
  }, [leaves])

  // Redraw every second so a running timer counts up
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify(projects)) } catch { /* storage unavailable */ }
  }, [projects])

  // Refresh when another tab in this browser saves a change
  useEffect(() => {
    const sync = (e: StorageEvent) => { if (e.key === STORE) setProjects(load()) }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const draft = (key: string, fallback = '') => drafts[key] ?? fallback
  const setDraft = (key: string, value: string) => setDrafts((d) => ({ ...d, [key]: value }))
  const update = (id: string, change: Partial<Project>, entry?: string) =>
    setProjects((list) => list.map((p) => p.id === id ? { ...p, ...change, changedOn: change.status ? today() : p.changedOn, log: entry ? [...p.log, `${new Date().toLocaleString()}: ${user?.name} ${entry}`] : p.log } : p))

  async function signIn(event: FormEvent) {
    event.preventDefault()
    setError('')
    const mail = email.trim().toLowerCase()
    try {
      let res = await fetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mail, password }),
      })
      // Some FastAPI logins expect form data with "username"
      if (res.status === 422) {
        res = await fetch('/auth/login', {
          method: 'POST',
          body: new URLSearchParams({ username: mail, password }),
        })
      }
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return setError(`Login failed (${res.status}): ${JSON.stringify(data.detail ?? data)}`)
      const account = data.user ?? data
      setUser({ name: account.name ?? mail.split('@')[0], email: mail, role: 'Manager' })
      setPage(pages.Manager[0])
    } catch {
      setError('Cannot reach the server.')
    }
  }

  function signOut() {
    setUser(null); setEmail(''); setPassword(''); setError(''); setDrafts({}); setChoice('')
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-transparent p-4">
        <div className="w-full max-w-sm">
          <p className="wordmark text-center text-[clamp(4rem,20vw,9rem)]">northstar</p>
          <form onSubmit={signIn} className={`${card} space-y-4`}>
            <h1 className="text-2xl font-bold">Sign in to northstar</h1>
            <input className={field} type="email" required placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className={field} type="password" required placeholder="Password" aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p role="alert" className="text-[#FF98A2]">{error}</p>}
            <button className={`${button} w-full`}>Sign in</button>
          </form>
          <Register />
        </div>
      </main>
    )
  }

  const role = user.role
  const visible = projects.filter((p) =>
    role === 'Team Lead' ? approved(p) : role === 'Member' ? p.status === 'members' && p.members.includes(user.name) : true)

  // Shared project card. Money is shown only to CEO, Finance and Manager.
  const myTasks = visible.filter(approved).flatMap((p) => p.tasks)
    .filter((t) => role !== 'Member' || t.who === user.name)
  const open = myTasks.filter((t) => !t.done)
  const updates = [
    `Hi ${user.name.split(' ')[0]}! You have ${open.length} open tasks.`,
    ...open.filter((t) => t.blocker).map((t) => `${t.title} is blocked.`),
    ...visible.filter((p) => approved(p) && risk(p).level !== 'Green').map((p) => `${p.name}: ${risk(p).why}`),
  ]
  const details = (p: Project, actions?: ReactNode) => (
    <article key={p.id} className={`${card} space-y-2`}>
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="text-base font-bold">{p.name}</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${role === 'Manager' && (p.status === 'finance' || p.status === 'ceo') ? tones.ceo : tones[p.status]}`}>{role === 'Manager' && (p.status === 'finance' || p.status === 'ceo') ? 'Under review' : labels[p.status]}</span>
      </div>
      <p>{p.description}</p>
      <p className="text-xs text-[#8C8C8C]">Team: {p.team} · Lead: Divya Nair · Members: {p.members.join(', ')} · Due: {p.due}</p>
      {['Admin', 'CEO', 'Finance', 'Manager'].includes(role) && <p className="text-xs">Budget: <b>{money(p.budget)}</b> · Expected revenue: {money(p.revenue)} · Use: {p.budgetUse}</p>}
      {approved(p) && (
        <div className="text-xs">
          <p>Work completed: {percent(p)}%</p>
          <progress className="w-full" max={100} value={percent(p)} />
          {p.updates?.map((u, i) => <p key={i}>Team lead update, {u}</p>)}
        </div>
      )}
      {p.message && <p className="rounded-lg border-l-2 border-[#FF98A2] p-2 text-xs">Manager’s message: {p.message}</p>}
      {actions}
    </article>
  )

  const taskRows = (p: Project) => (
    <ul className="space-y-6 border-t border-[#EFEFEF]/20 pt-4">
      {p.tasks.map((t, i) => {
        const change = (c: Partial<Task>, report?: string) => update(p.id, {
          tasks: p.tasks.map((x, n) => n === i ? { ...x, ...c } : x),
          ...(report && { reports: [...(p.reports ?? []), { who: user.name, date: today(), task: t.title, text: report }] }),
        }, report && `reported on ${t.title}: ${report}`)
        const mine = role === 'Member' && t.who === user.name
        const key = `${p.id}-${i}`
        return (
          <li key={t.title} className="space-y-3 text-xs">
            <p><b>{t.title}</b> · {t.who} · {t.done ? `Done on ${t.doneOn}` : t.review === 'submitted' ? 'In review' : 'In progress'} · Due {t.due ?? p.due}{t.priority && ` · ${t.priority} priority`} · Report to Divya Nair</p>
            {t.review === 'returned' && <p className="text-[#FF98A2]">Sent back: {t.comment}</p>}
            {mine && !t.done && t.review !== 'submitted' && (
              <button className={button} disabled={!t.proof?.trim() && !t.file} onClick={() => change({ review: 'submitted' }, 'Submitted proof for review')}>Submit for review</button>
            )}
            {mine && !t.done && (t.blocker
              ? <p className="text-[#FF98A2]">Blocked: {t.blocker}{t.escalated && ' (passed to manager)'}</p>
              : <div className="flex gap-2">
                  <input className={field} aria-label={`Blocker for ${t.title}`} placeholder="Stuck? Say why" value={draft(`blk-${key}`)} onChange={(e) => setDraft(`blk-${key}`, e.target.value)} />
                  <button className={plain} disabled={!draft(`blk-${key}`).trim()} onClick={() => { change({ blocker: draft(`blk-${key}`).trim() }); setDraft(`blk-${key}`, '') }}>I’m stuck</button>
                </div>)}
            {mine && !t.done && (
              <div className="space-y-1">
                <input className={field} aria-label={`Proof for ${t.title}`} placeholder="Proof: link or short description (needed before ticking)" value={t.proof ?? ''} onChange={(e) => change({ proof: e.target.value })} />
                <label className="block">Or attach a file (under 500 KB)
                  <input type="file" className="block" onChange={(e) => {
                    const chosen = e.target.files?.[0]
                    if (!chosen) return
                    if (chosen.size > 500_000) { alert('Choose a file under 500 KB.'); e.target.value = ''; return }
                    const reader = new FileReader()
                    reader.onload = () => change({ file: String(reader.result), fileName: chosen.name })
                    reader.readAsDataURL(chosen)
                  }} />
                </label>
              </div>
            )}
            {t.proof && (!mine || t.done) && <p className="break-all">Proof: {t.proof}</p>}
            {t.file && <a className="underline" href={t.file} download={t.fileName}>{t.fileName}</a>}
            {mine && (
              <div className="flex gap-2">
                <input className={field} aria-label={`Today’s work on ${t.title}`} placeholder="What did you do today?" value={draft(key)} onChange={(e) => setDraft(key, e.target.value)} />
                <button className={button} disabled={!draft(key).trim()} onClick={() => { change({ note: draft(key).trim() }, draft(key).trim()); setDraft(key, '') }}>Send to lead</button>
              </div>
            )}
            {t.note && <p>Latest update: {t.note}</p>}
          </li>
        )
      })}
    </ul>
  )

  function progressPage() {
    if (!visible.length) return <p className={card}>No approved projects yet.</p>
    return visible.map((p) => {
      const key = `lead-${p.id}`
      const reports = [...(p.reports ?? [])].reverse()
      return details(p, <>
        <p className="text-xs font-semibold">Completed today: {p.tasks.filter((t) => t.done && t.doneOn === today()).length} of {p.tasks.length} tasks</p>
        {taskRows(p)}
        <div className="text-xs">
          <p className="font-semibold">Daily reports from members</p>
          {reports.map((r, i) => <p key={i}>{r.date} · {r.who} · {r.task}: {r.text}</p>)}
          {!reports.length && <p>No reports yet.</p>}
        </div>
        <div className="flex gap-2">
          <input className={field} aria-label={`Update on ${p.name}`} placeholder="Your update on this project" value={draft(key)} onChange={(e) => setDraft(key, e.target.value)} />
          <button className={button} disabled={!draft(key).trim()} onClick={() => { update(p.id, { updates: [...(p.updates ?? []), `${today()}: ${draft(key).trim()}`] }, 'posted a project update'); setDraft(key, '') }}>Post update</button>
        </div>
      </>)
    })
  }

  // Finance and CEO decisions
  function reviewActions(p: Project) {
    const note = draft(`note-${p.id}`).trim()
    const amount = Number(draft(`amount-${p.id}`, String(p.budget)))
    const decide = (status: Status, verb: string) => {
      update(p.id, { status, budget: role === 'Finance' ? amount : p.budget },
        `${verb}${role === 'Finance' ? ` (budget ${money(p.budget)} to ${money(amount)})` : ''}${note ? `. Note: ${note}` : ''}`)
      setDraft(`note-${p.id}`, '')
    }
    return (
      <div className="space-y-2 border-t border-[#EFEFEF]/20 pt-3">
        {role === 'Finance' && <label className="block text-xs">Budget (increase or decrease)<input type="number" min="1" className={field} value={draft(`amount-${p.id}`, String(p.budget))} onChange={(e) => setDraft(`amount-${p.id}`, e.target.value)} /></label>}
        <input className={field} placeholder="Note (required to reject or ask for a new proposal)" aria-label="Note" value={draft(`note-${p.id}`)} onChange={(e) => setDraft(`note-${p.id}`, e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <button className={button} disabled={!(amount > 0)} onClick={() => role === 'Finance' ? decide('ceo', 'accepted') : decide('lead', 'approved')}>{role === 'Finance' ? 'Accept' : 'Approve'}</button>
          <button className={plain} disabled={!note} onClick={() => decide('rejected', 'rejected')}>Reject</button>
          {role === 'Finance' && <button className={plain} disabled={!note} onClick={() => decide('revise', 'asked for another proposal')}>Ask for another proposal</button>}
        </div>
      </div>
    )
  }

  function assignPage() {
    const revising = projects.filter((p) => p.status === 'revise')
    const open = proposals.filter((x) => !projects.some((p) => p.id === x.id))
    const redo = revising.find((p) => p.id === choice)
    const source = redo ?? open.find((x) => x.id === choice)
    const budget = draft(`b-${choice}`, String(source?.budget ?? ''))
    const use = draft(`u-${choice}`, source?.budgetUse ?? '')
    const message = draft(`m-${choice}`, redo?.message ?? '')
    function submit(event: FormEvent) {
      event.preventDefault()
      if (!source || !(Number(budget) > 0) || !use.trim() || !message.trim()) return
      const values = { budget: Number(budget), budgetUse: use.trim(), message: message.trim(), status: 'finance' as Status }
      const entry = `${new Date().toLocaleString()}: ${user!.name} proposed ${money(values.budget)}`
      if (redo) update(redo.id, values, `sent a new proposal of ${money(values.budget)}`)
      else {
        const x = open.find((o) => o.id === choice)!
        setProjects([...projects, { ...x, ...values, changedOn: today(), tasks: x.tasks.map((title, i) => ({ title, who: x.members[i % x.members.length], done: false, note: '' })), purchases: [], log: [entry] }])
      }
      setChoice('')
      setDrafts({})
    }
    return (
      <form onSubmit={submit} className={`${card} space-y-3`}>
        <label className="block">Project from data.json
          <select required className={field} value={choice} onChange={(e) => setChoice(e.target.value)}>
            <option value="">Choose a project</option>
            {open.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            {revising.map((p) => <option key={p.id} value={p.id}>{p.name} (new proposal requested)</option>)}
          </select>
        </label>
        {source && <>
          <p>{source.description}</p>
          <p className="text-xs">{source.team} · {source.members.join(', ')} · Due {source.due}</p>
          {redo && <p className="text-xs text-[#FF98A2]">{redo.log[redo.log.length - 1]}</p>}
          <label className="block">Budget<input required type="number" min="1" className={field} value={budget} onChange={(e) => setDraft(`b-${choice}`, e.target.value)} /></label>
          <label className="block">How the budget will be used<input required className={field} value={use} onChange={(e) => setDraft(`u-${choice}`, e.target.value)} /></label>
          <label className="block">Message to the team lead<textarea required className={field} value={message} onChange={(e) => setDraft(`m-${choice}`, e.target.value)} /></label>
          <button className={button}>Send to Finance</button>
        </>}
      </form>
    )
  }

  function budgetPage() {
    const list = projects.filter(approved)
    const budget = list.reduce((s, p) => s + p.budget, 0)
    const spent = list.reduce((s, p) => s + spentOn(p), 0)
    const revenue = list.reduce((s, p) => s + p.revenue, 0)
    return (
      <>
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Approved budget" value={money(budget)} />
          <Stat label="Money spent" value={money(spent)} />
          <Stat label="Savings (unspent)" value={money(budget - spent)} />
          <Stat label="Projected profit" value={money(revenue - spent)} />
        </div>
        {list.map((p) => {
          const item = draft(`item-${p.id}`)
          const cost = Number(draft(`cost-${p.id}`))
          const type = draft(`type-${p.id}`, 'Tool')
          return (
            <section key={p.id} className={`${card} space-y-2`}>
              <h2 className="font-bold">{p.name}</h2>
              <p className="text-xs">Budget {money(p.budget)} · Spent {money(spentOn(p))} · Savings {money(p.budget - spentOn(p))} · Projected profit {money(p.revenue - spentOn(p))}</p>
              {p.purchases.map((x, i) => <p key={i} className="flex justify-between border-t border-[#EFEFEF]/20 pt-1 text-xs"><span>{x.type}: {x.item}</span><span>{money(x.amount)}</span></p>)}
              {p.purchases.length === 0 && <p className="text-xs text-[#8C8C8C]">No purchases yet.</p>}
              {role === 'Finance' && (
                <div className="flex flex-wrap gap-2">
                  <select aria-label="Purchase type" className="rounded-[11px] border border-[#EFEFEF]/25 bg-black px-2" value={type} onChange={(e) => setDraft(`type-${p.id}`, e.target.value)}>
                    {['Tool', 'Agent', 'Other'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                  <input className="rounded-[11px] border border-[#EFEFEF]/25 bg-black px-3 py-2" placeholder="What was bought" aria-label="Item" value={item} onChange={(e) => setDraft(`item-${p.id}`, e.target.value)} />
                  <input className="w-32 rounded-[11px] border border-[#EFEFEF]/25 bg-black px-3 py-2" type="number" min="1" placeholder="Amount" aria-label="Amount" value={draft(`cost-${p.id}`)} onChange={(e) => setDraft(`cost-${p.id}`, e.target.value)} />
                  <button className={button} disabled={!item.trim() || !(cost > 0) || cost > p.budget - spentOn(p)} onClick={() => {
                    update(p.id, { purchases: [...p.purchases, { item: item.trim(), type, amount: cost }] }, `recorded ${type.toLowerCase()} purchase: ${item.trim()}, ${money(cost)}`)
                    setDraft(`item-${p.id}`, ''); setDraft(`cost-${p.id}`, '')
                  }}>Add purchase</button>
                </div>
              )}
            </section>
          )
        })}
        {list.length === 0 && <p className={card}>No approved projects yet.</p>}
      </>
    )
  }

  function managerPage() {
    const live = projects.filter((p) => p.status !== 'rejected')
    const active = projects.filter(approved)

    if (page === 'Risk radar') {
      const order = { Red: 0, Amber: 1, Green: 2 }
      const rows = live.map((p) => ({ p, ...risk(p) })).sort((a, b) => order[a.level] - order[b.level])
      return rows.length ? rows.map((r) => (
        <section key={r.p.id} className={`${card} flex flex-wrap items-center gap-3`}>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${r.level === 'Red' ? 'bg-red-600 text-white' : r.level === 'Amber' ? 'bg-amber-400 text-black' : 'bg-emerald-500 text-black'}`}>{r.level}</span>
          <b>{r.p.name}</b><span className="text-xs">{r.why}</span>
        </section>
      )) : <p className={card}>No projects to check yet.</p>
    }

    if (page === 'Approval tracker') {
      const holder: Record<Status, string> = { finance: 'Finance', ceo: 'CEO', revise: 'You (new proposal)', rejected: 'Closed: rejected', lead: 'Team lead', members: 'Members' }
      return projects.length ? projects.map((p) => (
        <section key={p.id} className={card}>
          <h2 className="text-lg">{p.name}</h2>
          <p>Now with: <b>{holder[p.status]}</b>{p.changedOn && `, for ${daysBetween(p.changedOn, today())} days`}</p>
        </section>
      )) : <p className={card}>Nothing has been sent for approval.</p>
    }

    if (page === 'Workload') {
      return users.filter((u) => u.role === 'Member').map((u) => {
        const open = active.flatMap((p) => p.tasks.filter((t) => t.who === u.name && !t.done))
        return (
          <section key={u.email} className={card}>
            <h2 className="text-lg">{u.name}</h2>
            <p>{open.length} open tasks: <b>{open.length === 0 ? 'Free' : open.length < 4 ? 'Balanced' : 'Busy'}</b></p>
            <progress className="w-full" max={6} value={open.length} />
          </section>
        )
      })
    }

    if (page === 'Budget what-if') {
      const num = (key: string, fallback: string) => Number(draft(key, fallback))
      const estimate = num('people', '2') * num('days', '30') * num('rate', '200') + num('tools', '1000')
      const target = projects.find((p) => p.id === draft('target'))
      return (
        <section className={`${card} space-y-3`}>
          {([['people', 'People', '2'], ['days', 'Working days', '30'], ['rate', 'Cost per person per day', '200'], ['tools', 'Tools and agents', '1000']]).map(([key, label, fallback]) => (
            <label key={key} className="block">{label}<input type="number" min="0" className={field} value={draft(key, fallback)} onChange={(e) => setDraft(key, e.target.value)} /></label>
          ))}
          <label className="block">Compare with
            <select className={field} value={draft('target')} onChange={(e) => setDraft('target', e.target.value)}>
              <option value="">No project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <p className="text-2xl font-bold">Estimate: {money(estimate)}</p>
          {target && <p>{estimate > target.budget ? `Over budget by ${money(estimate - target.budget)}` : `Within budget, ${money(target.budget - estimate)} spare`}</p>}
        </section>
      )
    }

    // Daily brief
    const finished = active.flatMap((p) => p.tasks.filter((t) => t.done && t.doneOn === today()).map((t) => `${t.who} finished ${t.title} (${p.name})`))
    const reports = active.flatMap((p) => (p.reports ?? []).filter((r) => r.date === today()).map((r) => `${r.who}, ${p.name}: ${r.text}`))
    const attention = [
      ...active.flatMap((p) => p.tasks.filter((t) => t.blocker && t.escalated).map((t) => `${p.name}: ${t.who} is blocked, ${t.blocker}`)),
      ...projects.filter((p) => p.status === 'revise').map((p) => `${p.name}: Finance wants a new proposal`),
      ...projects.filter((p) => p.status === 'rejected').map((p) => `${p.name}: rejected`),
      ...live.filter((p) => risk(p).level !== 'Green').map((p) => `${p.name}: ${risk(p).why}`),
    ]
    const bar = (label: string, value: number, width: number, color: string, unit = '%') => (
      <div className="flex items-center gap-3 text-xs">
        <span className="w-28 shrink-0">{label}</span>
        <div className="h-3 flex-1 rounded-full bg-[#EFEFEF]/10"><div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, width)}%` }} /></div>
        <span className="w-12 text-right">{value}{unit}</span>
      </div>
    )
    const groups: [string, Status[]][] = [['Under review', ['finance', 'ceo']], ['New proposal', ['revise']], ['Approved', ['lead', 'members']], ['Rejected', ['rejected']]]
    const charts = (
      <div key="charts" className="space-y-6">
        <section className={`${card} space-y-4`}>
          <h2 className="text-lg">Work done vs budget spent</h2>
          <p className="text-xs text-[#8C8C8C]">If the pink bar is much longer than the green one, money is going faster than work.</p>
          {active.map((p) => {
            const spent = Math.round((spentOn(p) / p.budget) * 100)
            return (
              <div key={p.id} className="space-y-1">
                <b>{p.name}</b>
                {bar('Work done', percent(p), percent(p), 'bg-emerald-400')}
                {bar('Budget spent', spent, spent, 'bg-[#FF98A2]')}
              </div>
            )
          })}
          {!active.length && <p className="text-[#8C8C8C]">The graph appears once a project is approved.</p>}
        </section>
        <section className={`${card} space-y-3`}>
          <h2 className="text-lg">Projects by status</h2>
          <p className="text-xs text-[#8C8C8C]">How many projects are waiting, approved or rejected.</p>
          {groups.map(([label, list]) => {
            const count = projects.filter((p) => list.includes(p.status)).length
            return <div key={label}>{bar(label, count, projects.length ? (count / projects.length) * 100 : 0, 'bg-sky-400', '')}</div>
          })}
        </section>
      </div>
    )
    return [charts, ...([['Needs your attention', attention], ['Finished today', finished], ['Reports today', reports]] as [string, string[]][]).map(([title, items]) => (
      <section key={title} className={card}>
        <h2 className="text-lg">{title}</h2>
        {items.length ? items.map((item, i) => <p key={i}>{item}</p>) : <p className="text-[#8C8C8C]">Nothing yet.</p>}
      </section>
    ))]
  }

  function financePage() {
    const active = projects.filter(approved)

    if (page === 'Value score') {
      const rows = projects.filter((p) => p.status !== 'rejected').map((p) => ({ p, score: p.revenue / p.budget })).sort((a, b) => b.score - a.score)
      return rows.length ? rows.map(({ p, score }, i) => (
        <section key={p.id} className={card}>
          <h2 className="text-lg">{i + 1}. {p.name}</h2>
          <p><b>{score.toFixed(2)}</b> expected revenue per $1 of budget ({money(p.revenue)} on {money(p.budget)})</p>
        </section>
      )) : <p className={card}>No proposals to score yet.</p>
    }

    if (page === 'Overspend alerts') {
      const rows = active.map((p) => ({ p, used: Math.round((spentOn(p) / p.budget) * 100), done: percent(p) }))
      return rows.length ? rows.map(({ p, used, done }) => (
        <section key={p.id} className={card}>
          <h2 className="text-lg">{p.name}</h2>
          <p><b>{used >= 80 && done <= 40 ? 'Red: high risk of overspending' : used - done >= 30 ? 'Amber: spending is ahead of work' : 'Green: on track'}</b></p>
          <p>{used}% of budget spent, {done}% of work done</p>
        </section>
      )) : <p className={card}>No approved projects yet.</p>
    }

    if (!active.length) return <p className={card}>No approved projects yet.</p>

    if (page === 'Subscriptions') {
      return active.map((p) => {
        const name = draft(`sn-${p.id}`).trim()
        const monthly = Number(draft(`sm-${p.id}`))
        const renews = draft(`sr-${p.id}`)
        return (
          <section key={p.id} className={`${card} space-y-2`}>
            <h2 className="text-lg">{p.name}</h2>
            <p>Monthly total: <b>{money((p.subs ?? []).reduce((sum, x) => sum + x.monthly, 0))}</b></p>
            {(p.subs ?? []).map((x, i) => {
              const days = daysBetween(today(), x.renews)
              return (
                <p key={i} className="flex flex-wrap justify-between gap-2">
                  <span>{x.name}: {money(x.monthly)} a month, renews {x.renews}{days < 0 ? ' (date passed)' : days <= 14 ? ` (in ${days} days)` : ''}</span>
                  <button className="underline" onClick={() => update(p.id, { subs: p.subs!.filter((_, n) => n !== i) }, `removed subscription ${x.name}`)}>Remove</button>
                </p>
              )
            })}
            <input className={field} placeholder="Tool or agent name" aria-label="Subscription name" value={draft(`sn-${p.id}`)} onChange={(e) => setDraft(`sn-${p.id}`, e.target.value)} />
            <input className={field} type="number" min="1" placeholder="Monthly cost" aria-label="Monthly cost" value={draft(`sm-${p.id}`)} onChange={(e) => setDraft(`sm-${p.id}`, e.target.value)} />
            <label className="block">Renewal date<input className={field} type="date" value={renews} onChange={(e) => setDraft(`sr-${p.id}`, e.target.value)} /></label>
            <button className={button} disabled={!name || !(monthly > 0) || !renews} onClick={() => {
              update(p.id, { subs: [...(p.subs ?? []), { name, monthly, renews }] }, `added subscription ${name}`)
              setDraft(`sn-${p.id}`, ''); setDraft(`sm-${p.id}`, ''); setDraft(`sr-${p.id}`, '')
            }}>Add subscription</button>
          </section>
        )
      })
    }

    // Purchase requests: the team lead asks, Finance decides
    return active.map((p) => {
      const item = draft(`ri-${p.id}`).trim()
      const amount = Number(draft(`ra-${p.id}`))
      const type = draft(`rt-${p.id}`, 'Tool')
      const left = p.budget - spentOn(p)
      const requests = p.requests ?? []
      const decide = (i: number, status: 'Accepted' | 'Rejected') => {
        const r = requests[i]
        update(p.id, {
          requests: requests.map((x, n) => n === i ? { ...x, status } : x),
          purchases: status === 'Accepted' ? [...p.purchases, { item: r.item, type: r.type, amount: r.amount }] : p.purchases,
        }, `${status.toLowerCase()} the request for ${r.item}, ${money(r.amount)}`)
      }
      return (
        <section key={p.id} className={`${card} space-y-2`}>
          <h2 className="text-lg">{p.name}</h2>
          <p>Remaining budget: {money(left)}</p>
          {requests.map((r, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <span className="flex-1">{r.type}: {r.item}, {money(r.amount)} · <b>{r.status}</b></span>
              {role === 'Finance' && r.status === 'Pending' && <>
                <button className={button} disabled={r.amount > left} onClick={() => decide(i, 'Accepted')}>Accept</button>
                <button className={plain} onClick={() => decide(i, 'Rejected')}>Reject</button>
              </>}
            </div>
          ))}
          {!requests.length && <p className="text-[#8C8C8C]">No requests yet.</p>}
          {role === 'Team Lead' && <>
            <select className={field} aria-label="Type" value={type} onChange={(e) => setDraft(`rt-${p.id}`, e.target.value)}>
              {['Tool', 'Agent', 'Other'].map((t) => <option key={t}>{t}</option>)}
            </select>
            <input className={field} placeholder="What do you need?" aria-label="Item" value={draft(`ri-${p.id}`)} onChange={(e) => setDraft(`ri-${p.id}`, e.target.value)} />
            <input className={field} type="number" min="1" placeholder="Cost" aria-label="Cost" value={draft(`ra-${p.id}`)} onChange={(e) => setDraft(`ra-${p.id}`, e.target.value)} />
            <button className={button} disabled={!item || !(amount > 0)} onClick={() => {
              update(p.id, { requests: [...requests, { item, type, amount, status: 'Pending' }] }, `requested ${item}, ${money(amount)}`)
              setDraft(`ri-${p.id}`, ''); setDraft(`ra-${p.id}`, '')
            }}>Send to Finance</button>
          </>}
        </section>
      )
    })
  }

  function leadPage() {
    const all = projects.filter(approved).flatMap((p) => p.tasks.map((t, i) => ({ p, t, i, id: `${p.id}-${i}` })))
    type Row = (typeof all)[number]
    const change = ({ p, i }: Row, c: Partial<Task>, entry?: string) =>
      update(p.id, { tasks: p.tasks.map((x, n) => n === i ? { ...x, ...c } : x), members: c.who && !p.members.includes(c.who) ? [...p.members, c.who] : p.members }, entry)
    const people = users.filter((u) => u.role === 'Member')
    const load_ = (name: string) => all.filter((r) => r.t.who === name && !r.t.done).length
    const empty = (text: string) => <p className={card}>{text}</p>
    const box = (r: Row, body: ReactNode) => (
      <section key={r.id} className={`${card} space-y-2`}>
        <h2 className="text-lg">{r.t.title}</h2>
        <p className="text-xs text-[#8C8C8C]">{r.p.name} · {r.t.who}</p>
        {body}
      </section>
    )

    if (page === 'Task assigner') {
      const open = all.filter((r) => !r.t.done)
      return open.length ? open.map((r) => box(r, <div className="grid gap-2 sm:grid-cols-3">
        <label>Assigned to<select className={field} value={r.t.who} onChange={(e) => change(r, { who: e.target.value, review: undefined, proof: '', file: undefined, fileName: undefined, blocker: undefined }, `assigned ${r.t.title} to ${e.target.value}`)}>{people.map((u) => <option key={u.name} value={u.name}>{u.name}{away(u.name, r.t.due ?? r.p.due) ? ' (away on due date)' : away(u.name, today()) ? ' (away today)' : ''}</option>)}</select></label>
        <label>Due date<input type="date" className={field} value={r.t.due ?? r.p.due} onChange={(e) => change(r, { due: e.target.value })} /></label>
        <label>Priority<select className={field} value={r.t.priority ?? 'Medium'} onChange={(e) => change(r, { priority: e.target.value })}>{['High', 'Medium', 'Low'].map((x) => <option key={x}>{x}</option>)}</select></label>
      </div>)) : empty('No open tasks.')
    }

    if (page === 'Proof review') {
      const waiting = all.filter((r) => r.t.review === 'submitted')
      return waiting.length ? waiting.map((r) => box(r, <>
        {r.t.proof && <p className="break-all">Proof: {r.t.proof}</p>}
        {r.t.file && <a className="underline" href={r.t.file} download={r.t.fileName}>{r.t.fileName}</a>}
        <input className={field} aria-label="Comment" placeholder="Comment (needed to send back)" value={draft(`c-${r.id}`)} onChange={(e) => setDraft(`c-${r.id}`, e.target.value)} />
        <div className="flex gap-2">
          <button className={button} onClick={() => change(r, { done: true, doneOn: today(), review: undefined, blocker: undefined }, `approved ${r.t.title}`)}>Approve</button>
          <button className={plain} disabled={!draft(`c-${r.id}`).trim()} onClick={() => { change(r, { review: 'returned', comment: draft(`c-${r.id}`).trim() }, `sent back ${r.t.title}`); setDraft(`c-${r.id}`, '') }}>Send back</button>
        </div>
      </>)) : empty('No proofs waiting.')
    }

    if (page === 'Blockers') {
      const stuck = all.filter((r) => r.t.blocker)
      return stuck.length ? stuck.map((r) => box(r, <>
        <p>{r.t.blocker}{r.t.escalated && ' (with manager)'}</p>
        <div className="flex gap-2">
          <button className={button} onClick={() => change(r, { blocker: undefined, escalated: false }, `resolved the blocker on ${r.t.title}`)}>Resolved</button>
          <button className={plain} disabled={r.t.escalated} onClick={() => change(r, { escalated: true }, `passed the blocker on ${r.t.title} to the manager`)}>Pass to manager</button>
        </div>
      </>)) : empty('Nobody is stuck.')
    }

    if (page === 'Kanban') {
      const column = (t: Task) => t.done ? 'Done' : t.review === 'submitted' ? 'In review' : t.proof || t.file || t.note ? 'In progress' : 'To do'
      return <div className="grid gap-3 sm:grid-cols-4">{['To do', 'In progress', 'In review', 'Done'].map((name) => (
        <div key={name}>
          <h2 className="mb-2 text-lg">{name}</h2>
          {all.filter((r) => column(r.t) === name).map((r) => <p key={r.id} className={card}><b className="block">{r.t.title}</b><span className="text-xs">{r.t.who} · {r.p.name}</span></p>)}
        </div>
      ))}</div>
    }

    if (page === 'Standup') {
      const yesterday = new Date(Date.now() - 86_400_000).toLocaleDateString('en-CA')
      const said = (name: string, date: string) => projects.flatMap((p) => p.reports ?? []).filter((r) => r.who === name && r.date === date).map((r) => `${r.task}: ${r.text}`).join('; ') || 'No report'
      return people.map((u) => (
        <section key={u.name} className={card}>
          <h2 className="text-lg">{u.name}</h2>
          <p>Yesterday: {said(u.name, yesterday)}</p>
          <p>Today: {said(u.name, today())}</p>
          <p>Still to do: {all.filter((r) => r.t.who === u.name && !r.t.done).map((r) => r.t.title).join(', ') || 'Nothing'}</p>
          <p>Blockers: {all.filter((r) => r.t.who === u.name && r.t.blocker).map((r) => r.t.blocker).join(', ') || 'None'}</p>
        </section>
      ))
    }

    // Skill match: most matching keywords first, then the lightest workload
    const open = all.filter((r) => !r.t.done)
    return open.length ? open.map((r) => {
      const score = (name: string) => skills[name].filter((k) => r.t.title.toLowerCase().includes(k)).length
      const free = people.filter((u) => !away(u.name, today()) && !away(u.name, r.t.due ?? r.p.due))
      if (!free.length) return box(r, <p>Everyone is on leave today or on the due date.</p>)
      const best = [...free].sort((a, b) => score(b.name) - score(a.name) || load_(a.name) - load_(b.name))[0].name
      return box(r, <>
        <p>Suggested: <b>{best}</b> ({score(best) ? 'skills match' : 'no skill match, lighter workload'}, {load_(best)} open tasks)</p>
        {best !== r.t.who && <button className={button} onClick={() => change(r, { who: best, review: undefined, proof: '', file: undefined, fileName: undefined, blocker: undefined }, `assigned ${r.t.title} to ${best}`)}>Assign to {best}</button>}
      </>)
    }) : empty('No open tasks.')
  }

  function memberPage() {
    const me = role === 'Admin' ? draft('viewAs', 'Arun Kumar') : user!.name
    const mineProjects = projects.filter((p) => p.status === 'members' && p.members.includes(me))
    const mine = mineProjects.flatMap((p) => p.tasks.map((t, i) => ({ p, t, i, due: t.due ?? p.due })).filter((r) => r.t.who === me))
    const change = (p: Project, i: number, c: Partial<Task>) => update(p.id, { tasks: p.tasks.map((x, n) => n === i ? { ...x, ...c } : x) })
    const empty = (text: string) => <p className={card}>{text}</p>

    if (page === 'My day') {
      const rank = (r: (typeof mine)[number]) => r.t.review === 'returned' ? 0 : r.due < today() ? 1 : 2
      const priority: Record<string, number> = { High: 0, Medium: 1, Low: 2 }
      const open = mine.filter((r) => !r.t.done).sort((a, b) => rank(a) - rank(b) || priority[a.t.priority ?? 'Medium'] - priority[b.t.priority ?? 'Medium'] || a.due.localeCompare(b.due))
      return open.length ? open.map((r) => (
        <section key={r.p.id + r.i} className={card}>
          <h2 className="text-lg">{r.t.title}</h2>
          <p>{r.p.name} · {r.t.priority ?? 'Medium'} priority · Due {r.due}</p>
          <p className="text-[#FF98A2]">{r.t.review === 'returned' ? `Sent back: ${r.t.comment}` : r.due < today() ? 'Overdue' : r.t.review === 'submitted' ? 'Waiting for review' : ''}</p>
        </section>
      )) : empty('Nothing left to do.')
    }

    if (page === 'Focus timer') {
      const running = mine.some((r) => r.t.startedAt)
      return mine.length ? mine.map((r) => {
        const total = (r.t.seconds ?? 0) + (r.t.startedAt ? Math.floor((Date.now() - r.t.startedAt) / 1000) : 0)
        return (
          <section key={r.p.id + r.i} className={`${card} flex flex-wrap items-center gap-3`}>
            <span className="flex-1"><b>{r.t.title}</b> · {r.p.name}</span>
            <span className="font-mono text-lg">{Math.floor(total / 3600)}h {Math.floor(total / 60) % 60}m {total % 60}s</span>
            {r.t.startedAt
              ? <button className={button} onClick={() => change(r.p, r.i, { seconds: total, startedAt: undefined })}>Stop</button>
              : <button className={plain} disabled={running || r.t.done} onClick={() => change(r.p, r.i, { startedAt: Date.now() })}>Start</button>}
          </section>
        )
      }) : empty('No tasks to time.')
    }

    if (page === 'My progress') {
      const done = mine.filter((r) => r.t.done)
      const week = done.filter((r) => daysBetween(r.t.doneOn!, today()) < 7).length
      const onTime = done.length ? `${Math.round((done.filter((r) => r.t.doneOn! <= r.due).length / done.length) * 100)}%` : 'No data'
      const dates = new Set(projects.flatMap((p) => p.reports ?? []).filter((r) => r.who === me).map((r) => r.date))
      const day = new Date()
      if (!dates.has(today())) day.setDate(day.getDate() - 1)
      let streak = 0
      while (dates.has(day.toLocaleDateString('en-CA'))) { streak++; day.setDate(day.getDate() - 1) }
      return (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Completed in the last 7 days" value={week} />
          <Stat label="Done on time" value={onTime} />
          <Stat label="Reporting streak" value={`${streak} days`} />
        </div>
      )
    }

    if (page === 'Feedback inbox') {
      const items = [
        ...mine.filter((r) => r.t.review === 'returned').map((r) => `Sent back, ${r.t.title}: ${r.t.comment}`),
        ...mine.filter((r) => r.t.done).map((r) => `Approved, ${r.t.title} on ${r.t.doneOn}`),
        ...mineProjects.flatMap((p) => (p.updates ?? []).map((u) => `${p.name}, ${u}`)),
      ]
      return items.length ? items.map((text, i) => <p key={i} className={card}>{text}</p>) : empty('No feedback yet.')
    }

    if (page === 'Ask a teammate') {
      return mineProjects.length ? mineProjects.map((p) => {
        const mates = p.members.filter((m) => m !== me)
        const to = draft(`to-${p.id}`, mates[0])
        const question = draft(`q-${p.id}`).trim()
        const help = p.help ?? []
        return (
          <section key={p.id} className={`${card} space-y-2`}>
            <h2 className="text-lg">{p.name}</h2>
            {help.map((h, i) => (h.from === me || h.to === me) && (
              <div key={i}>
                <p>{h.from} asked {h.to}: {h.question}</p>
                {h.answer ? <p>Answer: {h.answer}</p> : h.to === me && (
                  <div className="flex gap-2">
                    <input className={field} aria-label="Your answer" placeholder="Your answer" value={draft(`an-${p.id}-${i}`)} onChange={(e) => setDraft(`an-${p.id}-${i}`, e.target.value)} />
                    <button className={button} disabled={!draft(`an-${p.id}-${i}`).trim()} onClick={() => update(p.id, { help: help.map((x, n) => n === i ? { ...x, answer: draft(`an-${p.id}-${i}`).trim() } : x) })}>Reply</button>
                  </div>
                )}
              </div>
            ))}
            {mates.length ? <>
              <select className={field} aria-label="Teammate" value={to} onChange={(e) => setDraft(`to-${p.id}`, e.target.value)}>{mates.map((m) => <option key={m}>{m}</option>)}</select>
              <input className={field} aria-label="Question" placeholder="What do you need help with?" value={draft(`q-${p.id}`)} onChange={(e) => setDraft(`q-${p.id}`, e.target.value)} />
              <button className={button} disabled={!question} onClick={() => { update(p.id, { help: [...help, { from: me, to, question }] }); setDraft(`q-${p.id}`, '') }}>Ask</button>
            </> : <p>No teammates on this project.</p>}
          </section>
        )
      }) : empty('No projects yet.')
    }

    // Leave planner
    const mineLeave = leaves[me] ?? []
    const date = draft('leave')
    return (
      <section className={`${card} space-y-3`}>
        <label className="block">Day you’re away<input type="date" min={today()} className={field} value={date} onChange={(e) => setDraft('leave', e.target.value)} /></label>
        <button className={button} disabled={!date || mineLeave.includes(date)} onClick={() => { setLeaves({ ...leaves, [me]: [...mineLeave, date].sort() }); setDraft('leave', '') }}>Add leave</button>
        {mineLeave.map((d) => <p key={d} className="flex justify-between">{d}<button className="underline" onClick={() => setLeaves({ ...leaves, [me]: mineLeave.filter((x) => x !== d) })}>Remove</button></p>)}
      </section>
    )
  }

  function roleChart(): Chart {
    const active = visible.filter(approved)
    const tasks = active.flatMap((p) => p.tasks)
    const states = (list: Task[]): Chart['groups'][number]['bars'] => ([
      ['To do', list.filter((t) => !t.done && !t.review && !t.proof && !t.note).length, 'bg-[#8C8C8C]'],
      ['In progress', list.filter((t) => !t.done && t.review !== 'submitted' && (t.review || t.proof || t.note)).length, 'bg-sky-400'],
      ['In review', list.filter((t) => !t.done && t.review === 'submitted').length, 'bg-amber-400'],
      ['Done', list.filter((t) => t.done).length, 'bg-emerald-400'],
    ] as [string, number, string][]).map(([label, n, color]) => [label, n, String(n), color])

    if (role === 'CEO') return { title: 'Budget vs expected revenue', note: 'A green bar much longer than the pink one means the project is worth funding.', groups: visible.filter((p) => p.status !== 'rejected').map((p) => ({ name: p.name, bars: [['Budget', p.budget, money(p.budget), 'bg-[#FF98A2]'], ['Revenue', p.revenue, money(p.revenue), 'bg-emerald-400']] })) }
    if (role === 'Finance') return { title: 'Budget, spending and savings', note: 'Blue is the approved money, pink is spent, green is left over.', groups: active.map((p) => ({ name: p.name, bars: [['Budget', p.budget, money(p.budget), 'bg-sky-400'], ['Spent', spentOn(p), money(spentOn(p)), 'bg-[#FF98A2]'], ['Savings', Math.max(0, p.budget - spentOn(p)), money(p.budget - spentOn(p)), 'bg-emerald-400']] })) }
    if (role === 'Team Lead') return { title: 'Team workload: open tasks', note: 'A longer bar means that person has more unfinished tasks.', groups: tasks.length ? [{ name: '', bars: users.filter((u) => u.role === 'Member').map((u) => { const n = tasks.filter((t) => t.who === u.name && !t.done).length; return [u.name, n, String(n), 'bg-sky-400'] }) }] : [] }
    if (role === 'Member') { const mine = tasks.filter((t) => t.who === user!.name); return { title: 'My tasks by stage', note: 'How many of your tasks are waiting, being worked on, under review or finished.', groups: mine.length ? [{ name: '', bars: states(mine) }] : [] } }
    return { title: 'All tasks by stage', note: 'How all the work is spread from not started to finished.', groups: tasks.length ? [{ name: '', bars: states(tasks) }] : [] }
  }

  function content() {
    if (['My day', 'Focus timer', 'My progress', 'Feedback inbox', 'Ask a teammate', 'Leave planner'].includes(page)) return memberPage()
    if (['Task assigner', 'Proof review', 'Blockers', 'Kanban', 'Standup', 'Skill match'].includes(page)) return leadPage()
    if (['Value score', 'Purchase requests', 'Overspend alerts', 'Subscriptions'].includes(page)) return financePage()
    if (['Daily brief', 'Risk radar', 'Approval tracker', 'Workload', 'Budget what-if'].includes(page)) return managerPage()
    if (page === 'Assign project') return assignPage()
    if (page === 'Budget') return budgetPage()
    if (page === 'History') return projects.map((p) => details(p, <ul className="text-xs">{p.log.map((l, i) => <li key={i}>{l}</li>)}</ul>))
    if (page === 'Approvals') {
      const waiting = projects.filter((p) => p.status === 'ceo')
      return waiting.length ? waiting.map((p) => details(p, reviewActions(p))) : <p className={card}>Nothing is waiting for your approval.</p>
    }
    if (page === 'Daily progress') return progressPage()
    if (page === 'Tasks') return visible.filter(approved).map((p) => <section key={p.id} className={card}><h2 className="font-bold">{p.name}</h2>{taskRows(p)}</section>)
    if (page === 'Teams' || page === 'Team') {
      return users.filter((u) => u.role === 'Member').map((u) => (
        <section key={u.email} className={card}>
          <h2 className="font-bold">{u.name}</h2>
          <p className="text-xs">{u.email} · Team lead: Divya Nair</p>
          {projects.filter(approved).flatMap((p) => p.tasks.filter((t) => t.who === u.name).map((t) => (
            <p key={p.id + t.title} className="mt-1 text-xs">{p.name}: {t.title}, {t.done ? 'done' : 'in progress'}{t.note && `. Update: ${t.note}`}</p>
          )))}
        </section>
      ))
    }
    if (!visible.length) return <p className={card}>No projects yet.</p>
    return visible.map((p) => details(p, <>
      {role === 'Finance' && p.status === 'finance' && reviewActions(p)}
      {role === 'Manager' && ['revise', 'rejected'].includes(p.status) && <p className="text-xs text-[#FF98A2]">{p.log[p.log.length - 1]}</p>}
      {role === 'Team Lead' && p.status === 'lead' && <button className={button} onClick={() => update(p.id, { status: 'members' }, 'sent the project to members')}>Send to members</button>}

    </>))
  }

  return (
    <div className="min-h-screen bg-transparent text-[#EFEFEF]">
      <button onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} className={`${plain} fixed right-3 top-3 z-30 lg:hidden`}>{menuOpen ? 'Close' : 'Menu'}</button>
      <aside className={`fixed inset-y-0 left-0 z-20 w-60 flex-col border-r border-[#EFEFEF]/20 bg-black text-sm lg:flex ${menuOpen ? 'flex' : 'hidden'}`}>
        <b className="wordmark px-4 py-4 text-4xl">northstar</b>
        <nav className="flex-1 space-y-3 overflow-y-auto px-3 pb-3">
          {pages[role].map((name) => (
            <button key={name} aria-current={page === name ? 'page' : undefined} onClick={() => { setPage(name); setMenuOpen(false) }} className={`block w-full rounded-2xl px-4 py-2.5 text-left ${page === name ? 'bg-[#FF98A2] font-black text-black' : 'hover:text-[#FF98A2]'}`}>{name}</button>
          ))}
        </nav>
        <div className="space-y-3 border-t border-[#EFEFEF]/20 p-4">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#FF98A2] text-xs font-black text-black">{initials(user.name)}</span>
            <span className="leading-tight"><b className="block">{user.name}</b><span className="text-xs text-[#8C8C8C]">{role}</span></span>
          </div>
          <button className="w-full text-xs underline" onClick={() => {
            if (!window.confirm('Replace all saved projects and leave with sample data?')) return
            setProjects(withDates<Project[]>(data.sampleProjects)); setLeaves(withDates<Record<string, string[]>>(data.sampleLeaves)); setDrafts({}); setChoice(''); setMenuOpen(false)
          }}>Load sample data</button>
          <button onClick={() => { setMenuOpen(false); signOut() }} className={`${plain} w-full`}>Sign out</button>
        </div>
      </aside>
      <main className="lg:pl-60">
        <div className="mx-auto max-w-5xl space-y-6 px-4 pb-6 pt-20 lg:pt-6">
          <div><h1 className="border-l-4 border-[#FF98A2] pl-4 text-5xl sm:text-6xl">{page}</h1><p className="mt-3 text-sm text-[#EFEFEF]/80">{about[page]}</p></div>
          {page === pages[role][0] && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Projects" value={visible.length} />
              <Stat label="Awaiting decision" value={visible.filter((p) => p.status === 'finance' || p.status === 'ceo').length} />
              <Stat label="Approved" value={visible.filter(approved).length} />
              <Stat label="Tasks done" value={`${visible.filter(approved).flatMap((p) => p.tasks).filter((t) => t.done).length}/${visible.filter(approved).flatMap((p) => p.tasks).length}`} />
            </div>
          )}
          {role === 'Admin' && <p className={card}>View only: you can review everything, but not change it.</p>}
          {role === 'Admin' && ['My day', 'Focus timer', 'My progress', 'Feedback inbox', 'Ask a teammate', 'Leave planner'].includes(page) && (
            <label className="block text-sm">Viewing member
              <select className={field} value={draft('viewAs', 'Arun Kumar')} onChange={(e) => setDraft('viewAs', e.target.value)}>
                {users.filter((u) => u.role === 'Member').map((u) => <option key={u.name}>{u.name}</option>)}
              </select>
            </label>
          )}
          {role !== 'Manager' && page === pages[role][0] && <BarChart {...roleChart()} />}
          <AddTask
            key={user.email}
            projects={visible.filter(approved)}
            people={role === 'Member' ? [user.name] : users.filter((u) => u.role === 'Member').map((u) => u.name)}
            onAdd={(p, title, who, due) => update(p.id, {
              tasks: [...p.tasks, { title, who, done: false, note: '', due: due || undefined }],
              members: p.members.includes(who) ? p.members : [...p.members, who],
            }, `added task ${title} for ${who}`)}
          />
          <fieldset disabled={role === 'Admin'} className="min-w-0 space-y-6">{content()}</fieldset>
        </div>
      </main>
      <StarBot
        key={user.email}
        updates={updates}
        answers={[
          { q: 'What’s first?', a: open[0] ? `${open[0].title} (${open[0].who})` : 'Nothing is waiting.' },
          { q: 'What’s at risk?', a: visible.filter((p) => approved(p) && risk(p).level !== 'Green').map((p) => `${p.name}: ${risk(p).why}`).join('. ') || 'Nothing is at risk.' },
          { q: 'Who’s free?', a: users.filter((u) => u.role === 'Member' && !away(u.name, today()) && !projects.some((p) => approved(p) && p.tasks.some((t) => t.who === u.name && !t.done))).map((u) => u.name).join(', ') || 'Everyone is busy or away.' },
        ]}
        projects={visible.filter(approved).map((p) => ({ name: p.name, done: p.tasks.filter((t) => t.done).length, total: p.tasks.length }))}
        worried={open.some((t) => t.blocker || (t.due !== undefined && t.due < today()))}
        doneCount={myTasks.filter((t) => t.done).length}
      />
    </div>
  )
}
