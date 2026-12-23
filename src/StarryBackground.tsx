import { useEffect, useRef } from 'react'

const random = (min: number, max: number) => min + Math.random() * (max - min)

type Star = { x: number; y: number; r: number; alpha: number; phase: number; speed: number; color: string }
type Comet = { x: number; y: number; vx: number; vy: number; length: number; size: number }

// A small star with a short fading beam that follows the mouse
function CursorBeam() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // The tail is a chain of points, each gliding toward the one ahead of it
    const tail = Array.from({ length: 18 }, () => ({ x: 0, y: 0 }))
    let target: { x: number; y: number } | null = null
    let frame = 0
    let last = 0
    let overClickable = false

    // Hide the normal arrow, but keep the text cursor in typing boxes
    const style = document.createElement('style')
    style.textContent = `
      @media (pointer: fine) {
        * { cursor: none !important; }
        input:not([type=checkbox]):not([type=file]), textarea { cursor: text !important; }
      }`
    document.head.appendChild(style)

    function resize() {
      const ratio = window.devicePixelRatio || 1
      canvas!.width = window.innerWidth * ratio
      canvas!.height = window.innerHeight * ratio
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    function draw(now: number) {
      ctx!.clearRect(0, 0, window.innerWidth, window.innerHeight)
      if (!target) { frame = 0; return }
      // Same speed on any screen refresh rate
      const ease = 1 - Math.pow(0.55, Math.min(now - last, 50) / 16.7)
      last = now
      let ahead = target
      let spread = 0
      for (const p of tail) {
        p.x += (ahead.x - p.x) * ease
        p.y += (ahead.y - p.y) * ease
        spread += Math.abs(ahead.x - p.x) + Math.abs(ahead.y - p.y)
        ahead = p
      }

      // One tapered ribbon, so a wide tail has no dots or joints
      const points = [target, ...tail]
      const end = points[points.length - 1]
      const side = (dir: number) => points.map((p, i) => {
        const before = points[Math.max(0, i - 1)]
        const after = points[Math.min(points.length - 1, i + 1)]
        const dx = after.x - before.x
        const dy = after.y - before.y
        const length = Math.hypot(dx, dy) || 1
        const half = (width / 2) * (1 - i / (points.length - 1)) * dir
        return { x: p.x - (dy / length) * half, y: p.y + (dx / length) * half }
      })
      let width = 0
      // A wide soft glow, then a brighter core
      for (const [size, alpha] of [[18, 0.2], [8, 0.55]]) {
        width = size
        const outline = [...side(1), ...side(-1).reverse()]
        const fade = ctx!.createLinearGradient(target.x, target.y, end.x + 0.01, end.y)
        fade.addColorStop(0, `rgba(190,220,255,${alpha})`)
        fade.addColorStop(1, 'rgba(120,170,255,0)')
        ctx!.fillStyle = fade
        ctx!.beginPath()
        ctx!.moveTo(outline[0].x, outline[0].y)
        for (let i = 1; i < outline.length - 1; i++) {
          ctx!.quadraticCurveTo(outline[i].x, outline[i].y, (outline[i].x + outline[i + 1].x) / 2, (outline[i].y + outline[i + 1].y) / 2)
        }
        ctx!.closePath()
        ctx!.fill()
      }

      // The star is the cursor; it grows over things you can click
      const { x, y } = target
      const r = overClickable ? 15 : 11
      ctx!.fillStyle = overClickable ? '#FF98A2' : '#fff'
      ctx!.shadowColor = '#9cc4ff'
      ctx!.shadowBlur = 14
      ctx!.beginPath()
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5 - Math.PI / 2
        const radius = i % 2 ? r * 0.45 : r
        ctx!.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius)
      }
      ctx!.closePath()
      ctx!.fill()
      ctx!.shadowBlur = 0

      // Rest once the tail has caught up; the star stays visible
      frame = spread > 0.5 ? requestAnimationFrame(draw) : 0
    }

    function start() {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }

    function move(e: PointerEvent) {
      if (e.pointerType !== 'mouse') return
      if (!target) for (const p of tail) { p.x = e.clientX; p.y = e.clientY }
      target = { x: e.clientX, y: e.clientY }
      overClickable = !!(e.target as Element).closest?.('button:not(:disabled), a, select, label')
      start()
    }

    function leave() {
      target = null
      start()
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      style.remove()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: 9999, pointerEvents: 'none' }} />
}

