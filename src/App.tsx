import { useMemo, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check,
  ChevronDown, CircleHelp, Clock3, CreditCard, Eye, EyeOff, FolderKanban, LayoutDashboard,
  LockKeyhole, LogOut, Mail, Menu, MoreHorizontal, Plus, Search, Settings, ShieldCheck,
  Sparkles, Target, Users, X, Zap,
} from 'lucide-react'

type Role = 'Admin' | 'Project Manager' | 'Team Member' | 'Finance'
type Module = 'Overview' | 'Projects' | 'My tasks' | 'Team' | 'Calendar' | 'Reports' | 'Budget' | 'Settings'

const roles: { name: Role; email: string; initials: string; color: string; description: string }[] = [
  { name: 'Admin', email: 'alex@northstar.app', initials: 'AM', color: 'bg-violet-100 text-violet-700', description: 'Full workspace access' },
  { name: 'Project Manager', email: 'jordan@northstar.app', initials: 'JL', color: 'bg-emerald-100 text-emerald-700', description: 'Projects, team & delivery' },
  { name: 'Team Member', email: 'sam@northstar.app', initials: 'SK', color: 'bg-amber-100 text-amber-700', description: 'Tasks & assigned projects' },
  { name: 'Finance', email: 'taylor@northstar.app', initials: 'TC', color: 'bg-sky-100 text-sky-700', description: 'Budgets & reports' },
]

const permissions: Record<Role, Module[]> = {
  Admin: ['Overview', 'Projects', 'My tasks', 'Team', 'Calendar', 'Reports', 'Budget', 'Settings'],
  'Project Manager': ['Overview', 'Projects', 'My tasks', 'Team', 'Calendar', 'Reports'],
  'Team Member': ['Overview', 'My tasks', 'Calendar'],
  Finance: ['Overview', 'Projects', 'Reports', 'Budget'],
}

const navIcons: Record<Module, typeof LayoutDashboard> = {
  Overview: LayoutDashboard, Projects: FolderKanban, 'My tasks': Check,
  Team: Users, Calendar: CalendarDays, Reports: Activity, Budget: CreditCard, Settings,
}

const projects = [
  { name: 'Website redesign', code: 'WEB-24', color: 'bg-violet-500', status: 'On track', progress: 72, due: 'Jun 28', people: ['AM', 'JL', 'SK'] },
  { name: 'Mobile app launch', code: 'APP-18', color: 'bg-sky-500', status: 'At risk', progress: 48, due: 'Jul 04', people: ['JL', 'TC', 'AM'] },
  { name: 'Q3 brand campaign', code: 'MKT-09', color: 'bg-orange-400', status: 'On track', progress: 86, due: 'Jul 12', people: ['SK', 'AM', 'JL'] },
]

const tasks = [
  { title: 'Review homepage wireframes', project: 'Website redesign', date: 'Today', color: 'bg-violet-100 text-violet-700', done: false },
  { title: 'Finalize onboarding flow', project: 'Mobile app launch', date: 'Today', color: 'bg-sky-100 text-sky-700', done: false },
  { title: 'Share campaign moodboard', project: 'Q3 brand campaign', date: 'Tomorrow', color: 'bg-orange-100 text-orange-700', done: false },
  { title: 'Update project timeline', project: 'Website redesign', date: 'Jun 24', color: 'bg-violet-100 text-violet-700', done: true },
]

const activityItems = [
  { initials: 'JL', color: 'bg-emerald-100 text-emerald-700', text: <><b>Jordan Lee</b> moved <b>Homepage concepts</b> to review</>, time: '12 min ago' },
  { initials: 'SK', color: 'bg-amber-100 text-amber-700', text: <><b>Sam Kim</b> completed <b>Competitor research</b></>, time: '48 min ago' },
  { initials: 'TC', color: 'bg-sky-100 text-sky-700', text: <><b>Taylor Chen</b> added a note to <b>Mobile app launch</b></>, time: '2 hours ago' },
]

const moduleCopy: Record<Module, { title: string; subtitle: string }> = {
  Overview: { title: 'Good morning, Alex ✨', subtitle: 'Here’s what’s happening across your workspace today.' },
  Projects: { title: 'Your projects', subtitle: 'Track progress and keep every initiative moving.' },
  'My tasks': { title: 'Your tasks', subtitle: 'A clear view of what’s on your plate.' },
  Team: { title: 'Your team', subtitle: 'See who’s working on what across the workspace.' },
  Calendar: { title: 'Team calendar', subtitle: 'Keep deadlines, milestones, and meetings in view.' },
  Reports: { title: 'Reports & insights', subtitle: 'A snapshot of delivery, workload, and project health.' },
  Budget: { title: 'Budget overview', subtitle: 'Monitor spend and keep project finances on track.' },
  Settings: { title: 'Workspace settings', subtitle: 'Manage people, permissions, and workspace preferences.' },
}

