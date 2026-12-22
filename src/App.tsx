import { useState, type FormEvent } from 'react'
import { ArrowRight, Bell, Check, Clock3, LogOut, Menu, Plus, Search, Sparkles, X } from 'lucide-react'

type Role = 'Admin' | 'Project Manager' | 'Team Member' | 'Finance'
type Module = 'Overview' | 'Projects' | 'My tasks' | 'Budget' | 'Team'

const roles: { name: Role; email: string; initials: string; color: string }[] = [
  { name: 'Admin', email: 'admin@northstar.test', initials: 'AD', color: 'bg-violet-100 text-violet-700' },
  { name: 'Project Manager', email: 'manager@northstar.test', initials: 'PM', color: 'bg-emerald-100 text-emerald-700' },
  { name: 'Team Member', email: 'member@northstar.test', initials: 'TM', color: 'bg-amber-100 text-amber-700' },
  { name: 'Finance', email: 'finance@northstar.test', initials: 'FN', color: 'bg-sky-100 text-sky-700' },
]

const permissions: Record<Role, Module[]> = {
  Admin: ['Overview', 'Projects', 'My tasks', 'Budget', 'Team'],
  'Project Manager': ['Overview', 'Projects', 'My tasks', 'Team'],
  'Team Member': ['Overview', 'Projects', 'My tasks'],
  Finance: ['Overview', 'Budget'],
}

type Project = {
  code: string; name: string; status: string; progress: number; due: string
  color: string; spent: number; budget: number
  team?: string; lead?: string; members?: string[]
}

const emptyProject = { team: '', lead: '', name: '', due: '', members: '' }

const projectFields: { key: keyof typeof emptyProject; label: string; type?: string; hint?: string }[] = [
  { key: 'team', label: 'Team name' },
  { key: 'lead', label: 'Team lead' },
  { key: 'name', label: 'Project title' },
  { key: 'due', label: 'Due date', type: 'date' },
  { key: 'members', label: 'Assigned to', hint: 'Names separated by commas' },
]

const sampleProjects: Project[] = [
  { code: 'NS-101', name: 'Website redesign', status: 'On track', progress: 72, due: 'Jan 15', color: 'bg-emerald-500', spent: 42500, budget: 60000 },
  { code: 'NS-102', name: 'Mobile app', status: 'At risk', progress: 48, due: 'Feb 2', color: 'bg-amber-500', spent: 31800, budget: 50000 },
  { code: 'NS-103', name: 'Brand refresh', status: 'On track', progress: 85, due: 'Jan 8', color: 'bg-violet-500', spent: 18600, budget: 25000 },
]

const sampleTasks = [
  { title: 'Update project timeline', project: 'Website redesign', date: 'Today' },
  { title: 'Review homepage concepts', project: 'Website redesign', date: 'Tomorrow' },
  { title: 'Test sign-in flow', project: 'Mobile app', date: 'Dec 28' },
  { title: 'Approve logo options', project: 'Brand refresh', date: 'Jan 4' },
]

const card = 'rounded-xl border border-[#e9ebe7] bg-white'
const input = 'w-full rounded-lg border border-[#dfe2dc] px-3 py-2 text-sm'
const button = 'rounded-lg bg-[#26352c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#344538]'

