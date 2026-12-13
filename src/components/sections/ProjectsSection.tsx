import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ExternalLink } from 'lucide-react'
import { AnimatePresence, motion, useMotionValue, useSpring, type Transition } from 'motion/react'
import { SpotlightPanel } from '../ui/SpotlightPanel'
import type { Work } from '../../data/codeforgers'

const spring: Transition = { type: 'spring', stiffness: 220, damping: 28, mass: 0.9 }

function getPreviewDuration(work: Work) {
  if (work.id === 'pink-farm' || work.title.toLowerCase().includes('pink')) return 26
  if (work.id === 'tr-enterprises' || work.title.toLowerCase().includes('enterpris')) return 15
  return 18
}

export function ProjectsSection({
  projects,
  shouldReduceMotion,
}: {
  projects: Work[]
  shouldReduceMotion: boolean
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const cardRefs = useRef<Array<HTMLAnchorElement | null>>([])
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null)

  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const springConfig = { damping: 28, stiffness: 280, mass: 0.45 }
  const smoothX = useSpring(mouseX, springConfig)
  const smoothY = useSpring(mouseY, springConfig)

  const computePopupCoords = useCallback((clientX: number, clientY: number) => {
    const portalWidth = Math.min(340, Math.max(260, window.innerWidth * 0.22))
    const portalHeight = portalWidth * 1.25

    let x = clientX + 24
    let y = clientY + 24

    if (x + portalWidth > window.innerWidth - 16) {
      x = clientX - portalWidth - 24
    }
    if (y + portalHeight > window.innerHeight - 16) {
      y = clientY - portalHeight - 24
    }

    return {
      x: Math.max(16, x),
      y: Math.max(16, y),
    }
  }, [])

  const updatePosition = useCallback(
    (clientX: number, clientY: number, snap = false) => {
      lastPointerRef.current = { x: clientX, y: clientY }
      const { x, y } = computePopupCoords(clientX, clientY)
      if (snap) {
        mouseX.jump(x)
        mouseY.jump(y)
        smoothX.jump(x)
        smoothY.jump(y)
      } else {
        mouseX.set(x)
        mouseY.set(y)
      }
    },
    [computePopupCoords, mouseX, mouseY, smoothX, smoothY],
  )

  useEffect(() => {
    const isFinePointer =
      typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches
    if (!isFinePointer) return

    const handleMouseMove = (event: MouseEvent) => {
      if (hoveredIndex !== null) {
        updatePosition(event.clientX, event.clientY)
      } else {
        lastPointerRef.current = { x: event.clientX, y: event.clientY }
      }
    }

    // Reconcile hover hit-area when page scrolls while the cursor stays stationary
    const handleScroll = () => {
      const pointer = lastPointerRef.current
      if (!pointer) {
        setHoveredIndex(null)
        return
      }

      let foundIndex: number | null = null
      for (let i = 0; i < cardRefs.current.length; i += 1) {
        const el = cardRefs.current[i]
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (
          pointer.x >= rect.left &&
          pointer.x <= rect.right &&
          pointer.y >= rect.top &&
          pointer.y <= rect.bottom
        ) {
          foundIndex = i
          break
        }
      }

      setHoveredIndex((prev) => {
        if (foundIndex === null) return null
        updatePosition(pointer.x, pointer.y, prev === null)
        return foundIndex
      })
    }

    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [hoveredIndex, updatePosition])

  const hoveredProject = hoveredIndex !== null ? (projects[hoveredIndex] ?? null) : null
  const canHoverPreview =
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: fine)').matches)

  return (
    <section id="work" className="relative px-6 py-24 sm:px-10 lg:px-16 lg:py-32">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 22, filter: 'blur(6px)' }}
          whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          viewport={{ once: true, amount: 0.16 }}
          transition={shouldReduceMotion ? { duration: 0 } : spring}
          className="max-w-3xl"
        >
          <p className="font-mono-index text-xs uppercase tracking-[0.22em] text-[#d96b38]">
            Selected Work
          </p>
          <h2 className="mt-3 text-[clamp(2rem,4.2vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#f5f5f7]">
            Shipped builds for live businesses.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#9499a6] sm:text-base">
            Hover over a project card for a live scrolling window preview, or click directly to visit the production site.
          </p>
        </motion.div>

        {projects.length ? (
          <div className="relative mt-14 flex items-center justify-center py-4">
            <div className="relative z-10 mx-auto grid w-full max-w-5xl grid-cols-1 gap-6 md:grid-cols-2">
              {projects.map((project, index) => {
                const isCardHovered = hoveredIndex === index
                const chipTags = [...project.tags, ...project.stack].slice(0, 4)

                return (
                  /* Stationary anchor box so ambient float/hover scale never shifts hit boundaries on scroll */
                  <a
                    key={project.id}
                    ref={(el) => {
                      cardRefs.current[index] = el
                    }}
                    href={project.href}
                    target="_blank"
                    rel="noreferrer"
                    onMouseEnter={(event) => {
                      if (shouldReduceMotion || !canHoverPreview) return
                      updatePosition(event.clientX, event.clientY, hoveredIndex === null)
                      setHoveredIndex(index)
                    }}
                    onMouseMove={(event) => {
                      if (shouldReduceMotion || !canHoverPreview) return
                      updatePosition(event.clientX, event.clientY, false)
                    }}
                    onMouseLeave={() => {
                      setHoveredIndex((prev) => (prev === index ? null : prev))
                    }}
                    onBlur={() => {
                      setHoveredIndex((prev) => (prev === index ? null : prev))
                    }}
                    className="group relative block h-[240px] cursor-pointer rounded-2xl text-[#f5f5f7] no-underline focus-visible:outline-none"
                  >
                    <motion.div
                      initial={shouldReduceMotion ? false : { y: 0, scale: 1 }}
                      animate={
                        shouldReduceMotion
                          ? undefined
                          : isCardHovered
                            ? { y: -6, scale: 1.018 }
                            : { y: [0, -6, 0], scale: 1 }
                      }
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : isCardHovered
                            ? { type: 'spring', stiffness: 320, damping: 26 }
                            : {
                                y: {
                                  duration: 4.5,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                  delay: index * 0.35,
                                },
                                scale: { duration: 0.22 },
                              }
                      }
                      style={{ willChange: shouldReduceMotion ? 'auto' : 'transform' }}
                      className={`pointer-events-none relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border bg-[#101217]/70 p-6 backdrop-blur-xl transition-colors duration-300 ${
                        isCardHovered
                          ? 'border-white/25 shadow-[0_26px_68px_rgba(217,107,56,0.12),inset_0_1px_0_rgba(255,255,255,0.12)]'
                          : 'border-white/12 shadow-[0_20px_56px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]'
                      }`}
                    >
                      {/* Graphical Card Background */}
                      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
                        {project.image ? (
                          <img
                            src={project.image}
                            alt=""
                            aria-hidden="true"
                            loading="eager"
                            decoding="async"
                            className={`h-full w-full object-cover object-top transition-[opacity,transform] duration-700 ease-out ${
                              isCardHovered ? 'scale-105 opacity-45' : 'opacity-25'
                            }`}
                          />
                        ) : null}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#08090c] via-[#08090c]/85 to-[#08090c]/35" />
                      </div>

                      <div className="relative z-10">
                        {project.subtitle ? (
                          <p className="font-mono-index mb-1.5 text-[10px] uppercase tracking-[0.2em] text-[#d96b38]">
                            {project.subtitle}
                          </p>
                        ) : null}
                        <div className="mb-2 flex items-start justify-between gap-3">
                          <h3 className="text-xl font-bold tracking-tight text-[#f5f5f7] transition-colors group-hover:text-white sm:text-2xl">
                            {project.title}
                          </h3>
                          <ExternalLink
                            className={`mt-1 h-4 w-4 shrink-0 transition-[color,transform] duration-200 ${
                              isCardHovered
                                ? '-translate-y-0.5 translate-x-0.5 text-[#d96b38]'
                                : 'text-[#9499a6]'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                        <p className="line-clamp-3 text-xs leading-relaxed text-[#9499a6] sm:text-sm">
                          {project.description}
                        </p>
                      </div>

                      <div className="relative z-10 mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                        <div className="flex flex-wrap gap-1.5">
                          {chipTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-[#f5f5f7]/85 backdrop-blur-md"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <span
                          className={`font-mono-index hidden items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors sm:inline-flex ${
                            isCardHovered ? 'text-[#d96b38]' : 'text-[#9499a6]'
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          Preview
                        </span>
                      </div>
                    </motion.div>
                  </a>
                )
              })}
            </div>
          </div>
        ) : (
          <SpotlightPanel disabled={shouldReduceMotion} className="mt-10 min-h-56 p-6 sm:mt-14 sm:p-10">
            <div className="flex min-h-40 flex-col items-start justify-center">
              <p className="font-mono-index text-[10px] uppercase tracking-[0.2em] text-[#d96b38]">
                No projects published yet
              </p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-[#f5f5f7] sm:text-2xl">
                The workbench is ready.
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#9499a6]">
                New client work will be added here as each project is approved for launch.
              </p>
            </div>
          </SpotlightPanel>
        )}
      </div>

      {/* Render hovering portal on document.body so fixed coordinates never shift under transformed containers */}
      {typeof document !== 'undefined'
        ? createPortal(
            <AnimatePresence>
              {hoveredProject && hoveredProject.image && !shouldReduceMotion && canHoverPreview ? (
                <motion.div
                  key="project-hover-portal"
                  style={{
                    position: 'fixed',
                    left: 0,
                    top: 0,
                    x: smoothX,
                    y: smoothY,
                    zIndex: 80,
                    pointerEvents: 'none',
                  }}
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="aspect-[4/5] w-[20vw] min-w-[260px] max-w-[340px] overflow-hidden rounded-2xl border border-white/15 bg-[#0a0d14]/92 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.08)] backdrop-blur-2xl"
                  >
                    {/* Sleek mini window bar */}
                    <div className="flex select-none items-center justify-between border-b border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] text-white/70">
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="flex shrink-0 items-center gap-1">
                          <span className="h-2 w-2 rounded-full bg-red-500/80" />
                          <span className="h-2 w-2 rounded-full bg-amber-500/80" />
                          <span className="h-2 w-2 rounded-full bg-emerald-500/80" />
                        </div>
                        <span className="max-w-[130px] truncate text-[10.5px] font-medium text-white/90">
                          {hoveredProject.title}
                        </span>
                      </div>
                      <span className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold text-emerald-400">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                        Live Preview
                      </span>
                    </div>

                    {/* Auto-scrolling full-page capture */}
                    <div className="relative h-[calc(100%-29px)] w-full overflow-hidden bg-[#0a0d14]">
                      <motion.div
                        key={hoveredProject.id}
                        className="pointer-events-none absolute w-full"
                        style={{ willChange: 'transform, top' }}
                        initial={{ top: '0%', y: '0%' }}
                        animate={{
                          top: ['0%', '0%', '100%', '100%', '0%'],
                          y: ['0%', '0%', '-100%', '-100%', '0%'],
                        }}
                        transition={{
                          duration: getPreviewDuration(hoveredProject),
                          times: [0, 0.08, 0.5, 0.58, 1],
                          ease: 'easeInOut',
                          repeat: Infinity,
                        }}
                      >
                        <img
                          src={hoveredProject.image}
                          alt={hoveredProject.title}
                          className="block h-auto w-full object-cover opacity-100"
                          loading="eager"
                          decoding="async"
                        />
                      </motion.div>
                    </div>
                  </motion.div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </section>
  )
}