function App() {
  const [role, setRole] = useState<Role | null>(null)
  const [activeModule, setActiveModule] = useState<Module>('Overview')
  const [roleMenuOpen, setRoleMenuOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [completedTasks, setCompletedTasks] = useState<string[]>(['Update project timeline'])
  const [createdTasks, setCreatedTasks] = useState<string[]>([])
  const [createdProjects, setCreatedProjects] = useState<string[]>([])
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newProjectName, setNewProjectName] = useState('')
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [dateRange, setDateRange] = useState<'This week' | 'This month' | 'All time'>('This week')
  const [notice, setNotice] = useState('')
  const currentUser = role ? roles.find((item) => item.name === role)! : null
  const visibleModules = role ? permissions[role] : []
  const title = moduleCopy[activeModule]
  const isFinance = role === 'Finance'
  const isContributor = role === 'Team Member'

  function changeRole(nextRole: Role) {
    setRole(nextRole)
    setRoleMenuOpen(false)
    if (!permissions[nextRole].includes(activeModule)) setActiveModule('Overview')
  }

  function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const account = roles.find((item) => item.email === loginEmail.trim().toLowerCase())
    if (!account || loginPassword !== 'northstar123') {
      setLoginError('We couldn’t find a matching demo account. Check the email and password below.')
      return
    }
    setRole(account.name)
    setActiveModule('Overview')
    setLoginError('')
  }

  function handleSignOut() {
    setRole(null)
    setActiveModule('Overview')
    setLoginEmail('')
    setLoginPassword('')
    setQuery('')
  }

  const taskItems = useMemo(() => [
    ...tasks.map((task) => ({ ...task, done: completedTasks.includes(task.title) })),
    ...createdTasks.map((task) => ({ title: task, project: 'Personal tasks', date: 'Today', color: 'bg-emerald-100 text-emerald-700', done: completedTasks.includes(task) })),
  ], [completedTasks, createdTasks])
  const projectItems = useMemo(() => [
    ...projects,
    ...createdProjects.map((name, index) => ({ name, code: `NEW-${String(index + 1).padStart(2, '0')}`, color: 'bg-emerald-500', status: 'On track', progress: 0, due: 'Not set', people: [currentUser?.initials ?? 'AM'] })),
  ], [createdProjects, currentUser?.initials])
  const shownProjects = projectItems.filter((project) => project.name.toLowerCase().includes(query.toLowerCase()))

  function toggleTask(taskTitle: string) {
    setCompletedTasks((current) => current.includes(taskTitle) ? current.filter((item) => item !== taskTitle) : [...current, taskTitle])
  }

  function openCreateDialog() {
    setShowCreateDialog(true)
    setNotice('')
  }

  function closeCreateDialog() {
    setShowCreateDialog(false)
    setNewTaskTitle('')
    setNewProjectName('')
  }

  function submitCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isContributor) {
      if (!newTaskTitle.trim()) return
      setCreatedTasks((current) => [...current, newTaskTitle.trim()])
      setNotice(`Task “${newTaskTitle.trim()}” created.`)
    } else {
      if (!newProjectName.trim()) return
      setCreatedProjects((current) => [...current, newProjectName.trim()])
      setNotice(`Project “${newProjectName.trim()}” created.`)
    }
    closeCreateDialog()
  }

  if (!role || !currentUser) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f7f6f2] px-4 py-10 text-[#252821] sm:px-6">
        <div aria-hidden="true" className="pointer-events-none absolute -left-40 -top-48 h-[30rem] w-[30rem] rounded-full bg-[#e7eddf] blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-56 -right-40 h-[34rem] w-[34rem] rounded-full bg-[#f1e8d9] blur-3xl" />
        <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-black/[0.06] bg-white shadow-[0_30px_100px_-45px_rgba(43,48,37,0.3)] lg:min-h-[640px] lg:grid-cols-[1fr_0.92fr]">
          <section className="relative hidden flex-col justify-between overflow-hidden bg-[#26352c] p-12 text-white lg:flex xl:p-14">
            <div aria-hidden="true" className="absolute -right-28 top-24 h-80 w-80 rounded-full border border-white/10" />
            <div aria-hidden="true" className="absolute -right-12 top-40 h-56 w-56 rounded-full border border-white/10" />
            <a href="#home" className="relative z-10 flex w-fit items-center gap-3" aria-label="Northstar home"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#d6e0cb] text-[#26352c]"><Sparkles size={19} /></span><span className="text-lg font-semibold tracking-tight">northstar</span></a>
            <div className="relative z-10 max-w-md pb-4"><p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#b8c5ad]">A little room to grow</p><h1 className="font-serif text-5xl leading-[1.08] tracking-tight xl:text-6xl">Make space for your next big thing.</h1><p className="mt-6 max-w-sm text-sm leading-7 text-white/65">Your ideas, your plans, your progress — all in one calm place. Pick up right where you left off.</p><div className="mt-12 flex items-center gap-3"><div className="flex -space-x-2"><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#26352c] bg-[#d9bba4] text-xs font-semibold text-[#49372d]">AM</span><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#26352c] bg-[#c6d1b9] text-xs font-semibold text-[#374333]">JL</span><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#26352c] bg-[#e7d4a8] text-xs font-semibold text-[#574d31]">SK</span></div><p className="text-xs text-white/65"><span className="font-semibold text-white">12,000+</span> thoughtful minds, moving forward</p></div></div>
            <p className="relative z-10 text-xs text-white/40">© 2025 Northstar Studio</p>
          </section>
          <section className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-10 xl:px-16"><div className="w-full max-w-sm">
            <a href="#home" className="mb-8 flex w-fit items-center gap-2.5 lg:hidden" aria-label="Northstar home"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#26352c] text-[#d6e0cb]"><Sparkles size={17} /></span><span className="text-base font-semibold tracking-tight">northstar</span></a>
            <div className="mb-7"><p className="mb-3 text-sm font-medium text-[#788071]">Welcome back</p><h2 className="font-serif text-4xl tracking-tight text-[#252821]">Sign in to your space.</h2><p className="mt-3 text-sm leading-6 text-[#85887e]">Choose a demo account to explore the role-based dashboard.</p></div>
            <form onSubmit={handleLogin} className="space-y-4">
              <div><label htmlFor="email" className="mb-2 block text-sm font-medium text-[#42463d]">Email address</label><div className="relative"><Mail aria-hidden="true" size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9a9d93]" /><input id="email" name="email" type="email" autoComplete="username" required value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} placeholder="you@example.com" className="h-12 w-full rounded-xl border border-[#e7e8e2] bg-[#fdfdfb] pl-11 pr-4 text-sm outline-none transition placeholder:text-[#b5b7af] focus:border-[#829477] focus:ring-4 focus:ring-[#829477]/10" /></div></div>
              <div><label htmlFor="password" className="mb-2 block text-sm font-medium text-[#42463d]">Password</label><div className="relative"><LockKeyhole aria-hidden="true" size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9a9d93]" /><input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} placeholder="Enter your password" className="h-12 w-full rounded-xl border border-[#e7e8e2] bg-[#fdfdfb] pl-11 pr-12 text-sm outline-none transition placeholder:text-[#b5b7af] focus:border-[#829477] focus:ring-4 focus:ring-[#829477]/10" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[#92968b] hover:bg-[#f0f1eb]"><Eye size={17} className={showPassword ? 'hidden' : ''} /><EyeOff size={17} className={showPassword ? '' : 'hidden'} /></button></div></div>
              <button type="submit" className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#26352c] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#34463a] focus:outline-none focus:ring-4 focus:ring-[#52664b]/20">Sign in<ArrowRight size={16} /></button>
              {loginError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{loginError}</p>}
            </form>
            <div className="my-6 flex items-center gap-4"><span className="h-px flex-1 bg-[#edeee9]" /><span className="text-xs text-[#a2a49c]">demo credentials</span><span className="h-px flex-1 bg-[#edeee9]" /></div>
            <div className="space-y-2">{roles.map((item) => <button key={item.name} type="button" onClick={() => { setLoginEmail(item.email); setLoginPassword('northstar123'); setLoginError('') }} className="flex w-full items-center gap-3 rounded-xl border border-[#eceee9] px-3 py-2.5 text-left transition hover:border-[#cbd4c5] hover:bg-[#fafbf9]"><span className={`grid h-8 w-8 place-items-center rounded-lg text-[10px] font-bold ${item.color}`}>{item.initials}</span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-[#454b43]">{item.name}</span><span className="block truncate text-[10px] text-[#92978f]">{item.email}</span></span><ArrowRight size={14} className="text-[#a2a69e]" /></button>)}</div>
            <p className="mt-5 text-center text-[10px] leading-5 text-[#a3a59d]">Demo only: sign-in is client-side and does not authenticate against a server.</p>
          </div></section>
        </div>
      </main>
    )
  }

  return (
    <div className="min-h-screen bg-[#f7f8f6] text-[#252a25]">
      {mobileNavOpen && <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-[#e9ebe7] bg-white px-4 transition-transform lg:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[72px] items-center justify-between px-2">
          <a href="#overview" onClick={() => setActiveModule('Overview')} className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#26352c] text-[#d6e0cb]"><Sparkles size={17} /></span>
            <span className="text-[17px] font-bold tracking-tight">northstar<span className="text-[#93a18c]">.</span></span>
          </a>
          <button onClick={() => setMobileNavOpen(false)} aria-label="Close menu" className="rounded-lg p-2 text-[#899087] hover:bg-[#f3f4f1] lg:hidden"><X size={18} /></button>
        </div>

        <div className="relative mt-3">
          <button onClick={() => setRoleMenuOpen(!roleMenuOpen)} className="flex w-full items-center gap-3 rounded-xl border border-[#eaebe7] p-2.5 text-left transition hover:bg-[#fafbf9]" aria-expanded={roleMenuOpen}>
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xs font-bold ${currentUser.color}`}>{currentUser.initials}</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">Northstar Studio</span><span className="mt-0.5 block truncate text-[11px] text-[#92978f]">{role} view</span></span>
            <ChevronDown size={15} className={`text-[#9ba097] transition-transform ${roleMenuOpen ? 'rotate-180' : ''}`} />
          </button>
          {roleMenuOpen && <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 rounded-xl border border-[#e8eae5] bg-white p-1.5 shadow-xl shadow-black/[0.07]">
            <p className="px-2.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a1a69c]">Switch demo role</p>
            {roles.map((item) => <button key={item.name} onClick={() => changeRole(item.name)} className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left hover:bg-[#f6f7f4]">
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[10px] font-bold ${item.color}`}>{item.initials}</span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{item.name}</span><span className="block truncate text-[10px] text-[#92978f]">{item.description}</span></span>
              {role === item.name && <Check size={14} className="text-[#52664b]" />}
            </button>)}
          </div>}
        </div>

        <div className="mt-8 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a3a79f]">Workspace</div>
        <nav className="mt-2 space-y-1" aria-label="Main navigation">
          {visibleModules.map((module) => {
            const Icon = navIcons[module]
            const selected = activeModule === module
            return <button key={module} onClick={() => { setActiveModule(module); setMobileNavOpen(false) }} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] transition ${selected ? 'bg-[#eef2eb] font-semibold text-[#364632]' : 'text-[#71786f] hover:bg-[#f6f7f4] hover:text-[#343a33]'}`}>
              <Icon size={17} strokeWidth={selected ? 2 : 1.8} />
              <span className="flex-1">{module}</span>
              {module === 'My tasks' && <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#81877d]">8</span>}
            </button>
          })}
        </nav>

        <div className="mt-auto pb-4">
          <div className="mb-3 rounded-xl bg-[#f5f6f2] p-3.5">
            <div className="mb-2 flex items-center justify-between"><span className="text-[11px] font-semibold text-[#41473e]">Workspace activity</span><Zap size={14} className="text-[#849579]" /></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[#e5e8e1]"><div className="h-full w-[68%] rounded-full bg-[#839477]" /></div>
            <div className="mt-2 flex justify-between text-[10px] text-[#90968b]"><span>68% of monthly plan</span><span>68/100</span></div>
          </div>
          <button onClick={() => visibleModules.includes('Settings') && setActiveModule('Settings')} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-[#71786f] hover:bg-[#f6f7f4]"><CircleHelp size={17} />Help & support</button>
          {visibleModules.includes('Settings') && <button onClick={() => setActiveModule('Settings')} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-[#71786f] hover:bg-[#f6f7f4]"><Settings size={17} />Settings</button>}
          <div className="mt-3 border-t border-[#eff0ed] pt-3">
            <div className="flex items-center gap-2.5 px-1">
              <span className={`grid h-9 w-9 place-items-center rounded-full text-[11px] font-bold ${currentUser.color}`}>{currentUser.initials}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{currentUser.email.split('@')[0].replace('.', ' ')}</span><span className="block truncate text-[10px] text-[#989d94]">{currentUser.email}</span></span>
              <button onClick={handleSignOut} aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-[#969b92] hover:bg-[#f2f3f0] hover:text-[#555c52]"><LogOut size={15} /></button>
            </div>
          </div>
        </div>
      </aside>

      <main className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-[#e9ebe7] bg-white/90 px-4 backdrop-blur-md sm:px-7 lg:px-9">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileNavOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-[#656c63] hover:bg-[#f3f4f1] lg:hidden"><Menu size={19} /></button>
            <div className="hidden items-center gap-2 text-xs text-[#9ba097] sm:flex"><span>Northstar Studio</span><span>/</span><span className="font-medium text-[#545b51]">{activeModule}</span></div>
            <div className="text-sm font-semibold sm:hidden">{activeModule}</div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <label className="hidden h-9 items-center gap-2 rounded-lg border border-[#e9ebe7] px-3 sm:flex">
              <Search size={15} className="text-[#a2a69e]" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search anything..." className="w-32 bg-transparent text-xs outline-none placeholder:text-[#a2a69e] lg:w-44" />
              <kbd className="rounded border border-[#eceee9] px-1 py-0.5 text-[9px] text-[#9ba097]">⌘ K</kbd>
            </label>
            <button onClick={() => setMobileSearchOpen(!mobileSearchOpen)} aria-label="Search" className="rounded-lg p-2 text-[#777e74] hover:bg-[#f3f4f1] sm:hidden"><Search size={18} /></button>
            <div className="relative"><button onClick={() => setNotificationsOpen(!notificationsOpen)} aria-label="Notifications" aria-expanded={notificationsOpen} className="relative rounded-lg p-2 text-[#777e74] hover:bg-[#f3f4f1]"><Bell size={18} /><span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-white bg-[#e88364]" /></button>{notificationsOpen && <div className="absolute right-0 top-11 z-30 w-72 rounded-xl border border-[#e8eae5] bg-white p-4 shadow-xl"><div className="flex items-center justify-between"><p className="text-sm font-semibold">Notifications</p><button onClick={() => setNotificationsOpen(false)} className="text-[10px] font-medium text-[#667960]">Close</button></div><div className="mt-3 space-y-3 text-xs text-[#697066]"><p className="rounded-lg bg-[#f6f7f4] p-2.5">Jordan Lee updated Homepage concepts <span className="mt-1 block text-[10px] text-[#a0a59c]">12 minutes ago</span></p><p className="rounded-lg bg-[#f6f7f4] p-2.5">A project milestone is coming up this week <span className="mt-1 block text-[10px] text-[#a0a59c]">Today</span></p></div></div>}</div>
            <span className="hidden h-6 w-px bg-[#e9ebe7] sm:block" />
            <div className="relative"><button onClick={() => setProfileOpen(!profileOpen)} aria-label="Open profile menu" aria-expanded={profileOpen} className={`grid h-8 w-8 place-items-center rounded-full text-[10px] font-bold ${currentUser.color}`}>{currentUser.initials}</button>{profileOpen && <div className="absolute right-0 top-11 z-30 w-52 rounded-xl border border-[#e8eae5] bg-white p-2 shadow-xl"><div className="border-b border-[#eff0ed] px-2 py-2"><p className="text-xs font-semibold">{currentUser.name}</p><p className="mt-1 truncate text-[10px] text-[#92978f]">{currentUser.email}</p></div><button onClick={handleSignOut} className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs text-[#666d63] hover:bg-[#f5f6f3]"><LogOut size={14} />Sign out</button></div>}</div>
          </div>
        </header>

        {mobileSearchOpen && <div className="border-b border-[#e9ebe7] bg-white px-4 py-3 sm:hidden"><label className="flex h-10 items-center gap-2 rounded-lg border border-[#e9ebe7] px-3"><Search size={15} className="text-[#a2a69e]" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects..." className="min-w-0 flex-1 bg-transparent text-sm outline-none" /><button onClick={() => { setMobileSearchOpen(false); setQuery('') }} aria-label="Close search"><X size={15} /></button></label></div>}
        <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 sm:py-8 lg:px-9">
          {notice && <div role="status" className="mb-4 flex items-center justify-between rounded-lg border border-[#dce8d4] bg-[#f0f5ec] px-4 py-2.5 text-xs text-[#405438]">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={14} /></button></div>}
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div><p className="mb-1.5 text-xs font-medium text-[#92988e]">Monday, June 23, 2025</p><h1 className="text-[25px] font-semibold tracking-[-0.04em] sm:text-[28px]">{title.title}</h1><p className="mt-1.5 text-[13px] text-[#8b9187]">{title.subtitle}</p></div>
            <div className="flex items-center gap-2">
              <button onClick={() => setDateRange((current) => current === 'This week' ? 'This month' : current === 'This month' ? 'All time' : 'This week')} className="flex h-9 items-center gap-2 rounded-lg border border-[#e6e8e3] bg-white px-3 text-xs font-medium text-[#60675d] hover:bg-[#fafbf9]"><CalendarDays size={14} />{dateRange}<ChevronDown size={13} /></button>
              {!isFinance && <button onClick={openCreateDialog} className="flex h-9 items-center gap-2 rounded-lg bg-[#344538] px-3 text-xs font-semibold text-white shadow-sm hover:bg-[#405642]"><Plus size={15} />{isContributor ? 'Add task' : 'New project'}</button>}
            </div>
          </div>

          {activeModule === 'Overview' ? <>
            <section className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${isFinance ? 'xl:grid-cols-3' : 'xl:grid-cols-4'}`} aria-label="Key metrics">
              <MetricCard title={isContributor ? 'My open tasks' : isFinance ? 'Total budget' : 'Active projects'} value={isContributor ? '8' : isFinance ? '$284,500' : '12'} note={isContributor ? '3 due this week' : isFinance ? 'Across 12 projects' : '+2 from last month'} trend={isFinance ? 'On plan' : '+12.5%'} positive={!isFinance} icon={FolderKanban} iconColor="bg-violet-50 text-violet-600" />
              <MetricCard title={isFinance ? 'Spent to date' : 'Tasks completed'} value={isFinance ? '$168,240' : isContributor ? '24' : '84'} note={isFinance ? '59% of total budget' : 'This month'} trend={isFinance ? '59%' : '+8.2%'} positive icon={Check} iconColor="bg-emerald-50 text-emerald-600" />
              <MetricCard title={isFinance ? 'Remaining' : 'Team velocity'} value={isFinance ? '$116,260' : isContributor ? '92%' : '92%'} note={isFinance ? 'Across active projects' : 'Average sprint completion'} trend={isFinance ? '41%' : '+4.6%'} positive icon={Target} iconColor="bg-sky-50 text-sky-600" />
              {!isFinance && <MetricCard title={isContributor ? 'Hours this week' : 'Team members'} value={isContributor ? '31.5h' : '18'} note={isContributor ? 'of 40h weekly goal' : 'Across 4 departments'} trend={isContributor ? '+2.5h' : '+3 new'} positive icon={Users} iconColor="bg-orange-50 text-orange-600" />}
            </section>

            <section className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.55fr_1fr]">
              <div className="rounded-xl border border-[#e9ebe7] bg-white">
                <div className="flex items-center justify-between border-b border-[#eff0ed] px-5 py-4">
                  <div><h2 className="text-sm font-semibold">{isFinance ? 'Project budgets' : isContributor ? 'My projects' : 'Project overview'}</h2><p className="mt-1 text-[11px] text-[#979c93]">{isFinance ? 'Budget utilization across active work' : 'Your team’s active work at a glance'}</p></div>
                  <button onClick={() => setActiveModule(isFinance ? 'Budget' : 'Projects')} className="flex items-center gap-1 text-[11px] font-semibold text-[#667960] hover:text-[#344538]">View all<ArrowRight size={13} /></button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[550px] text-left">
                    <thead><tr className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#a0a59c]"><th className="px-5 py-3">Project</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Progress</th><th className="px-3 py-3">Due date</th><th className="px-5 py-3"></th></tr></thead>
                    <tbody>{shownProjects.map((project) => <tr key={project.code} className="border-t border-[#f0f1ee]">
                      <td className="px-5 py-3.5"><div className="flex items-center gap-2.5"><span className={`h-8 w-1 rounded-full ${project.color}`} /><span><span className="block text-xs font-semibold text-[#444a42]">{project.name}</span><span className="mt-0.5 block text-[10px] text-[#a1a69e]">{project.code}</span></span></div></td>
                      <td className="px-3 py-3.5"><span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-medium ${project.status === 'At risk' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}><span className={`h-1.5 w-1.5 rounded-full ${project.status === 'At risk' ? 'bg-amber-500' : 'bg-emerald-500'}`} />{project.status}</span></td>
                      <td className="px-3 py-3.5"><div className="flex items-center gap-2"><div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#edf0eb]"><div style={{ width: `${project.progress}%` }} className={`h-full rounded-full ${project.color}`} /></div><span className="text-[10px] text-[#7e857b]">{project.progress}%</span></div></td>
                      <td className="px-3 py-3.5 text-[11px] text-[#737a70]">{project.due}</td>
                      <td className="px-4 py-3.5"><div className="flex -space-x-1.5">{project.people.slice(0, 3).map((person, index) => <span key={person} className={`grid h-6 w-6 place-items-center rounded-full border-2 border-white text-[8px] font-bold ${['bg-violet-100 text-violet-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700'][index]}`}>{person}</span>)}</div></td>
                    </tr>)}</tbody>
                  </table>
                  {shownProjects.length === 0 && <p className="px-5 py-8 text-center text-xs text-[#92978f]">No projects match your search.</p>}
                </div>
              </div>

              <div className="rounded-xl border border-[#e9ebe7] bg-white">
                <div className="flex items-center justify-between border-b border-[#eff0ed] px-5 py-4"><div><h2 className="text-sm font-semibold">{isFinance ? 'Budget by project' : 'My tasks'}</h2><p className="mt-1 text-[11px] text-[#979c93]">{isFinance ? 'Spend against planned budget' : 'Your upcoming priorities'}</p></div><button aria-label="More task options" className="rounded-md p-1 text-[#92978f] hover:bg-[#f5f6f3]"><MoreHorizontal size={17} /></button></div>
                {!isFinance ? <div className="divide-y divide-[#f0f1ee]">{taskItems.slice(0, 4).map((task) => <div key={task.title} className="flex items-start gap-3 px-5 py-3.5">
                  <button onClick={() => toggleTask(task.title)} aria-label={task.done ? 'Mark task incomplete' : 'Mark task complete'} aria-pressed={task.done} className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border ${task.done ? 'border-[#819477] bg-[#819477] text-white' : 'border-[#d9dcd5] hover:border-[#829477]'}`}>{task.done && <Check size={10} />}</button>
                  <div className="min-w-0 flex-1"><p className={`truncate text-xs font-medium ${task.done ? 'text-[#a1a69e] line-through' : 'text-[#4b5149]'}`}>{task.title}</p><div className="mt-1.5 flex items-center gap-2"><span className={`rounded px-1.5 py-0.5 text-[9px] font-medium ${task.color}`}>{task.project}</span><span className="flex items-center gap-1 text-[10px] text-[#a1a69e]"><Clock3 size={10} />{task.date}</span></div></div>
                </div>)}</div> : <div className="space-y-4 px-5 py-5">{projects.map((project, index) => <div key={project.code}><div className="mb-1.5 flex justify-between text-xs"><span className="font-medium text-[#51574e]">{project.name}</span><span className="text-[#8e948a]">${[42500, 31800, 18600][index].toLocaleString()} / ${[60000, 50000, 25000][index].toLocaleString()}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#edf0eb]"><div className={`h-full rounded-full ${project.color}`} style={{ width: `${[71, 64, 74][index]}%` }} /></div></div>)}</div>}
                <button onClick={() => setActiveModule(isFinance ? 'Budget' : 'My tasks')} className="flex w-full items-center justify-center gap-1 border-t border-[#eff0ed] py-3 text-[11px] font-semibold text-[#667960] hover:bg-[#fafbf9]">{isFinance ? 'Open budget report' : 'View all tasks'}<ArrowRight size={13} /></button>
              </div>
            </section>

            <section className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.55fr_1fr]">
              {!isContributor && <div className="rounded-xl border border-[#e9ebe7] bg-white">
                <div className="flex items-center justify-between border-b border-[#eff0ed] px-5 py-4"><div><h2 className="text-sm font-semibold">Team activity</h2><p className="mt-1 text-[11px] text-[#979c93]">The latest updates from your workspace</p></div><button onClick={() => setActiveModule(role === 'Finance' ? 'Reports' : 'Team')} className="text-[11px] font-semibold text-[#667960] hover:text-[#344538]">See activity</button></div>
                <div className="divide-y divide-[#f0f1ee]">{activityItems.slice(0, isFinance ? 2 : 3).map((item, index) => <div key={index} className="flex items-center gap-3 px-5 py-3.5"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[9px] font-bold ${item.color}`}>{item.initials}</span><p className="flex-1 text-xs leading-5 text-[#747b71]">{item.text}</p><span className="whitespace-nowrap text-[10px] text-[#a2a69e]">{item.time}</span></div>)}</div>
              </div>}
              <div className={`rounded-xl border border-[#e9ebe7] bg-white ${isContributor ? 'xl:col-span-2' : ''}`}>
                <div className="flex items-center justify-between border-b border-[#eff0ed] px-5 py-4"><div><h2 className="text-sm font-semibold">Upcoming</h2><p className="mt-1 text-[11px] text-[#979c93]">Key dates to keep on your radar</p></div><button onClick={() => setActiveModule('Calendar')} aria-label="Open calendar" className="rounded-md p-1.5 text-[#8c9388] hover:bg-[#f5f6f3]"><CalendarDays size={16} /></button></div>
                <div className="divide-y divide-[#f0f1ee]">{[
                  { day: '24', month: 'JUN', title: 'Design review', detail: 'Website redesign · 10:00 AM', tone: 'bg-violet-50 text-violet-700' },
                  { day: '26', month: 'JUN', title: 'Sprint planning', detail: 'Mobile app launch · 2:30 PM', tone: 'bg-sky-50 text-sky-700' },
                  { day: '28', month: 'JUN', title: 'Website v2 milestone', detail: 'Website redesign · All day', tone: 'bg-orange-50 text-orange-700' },
                ].slice(0, isContributor ? 2 : 3).map((event) => <div key={event.title} className="flex items-center gap-3 px-5 py-3"><span className={`grid h-9 w-10 shrink-0 place-items-center rounded-lg ${event.tone}`}><span className="text-[8px] font-bold leading-3">{event.month}</span><span className="text-sm font-semibold leading-4">{event.day}</span></span><div><p className="text-xs font-semibold text-[#4d534b]">{event.title}</p><p className="mt-1 text-[10px] text-[#969b93]">{event.detail}</p></div></div>)}</div>
              </div>
            </section>

            <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#a4a9a0]"><span>Showing demo workspace data · Role: {role}</span><span className="flex items-center gap-1.5"><ShieldCheck size={12} />Permissions are role-based in this preview</span></footer>
          </> : <ModulePanel module={activeModule} role={role} items={activeModule === 'Projects' ? projectItems.map((item) => `${item.name} · ${item.status} · ${item.progress}% complete`) : activeModule === 'My tasks' ? taskItems.map((item) => `${item.title} · ${item.project} · ${item.date}${item.done ? ' · Complete' : ''}`) : undefined} onGoOverview={() => setActiveModule('Overview')} onItemClick={(item) => setNotice(`Opened: ${item}`)} />}
        </div>
      </main>
      {showCreateDialog && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeCreateDialog() }}><section role="dialog" aria-modal="true" aria-labelledby="create-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h2 id="create-title" className="text-lg font-semibold">{isContributor ? 'Create a task' : 'Create a project'}</h2><p className="mt-1 text-xs text-[#858b81]">This demo saves changes in the current browser session.</p></div><button onClick={closeCreateDialog} aria-label="Close dialog" className="rounded-lg p-2 text-[#858b81] hover:bg-[#f4f5f2]"><X size={17} /></button></div><form onSubmit={submitCreate} className="mt-5"><label htmlFor="create-name" className="mb-2 block text-xs font-semibold">{isContributor ? 'Task name' : 'Project name'}</label><input id="create-name" autoFocus required value={isContributor ? newTaskTitle : newProjectName} onChange={(event) => isContributor ? setNewTaskTitle(event.target.value) : setNewProjectName(event.target.value)} placeholder={isContributor ? 'e.g. Prepare project notes' : 'e.g. Product launch'} className="h-11 w-full rounded-lg border border-[#e2e5de] px-3 text-sm outline-none focus:border-[#829477] focus:ring-4 focus:ring-[#829477]/10" /><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={closeCreateDialog} className="rounded-lg border border-[#e2e5de] px-3 py-2 text-xs font-semibold text-[#61685e] hover:bg-[#f8f9f7]">Cancel</button><button type="submit" className="rounded-lg bg-[#344538] px-3 py-2 text-xs font-semibold text-white hover:bg-[#405642]">Create {isContributor ? 'task' : 'project'}</button></div></form></section></div>}
    </div>
  )
}

function MetricCard({ title, value, note, trend, positive, icon: Icon, iconColor }: { title: string; value: string; note: string; trend: string; positive: boolean; icon: typeof LayoutDashboard; iconColor: string }) {
  return <div className="rounded-xl border border-[#e9ebe7] bg-white p-4 sm:p-5">
    <div className="flex items-start justify-between"><span className="text-xs font-medium text-[#858b81]">{title}</span><span className={`grid h-8 w-8 place-items-center rounded-lg ${iconColor}`}><Icon size={16} /></span></div>
    <div className="mt-3 flex items-end justify-between gap-2"><span className="text-[26px] font-semibold leading-none tracking-[-0.04em]">{value}</span><span className={`mb-0.5 flex items-center gap-0.5 text-[10px] font-semibold ${positive ? 'text-emerald-700' : 'text-amber-700'}`}>{positive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{trend}</span></div>
    <p className="mt-2 text-[10px] text-[#a0a59c]">{note}</p>
  </div>
}

function ModulePanel({ module, role, items: suppliedItems, onGoOverview, onItemClick }: { module: Module; role: Role; items?: string[]; onGoOverview: () => void; onItemClick: (item: string) => void }) {
  const Icon = navIcons[module]
  const descriptions: Record<Module, string> = {
    Overview: '', Projects: 'Browse project plans, owners, timelines, and delivery status.', 'My tasks': 'Review assigned work, due dates, and completion status.',
    Team: 'Explore team members, roles, and current workload.', Calendar: 'A shared timeline for deadlines, milestones, and team events.',
    Reports: 'Insights on project health, delivery, and team progress.', Budget: 'Budget allocations and spending across active projects.', Settings: 'Workspace preferences and access management.',
  }
  const items: Record<Module, string[]> = {
    Overview: [], Projects: projects.map((item) => `${item.name} · ${item.status} · ${item.progress}% complete`),
    'My tasks': tasks.map((item) => `${item.title} · ${item.project} · ${item.date}`),
    Team: ['Alex Morgan · Workspace admin · 4 projects', 'Jordan Lee · Project manager · 3 projects', 'Sam Kim · Product designer · 2 projects', 'Taylor Chen · Finance · 4 projects'],
    Calendar: ['Jun 24 · Design review · Website redesign', 'Jun 26 · Sprint planning · Mobile app launch', 'Jun 28 · Website v2 milestone', 'Jul 04 · Mobile app launch'],
    Reports: ['Project health · 8 on track, 3 need attention', 'Tasks completed · 84 this month', 'Team velocity · 92% average sprint completion', 'Delivery trend · Up 8.2% from last month'],
    Budget: ['Website redesign · $42,500 spent of $60,000', 'Mobile app launch · $31,800 spent of $50,000', 'Q3 brand campaign · $18,600 spent of $25,000', 'Total · $92,900 spent across active projects'],
    Settings: ['People & roles', 'Workspace preferences', 'Notifications', 'Integrations'],
  }
  const visibleItems = suppliedItems ?? items[module]
  return <section className="rounded-xl border border-[#e9ebe7] bg-white">
    <div className="flex items-center gap-3 border-b border-[#eff0ed] px-5 py-5 sm:px-6"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eef2eb] text-[#52664b]"><Icon size={18} /></span><div><h2 className="text-sm font-semibold">{module}</h2><p className="mt-1 text-xs text-[#92978f]">{descriptions[module]}</p></div></div>
    <div className="divide-y divide-[#f0f1ee]">{visibleItems.map((item, index) => <div key={item} className="flex items-center gap-3 px-5 py-4 sm:px-6"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#f5f6f3] text-[10px] font-semibold text-[#858b81]">{String(index + 1).padStart(2, '0')}</span><span className="flex-1 text-xs font-medium text-[#555c52]">{item}</span><button onClick={() => onItemClick(item)} aria-label={`Open ${item}`} className="rounded-md p-1.5 text-[#a0a59c] hover:bg-[#f4f5f2]"><ArrowRight size={14} /></button></div>)}</div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eff0ed] bg-[#fafbf9] px-5 py-4 sm:px-6"><span className="text-[11px] text-[#92978f]">Viewing as {role}</span><button onClick={onGoOverview} className="flex items-center gap-1.5 text-[11px] font-semibold text-[#667960] hover:text-[#344538]">Back to overview<ArrowRight size={13} /></button></div>
  </section>
}

export default App