export default function StarryBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = 0
    let height = 0
    let stars: Star[] = []
    let comets: Comet[] = []
    let frame = 0
    let last = performance.now()
    let nextComet = 0.8

    function resize() {
      const ratio = window.devicePixelRatio || 1
      width = window.innerWidth
      height = window.innerHeight
      canvas!.width = width * ratio
      canvas!.height = height * ratio
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0)
      // Mostly tiny faint stars, a few bright ones
      stars = Array.from({ length: Math.round((width * height) / 2200) }, () => ({
        x: random(0, width),
        y: random(0, height),
        r: Math.random() ** 3 * 1.5 + 0.3,
        alpha: random(0.3, 0.95),
        phase: random(0, Math.PI * 2),
        speed: random(0.6, 2.8),
        color: ['255,255,255', '190,215,255', '255,235,205'][Math.floor(random(0, 3))],
      }))
      if (still) draw(0, 0)
    }

    function circle(x: number, y: number, r: number, fill: string | CanvasGradient) {
      ctx!.fillStyle = fill
      ctx!.beginPath()
      ctx!.arc(x, y, r, 0, Math.PI * 2)
      ctx!.fill()
    }

    function glow(x: number, y: number, r: number, color: string, alpha: number) {
      const g = ctx!.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(${color},${alpha})`)
      g.addColorStop(1, `rgba(${color},0)`)
      circle(x, y, r, g)
    }

    function draw(time: number, delta: number) {
      const sky = ctx!.createLinearGradient(0, 0, 0, height)
      sky.addColorStop(0, '#000000')
      sky.addColorStop(0.55, '#010104')
      sky.addColorStop(1, '#07070d')
      ctx!.fillStyle = sky
      ctx!.fillRect(0, 0, width, height)

      // Faint hazy clouds of light
      glow(width * 0.7, height * 0.25, width * 0.4, '110,120,210', 0.05)
      glow(width * 0.25, height * 0.65, width * 0.35, '60,130,200', 0.04)

      for (const s of stars) {
        const flicker = 0.7 + 0.2 * Math.sin(time * s.speed + s.phase) + 0.1 * Math.sin(time * s.speed * 3.7)
        const a = s.alpha * flicker
        if (s.r > 1.1) glow(s.x, s.y, s.r * 5, s.color, a * 0.35)
        circle(s.x, s.y, s.r, `rgba(${s.color},${a})`)
      }

      for (const c of comets) {
        c.x += c.vx * delta
        c.y += c.vy * delta
        const speed = Math.hypot(c.vx, c.vy)
        const ux = c.vx / speed
        const uy = c.vy / speed
        const tx = c.x - ux * c.length
        const ty = c.y - uy * c.length
        // Two tapered tails: a wide soft one and a thin bright one
        for (const [w, alpha] of [[c.size * 3, 0.18], [c.size, 0.9]]) {
          const g = ctx!.createLinearGradient(c.x, c.y, tx, ty)
          g.addColorStop(0, `rgba(220,240,255,${alpha})`)
          g.addColorStop(1, 'rgba(90,150,255,0)')
          ctx!.fillStyle = g
          ctx!.beginPath()
          ctx!.moveTo(c.x - uy * w, c.y + ux * w)
          ctx!.lineTo(tx, ty)
          ctx!.lineTo(c.x + uy * w, c.y - ux * w)
          ctx!.fill()
        }
        glow(c.x, c.y, c.size * 8, '170,210,255', 0.8)
        circle(c.x, c.y, c.size, '#ffffff')
      }
      comets = comets.filter((c) => c.x + c.length > 0 && c.y - c.length < height)
    }

    function animate(now: number) {
      const delta = Math.min((now - last) / 1000, 0.05)
      last = now
      nextComet -= delta
      if (nextComet <= 0) {
        const speed = random(280, 520)
        const angle = random(0.3, 0.55)
        comets.push({
          x: random(width * 0.5, width * 1.15),
          y: random(-20, height * 0.35),
          vx: -Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          length: random(140, 300),
          size: random(1.2, 2.4),
        })
        nextComet = random(0.8, 2.5)
      }
      draw(now / 1000, delta)
      frame = requestAnimationFrame(animate)
    }

    resize()
    window.addEventListener('resize', resize)
    if (!still) frame = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none' }} />
      <CursorBeam />
    </>
  )
}