export default function App() {
  const [role, setRole] = useState<Role | null>(null)
  const [pendingRole, setPendingRole] = useState<Role | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [activeModule, setActiveModule] = useState<Module>('Overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [projects, setProjects] = useState(sampleProjects)
  const [tasks, setTasks] = useState(sampleTasks)
  const [completed, setCompleted] = useState<string[]>(['Update project timeline'])
  const [creating, setCreating] = useState<'project' | 'task' | null>(null)
  const [newName, setNewName] = useState('')
  const [form, setForm] = useState(emptyProject)

  const currentUser = roles.find((r) => r.name === role)
  const search = query.trim().toLowerCase()
  const shownProjects = projects.filter((p) => p.name.toLowerCase().includes(search))
  const shownTasks = tasks.filter((t) => t.title.toLowerCase().includes(search))

  function handleLogin(event: FormEvent) {
    event.preventDefault()
    const account = roles.find((r) => r.email === email.trim().toLowerCase())
    if (!account || password !== 'northstar123') {
      setError('No matching demo account. Check the email and password.')
      return
    }
    setPendingRole(account.name)
    setOtp('')
    setError('')
  }

  function handleVerify(event: FormEvent) {
    event.preventDefault()
    if (otp !== '123456') {
      setError('Invalid OTP. Please enter 123456.')
      return
    }
    setRole(pendingRole)
    setPendingRole(null)
    setActiveModule('Overview')
    setError('')
  }

  function handleSignOut() {
    setRole(null)
    setEmail('')
    setPassword('')
    setQuery('')
    setNotificationsOpen(false)
    setMobileNavOpen(false)
    setCreating(null)
  }

  function toggleTask(title: string) {
    setCompleted((list) =>
      list.includes(title) ? list.filter((t) => t !== title) : [...list, title],
    )
  }

  function closeForm() {
    setCreating(null)
    setNewName('')
    setForm(emptyProject)
  }

  function handleCreate(event: FormEvent) {
    event.preventDefault()
    if (creating === 'project') {
      const name = form.name.trim()
      const team = form.team.trim()
      const lead = form.lead.trim()
      const members = form.members.split(',').map((m) => m.trim()).filter(Boolean)
      if (!name || !team || !lead || !form.due || members.length === 0) return
      setProjects([...projects, { code: `NS-${101 + projects.length}`, name, team, lead, members, due: form.due, status: 'On track', progress: 0, color: 'bg-emerald-500', spent: 0, budget: 0 }])
    } else {
      const title = newName.trim()
      if (!title) return
      if (!tasks.some((t) => t.title === title)) {
        setTasks([{ title, project: 'General', date: 'Not set' }, ...tasks])
      }
    }
    closeForm()
  }

  if (!role || !currentUser) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f6f2] px-4 py-10">
        <form onSubmit={pendingRole ? handleVerify : handleLogin} className={`${card} w-full max-w-md space-y-4 p-8 shadow-xl`}>
          <h1 className="text-center text-2xl font-bold">{pendingRole ? 'Enter your code' : 'Sign in to northstar'}</h1>
          {pendingRole ? (
            <label className="block text-sm">
              6-digit code (demo: 123456)
              <input className={input} inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} />
            </label>
          ) : (
            <>
              <label className="block text-sm">
                Email
                <input className={input} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="block text-sm">
                Password
                <input className={input} type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <p className="text-xs text-[#777e74]">Demo: admin@, manager@, member@ or finance@northstar.test, password northstar123</p>
            </>
          )}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button type="submit" className={`${button} w-full`}>{pendingRole ? 'Verify code' : 'Sign in'}</button>
          {pendingRole && (
            <button type="button" onClick={() => { setPendingRole(null); setError('') }} className="w-full text-sm text-[#667960]">Back to sign in</button>
          )}
        </form>
      </main>
    )
  }

  const isFinance = role === 'Finance'
  const canCreateProject = role === 'Admin' || role === 'Project Manager'

  const projectTable = (
    <section className={`${card} overflow-x-auto`}>
      <h2 className="px-5 py-4 text-sm font-semibold">Projects</h2>
      <table className="w-full min-w-[800px] text-left text-xs">
        <thead className="text-[#92978f]">
          <tr><th className="px-5 py-2">Project</th><th>Team</th><th>Team lead</th><th>Assigned to</th><th>Status</th><th>Progress</th><th>Due date</th></tr>
        </thead>
        <tbody>
          {shownProjects.map((p) => (
            <tr key={p.code} className="border-t border-[#f0f1ee]">
              <td className="px-5 py-3 font-semibold">{p.name}<span className="block font-normal text-[#a1a69e]">{p.code}</span></td>
              <td>{p.team ?? '-'}</td>
              <td>{p.lead ?? '-'}</td>
              <td>{p.members?.join(', ') ?? '-'}</td>
              <td className={p.status === 'At risk' ? 'text-amber-700' : 'text-emerald-700'}>{p.status}</td>
              <td>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-16 rounded-full bg-[#edf0eb]"><div className={`h-full rounded-full ${p.color}`} style={{ width: `${p.progress}%` }} /></div>
                  {p.progress}%
                </div>
              </td>
              <td>{p.due}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {shownProjects.length === 0 && <p className="p-5 text-center text-xs">No projects match your search.</p>}
    </section>
  )

  const taskList = (
    <section className={card}>
      <h2 className="px-5 py-4 text-sm font-semibold">My tasks</h2>
      {shownTasks.map((task) => {
        const done = completed.includes(task.title)
        return (
          <div key={task.title} className="flex gap-3 border-t border-[#f0f1ee] px-5 py-3">
            <button onClick={() => toggleTask(task.title)} aria-label={`Toggle ${task.title}`} aria-pressed={done} className={`grid h-4 w-4 place-items-center rounded border ${done ? 'border-[#819477] bg-[#819477] text-white' : 'border-[#d9dcd5]'}`}>
              {done && <Check size={10} />}
            </button>
            <div className="text-xs">
              <p className={done ? 'text-[#a1a69e] line-through' : 'font-medium'}>{task.title}</p>
              <p className="mt-1 flex items-center gap-1 text-[#92978f]"><Clock3 size={10} />{task.date}, {task.project}</p>
            </div>
          </div>
        )
      })}
      {shownTasks.length === 0 && <p className="p-5 text-center text-xs">No tasks match your search.</p>}
    </section>
  )

  const budgetList = (
    <section className={`${card} space-y-4 p-5`}>
      <h2 className="text-sm font-semibold">Budget by project</h2>
      {shownProjects.map((p) => (
        <div key={p.code} className="text-xs">
          <div className="mb-1 flex justify-between gap-2">
            <span>{p.name}</span>
            <span>${p.spent.toLocaleString()} / ${p.budget.toLocaleString()}</span>
          </div>
          <div className="h-1.5 rounded-full bg-[#edf0eb]"><div className={`h-full rounded-full ${p.color}`} style={{ width: `${p.budget ? Math.min(100, (p.spent / p.budget) * 100) : 0}%` }} /></div>
        </div>
      ))}
    </section>
  )

  const viewAll = (module: Module, label: string) => (
    <button onClick={() => setActiveModule(module)} className="mt-2 flex items-center gap-1 text-xs font-semibold text-[#667960]">{label}<ArrowRight size={13} /></button>
  )

  return (
    <div className="min-h-screen bg-[#f7f8f6] text-[#252a25]">
      {mobileNavOpen && <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setMobileNavOpen(false)} />}

      <aside className={`fixed inset-y-0 left-0 z-40 w-[248px] border-r border-[#e9ebe7] bg-white p-4 transition-transform lg:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 flex items-center gap-2 px-2 font-bold"><Sparkles size={18} />northstar.</div>
        <nav className="space-y-1">
          {permissions[role].map((module) => (
            <button key={module} onClick={() => { setActiveModule(module); setMobileNavOpen(false) }} className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${activeModule === module ? 'bg-[#eef1eb] font-semibold' : 'hover:bg-[#f5f6f3]'}`}>{module}</button>
          ))}
        </nav>
      </aside>

      <main className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center gap-3 border-b border-[#e9ebe7] bg-white px-4">
          <button onClick={() => setMobileNavOpen(true)} aria-label="Open menu" className="lg:hidden"><Menu size={19} /></button>
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#e9ebe7] px-3 py-2">
            <Search size={15} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search..." className="w-full min-w-0 text-sm outline-none" />
          </label>
          <div className="relative">
            <button onClick={() => setNotificationsOpen(!notificationsOpen)} aria-label="Notifications" aria-expanded={notificationsOpen}><Bell size={18} /></button>
            {notificationsOpen && <p className={`${card} absolute right-0 top-9 w-60 p-3 text-xs shadow-xl`}>A project milestone is coming up this week.</p>}
          </div>
          <span title={currentUser.email} className={`grid h-8 w-8 place-items-center rounded-full text-[10px] font-bold ${currentUser.color}`}>{currentUser.initials}</span>
          <button onClick={handleSignOut} aria-label="Sign out"><LogOut size={18} /></button>
        </header>

        <div className="mx-auto max-w-[1200px] space-y-5 px-4 py-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold">{activeModule}</h1>
            <div className="flex gap-2">
              {canCreateProject && <button onClick={() => setCreating('project')} className={`${button} flex items-center gap-1`}><Plus size={14} />New project</button>}
              {!isFinance && <button onClick={() => setCreating('task')} className={`${button} flex items-center gap-1`}><Plus size={14} />New task</button>}
            </div>
          </div>

          {creating === 'project' && (
            <form onSubmit={handleCreate} className={`${card} grid gap-3 p-4 sm:grid-cols-2`}>
              {projectFields.map((field) => (
                <label key={field.key} className="block text-sm">
                  {field.label}
                  <input className={input} required type={field.type ?? 'text'} placeholder={field.hint} value={form[field.key]} onChange={(e) => setForm({ ...form, [field.key]: e.target.value })} />
                </label>
              ))}
              <div className="flex items-end gap-3">
                <button type="submit" className={button}>Create project</button>
                <button type="button" onClick={closeForm} className="py-2 text-sm">Cancel</button>
              </div>
            </form>
          )}
          {creating === 'task' && (
            <form onSubmit={handleCreate} className={`${card} flex gap-2 p-3`}>
              <input autoFocus required aria-label="New task name" placeholder="New task name" value={newName} onChange={(e) => setNewName(e.target.value)} className={input} />
              <button type="submit" className={button}>Add</button>
              <button type="button" aria-label="Cancel" onClick={closeForm}><X size={16} /></button>
            </form>
          )}

          {activeModule === 'Overview' && (
            <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
              <div>
                {isFinance ? budgetList : projectTable}
                {viewAll(isFinance ? 'Budget' : 'Projects', isFinance ? 'Open budget report' : 'View all projects')}
              </div>
              {!isFinance && <div>{taskList}{viewAll('My tasks', 'View all tasks')}</div>}
            </div>
          )}
          {activeModule === 'Projects' && projectTable}
          {activeModule === 'My tasks' && taskList}
          {activeModule === 'Budget' && budgetList}
          {activeModule === 'Team' && (
            <section className={`${card} divide-y divide-[#f0f1ee]`}>
              {roles.map((r) => <p key={r.email} className="px-5 py-3 text-sm">{r.name}<span className="block text-xs text-[#92978f]">{r.email}</span></p>)}
            </section>
          )}
        </div>
      </main>
    </div>
  )
}
