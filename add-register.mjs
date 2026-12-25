import { readFileSync, writeFileSync } from 'node:fs'

const file = process.argv[2] ?? 'src/App.tsx'
const original = readFileSync(file, 'utf8')
let code = original.replace(/\r\n/g, '\n')

if (code.includes('function Register(')) throw new Error('Register is already in this file.')

function insert(anchor, text, after) {
  if (!code.includes(anchor)) throw new Error(`Could not find: ${anchor}\nNothing was changed.`)
  code = code.replace(anchor, () => (after ? anchor + text : text + anchor))
}

const register = `function Register() {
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
      if (res.ok) return setMessage(\`Account created for \${body.email}.\`)
      setMessage(Array.isArray(body.detail) ? body.detail[0].msg : body.detail ?? 'Could not register.')
    } catch {
      setMessage('Cannot reach the server.')
    }
  }

  return (
    <details className={\`\${card} mt-4\`}>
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

`

insert('export default function App()', register, false)
// The first closing form tag in App belongs to the sign-in screen
const start = code.indexOf('<form onSubmit={signIn}')
const end = code.indexOf('</form>', start)
if (start < 0 || end < 0) throw new Error('Could not find the sign-in form. Nothing was changed.')
code = `${code.slice(0, end + 7)}\n        <Register />${code.slice(end + 7)}`

writeFileSync(`${file}.backup`, original)
writeFileSync(file, code)
console.log(`Added Register to ${file}. Your old file is saved as ${file}.backup`)
