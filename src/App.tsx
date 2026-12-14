import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type SVGProps,
} from 'react'
import { animate } from 'animejs'
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type Transition,
} from 'motion/react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ExternalLink,
  Layers,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Send,
  X,
} from 'lucide-react'
import { AiChatbot } from './components/ui/ai-chatbot'
import { AdminSection } from './components/ui/AdminSection'
import { CodeForgersMark } from './components/ui/CodeForgersMark'
import { ProjectsSection } from './components/sections/ProjectsSection'
import { SpotlightPanel } from './components/ui/SpotlightPanel'
import {
  floatingContacts,
  founders,
  instagramUrl,
  jaskaranPortfolio,
  manijitPortfolio,
  marqueeCapabilities,
  navItems,
  processSteps,
  services,
  type Work,
} from './data/codeforgers'
import { contactEmail, submitContactForm } from './lib/contact'
import { defaultSiteContent, type EditableService, type EditableSiteContent } from './lib/site-content'

const LazyObsidianWave3D = lazy(() =>
  import('./components/three/ObsidianWave3D').then((m) => ({ default: m.ObsidianWave3D })),
)

const spring: Transition = { type: 'spring', stiffness: 220, damping: 28, mass: 0.9 }
const floatSpring: Transition = { type: 'spring', stiffness: 380, damping: 32, mass: 0.65 }
const revealStyle: CSSProperties = { willChange: 'opacity, transform, filter' }
const siteTabs = [{ label: 'Home', target: 'home' }, ...navItems, { label: 'Admin', target: 'admin' }]

function getTabFromLocation() {
  const target = window.location.hash.slice(1)
  return siteTabs.some((tab) => tab.target === target) ? target : 'home'
}

function App() {
  const { scrollYProgress } = useScroll()
  const shouldReduceMotion = Boolean(useReducedMotion())
  const [activeSection, setActiveSection] = useState<string>(getTabFromLocation)
  const [siteContent, setSiteContent] = useState<EditableSiteContent>(defaultSiteContent)
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [selectedWork, setSelectedWork] = useState<Work | null>(null)
  const [contentRevision, setContentRevision] = useState(0)
  const [submittedName, setSubmittedName] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    fetch('/api/site-content', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: EditableSiteContent | null) => {
        if (!data) return
        setSiteContent({
          ...data,
          projects: Array.isArray(data.projects) ? data.projects : defaultSiteContent.projects,
        })
        setContentRevision((rev) => rev + 1)
      })
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    // Prevent the browser from applying a hash anchor under the fixed header on direct links.
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const scrollToSection = useCallback(
    (target: string) => {
      const nextTab = siteTabs.some((tab) => tab.target === target) ? target : 'home'
      setActiveSection(nextTab)
      const nextHash = nextTab === 'home' ? '' : `#${nextTab}`
      const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`
      if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== nextUrl) {
        window.history.pushState(null, '', nextUrl)
      }
      window.scrollTo({ top: 0, behavior: 'auto' })
    },
    [],
  )

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' })
  }, [shouldReduceMotion])

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY
      setShowScrollTop((prev) => (prev === (y > 540) ? prev : y > 540))
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const handleHistoryNavigation = () => setActiveSection(getTabFromLocation())
    window.addEventListener('popstate', handleHistoryNavigation)
    window.addEventListener('hashchange', handleHistoryNavigation)
    return () => {
      window.removeEventListener('popstate', handleHistoryNavigation)
      window.removeEventListener('hashchange', handleHistoryNavigation)
    }
  }, [])

  const handleContactSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)
    setSubmitError('')

    const form = event.currentTarget
    const formData = new FormData(form)
    const name = String(formData.get('name') ?? '').trim()

    try {
      await submitContactForm(formData)
      setSubmittedName(name || 'there')
      form.reset()
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to send your brief right now. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#08090c] text-[#f5f5f7]">
      <SeoJsonLd />

      {/* 4K GLSL Satin-Obsidian 3D Wave Horizon */}
      <Suspense fallback={null}>
        <LazyObsidianWave3D reducedMotion={shouldReduceMotion} />
      </Suspense>

      {/* Subtle Scroll Progress Line */}
      <motion.div
        className="fixed left-0 top-0 z-50 h-[2px] w-full origin-left bg-[#f5f5f7]"
        style={{ scaleX: scrollYProgress }}
        aria-hidden="true"
      />

      <Navigation
        activeSection={activeSection}
        scrollToSection={scrollToSection}
        shouldReduceMotion={shouldReduceMotion}
      />

      <main className="relative z-10">
        <motion.div
          key={activeSection}
          id={`section-panel-${activeSection}`}
          role="tabpanel"
          aria-labelledby={`section-tab-${activeSection}`}
          tabIndex={-1}
          className={`min-h-[calc(100svh-1rem)] ${activeSection === 'home' ? '' : 'pt-12 lg:pt-0'}`}
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={shouldReduceMotion ? { duration: 0.01 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          {activeSection === 'home' ? (
            <>
              <HeroSection
                scrollToSection={scrollToSection}
                shouldReduceMotion={shouldReduceMotion}
              />
              <MarqueeStrip />
            </>
          ) : null}

          {activeSection === 'services' ? (
            <ServicesSection
              scrollToSection={scrollToSection}
              shouldReduceMotion={shouldReduceMotion}
              serviceItems={siteContent.services}
            />
          ) : null}

          {activeSection === 'portfolio' ? (
            <PortfolioSection
              onInspectWork={setSelectedWork}
              shouldReduceMotion={shouldReduceMotion}
              portfolioItems={siteContent.portfolios}
            />
          ) : null}

          {activeSection === 'work' ? (
            <ProjectsSection
              shouldReduceMotion={shouldReduceMotion}
              projects={siteContent.projects}
            />
          ) : null}

          {activeSection === 'process' ? <ProcessSection shouldReduceMotion={shouldReduceMotion} /> : null}
          {activeSection === 'team' ? (
            <TeamSection shouldReduceMotion={shouldReduceMotion} team={siteContent.founders} />
          ) : null}
          {activeSection === 'contact' ? (
            <ContactSection
              isSubmitting={isSubmitting}
              handleContactSubmit={handleContactSubmit}
              submittedName={submittedName}
              submitError={submitError}
              onResetSuccess={() => setSubmittedName('')}
              shouldReduceMotion={shouldReduceMotion}
              contact={siteContent.contact}
            />
          ) : null}

          {activeSection === 'admin' ? (
            <AdminSection key={contentRevision} content={siteContent} onSave={setSiteContent} shouldReduceMotion={shouldReduceMotion} />
          ) : null}

          <Footer scrollToSection={scrollToSection} shouldReduceMotion={shouldReduceMotion} />
        </motion.div>

        {siteTabs.map((tab) =>
          tab.target === activeSection ? null : (
            <div
              key={tab.target}
              id={`section-panel-${tab.target}`}
              role="tabpanel"
              aria-labelledby={`section-tab-${tab.target}`}
              hidden
            />
          ),
        )}
      </main>

      <WorkModal
        work={selectedWork}
        onClose={() => setSelectedWork(null)}
        shouldReduceMotion={shouldReduceMotion}
      />

      <FloatingActions
        scrollToTop={scrollToTop}
        shouldReduceMotion={shouldReduceMotion}
        showScrollTop={showScrollTop}
      />

      <AiChatbot />
    </div>
  )
}

function Navigation({
  activeSection,
  scrollToSection,
  shouldReduceMotion,
}: {
  activeSection: string
  scrollToSection: (target: string) => void
  shouldReduceMotion: boolean
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const activeTabRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    activeTabRef.current?.scrollIntoView({
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
      block: 'nearest',
      inline: 'center',
    })
  }, [activeSection, shouldReduceMotion])

  const focusTab = (target: string) => {
    setMobileMenuOpen(false)
    scrollToSection(target)
    window.requestAnimationFrame(() => document.getElementById(`section-tab-${target}`)?.focus())
  }

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, target: string) => {
    const currentIndex = siteTabs.findIndex((tab) => tab.target === target)
    let nextIndex: number

    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % siteTabs.length
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + siteTabs.length) % siteTabs.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = siteTabs.length - 1
    else return

    event.preventDefault()
    focusTab(siteTabs[nextIndex].target)
  }

  return (
    <motion.header
      className="fixed inset-x-0 top-0 z-40 px-5 py-4 sm:px-8 lg:px-14"
      initial={shouldReduceMotion ? false : { opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      style={revealStyle}
    >
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between gap-3" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => scrollToSection('home')}
            className="studio-nav-bar group inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-full px-3.5 pr-4 text-left text-[#f5f5f7]"
            aria-label="CodeForgers home"
          >
            <CodeForgersMark className="h-7 w-7 transition-transform duration-300 group-hover:scale-105" />
            <span className="text-[15px] font-semibold tracking-tight">CodeForgers</span>
          </button>

        <div
          role="tablist"
          aria-label="Site sections"
          className="studio-nav-bar hidden items-center gap-1 rounded-full p-1 lg:flex"
        >
          {siteTabs.filter((item) => item.target !== 'admin').map((item) => {
            const isActive = activeSection === item.target
            return (
              <button
                key={item.target}
                id={`section-tab-${item.target}`}
                ref={isActive ? activeTabRef : undefined}
                type="button"
                onClick={() => scrollToSection(item.target)}
                onKeyDown={(event) => handleTabKeyDown(event, item.target)}
                role="tab"
                aria-selected={isActive}
                aria-controls={`section-panel-${item.target}`}
                tabIndex={isActive ? 0 : -1}
                className={`relative inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 px-3 py-1.5 text-[12px] font-medium transition-colors sm:px-4 sm:text-[13px] ${
                  isActive ? 'text-[#08090c]' : 'text-[#9499a6] hover:text-[#f5f5f7]'
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="studio-nav-pill"
                    transition={shouldReduceMotion ? { duration: 0 } : floatSpring}
                    className="absolute inset-0 -z-10 rounded-full bg-[#f5f5f7]"
                  />
                ) : null}
                {item.label}
              </button>
            )
          })}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            id="section-tab-admin"
            type="button"
            onClick={() => focusTab('admin')}
            className="studio-nav-bar grid h-11 w-11 cursor-pointer place-items-center rounded-full text-[#f5f5f7] transition-colors hover:border-[#d96b38]/50 hover:text-[#e8aa84]"
            aria-label="Admin sign in"
            aria-controls="section-panel-admin"
            title="Admin"
          >
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="studio-nav-bar grid h-11 w-11 cursor-pointer place-items-center rounded-full text-[#f5f5f7] lg:hidden"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            className="studio-nav-bar mx-auto mt-3 grid max-w-7xl grid-cols-2 gap-2 rounded-2xl p-3 lg:hidden"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={shouldReduceMotion ? { duration: 0.01 } : spring}
            role="tablist"
            aria-label="Site sections"
          >
            {siteTabs.filter((tab) => tab.target !== 'admin').map((tab) => (
              <button
                key={tab.target}
                id={`mobile-section-tab-${tab.target}`}
                type="button"
                role="tab"
                aria-selected={activeSection === tab.target}
                aria-controls={`section-panel-${tab.target}`}
                onClick={() => focusTab(tab.target)}
                className={`min-h-11 rounded-xl px-3 text-left text-sm font-medium ${activeSection === tab.target ? 'bg-white text-[#08090c]' : 'text-[#a5a8b2] hover:bg-white/[0.06] hover:text-white'}`}
              >
                {tab.label}
              </button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.header>
  )
}

function HeroSection({
  scrollToSection,
  shouldReduceMotion,
}: {
  scrollToSection: (target: string) => void
  shouldReduceMotion: boolean
}) {
  const heroRef = useRef<HTMLElement | null>(null)
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const contentY = useTransform(scrollYProgress, [0, 1], [0, shouldReduceMotion ? 0 : -64])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0.15])
  const contentScale = useTransform(scrollYProgress, [0, 1], [1, shouldReduceMotion ? 1 : 0.96])

  return (
    <section
      ref={heroRef}
      id="home"
      className="relative flex min-h-[100svh] w-full flex-col justify-center px-6 pb-16 pt-32 sm:px-10 lg:px-16"
    >
      <motion.div
        style={{ y: contentY, opacity: contentOpacity, scale: contentScale }}
        className="mx-auto flex w-full max-w-5xl flex-col items-center text-center"
      >
        <motion.p
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="font-mono-index inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-1.5 text-[11px] uppercase tracking-[0.22em] text-[#9499a6] backdrop-blur-md"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#d96b38]" />
          CodeForgers · Web Systems Studio
        </motion.p>

        <motion.h1
          initial={shouldReduceMotion ? false : { opacity: 0, y: 20, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="mt-7 text-[clamp(2.75rem,7.2vw,6.2rem)] font-bold leading-[0.98] tracking-[-0.04em] text-[#f5f5f7]"
        >
          Digital systems,{' '}
          <span className="font-serif-editorial font-normal italic text-[#f5f5f7]">
            forged
          </span>{' '}
          with precision.
        </motion.h1>

        <motion.p
          initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 max-w-2xl text-base leading-relaxed text-[#9499a6] sm:text-lg"
        >
          We design and engineer modern websites, web applications, e-commerce platforms, and interactive digital
          experiences for startups, creators, and businesses.
        </motion.p>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="mt-9 flex w-full flex-col items-center justify-center gap-3.5 sm:w-auto sm:flex-row"
        >
          <motion.button
            type="button"
            onClick={() => scrollToSection('contact')}
            className="studio-btn-primary inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border-0 px-8 text-sm font-semibold sm:w-auto"
            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            transition={floatSpring}
          >
            Start a project
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </motion.button>

          <motion.button
            type="button"
            onClick={() => scrollToSection('work')}
            className="studio-btn-ghost inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-8 text-sm font-semibold sm:w-auto"
            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            transition={floatSpring}
          >
            Explore work
          </motion.button>
        </motion.div>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.75, delay: 0.34 }}
          className="mt-16 grid w-full max-w-3xl grid-cols-1 gap-6 border-t border-white/10 pt-8 text-left sm:grid-cols-3"
        >
          <div>
            <p className="text-sm font-semibold text-[#f5f5f7]">Websites &amp; Platforms</p>
            <p className="mt-1 text-xs leading-relaxed text-[#9499a6]">
              Custom sites, landing pages, and e-commerce builds.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#f5f5f7]">Web Applications</p>
            <p className="mt-1 text-xs leading-relaxed text-[#9499a6]">
              SaaS interfaces, dashboards, and internal tools.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#f5f5f7]">Speed &amp; Strategy</p>
            <p className="mt-1 text-xs leading-relaxed text-[#9499a6]">
              SEO foundations and remote-first India delivery.
            </p>
          </div>
        </motion.div>

        <button
          type="button"
          onClick={() => scrollToSection('services')}
          aria-label="Scroll to services"
          className="mt-12 inline-flex cursor-pointer items-center gap-2 border-0 bg-transparent text-xs font-medium text-[#9499a6] transition-colors hover:text-[#f5f5f7]"
        >
          <span>Scroll to explore</span>
          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </motion.div>
    </section>
  )
}

function MarqueeStrip() {
  return (
    <div className="relative z-10 overflow-hidden border-y border-white/10 bg-[#0b0c10]/90 py-3.5 backdrop-blur-md">
      <div className="studio-marquee-track items-center gap-10">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center gap-10 pr-10">
            {marqueeCapabilities.map((item) => (
              <div key={`${dup}-${item}`} className="flex items-center gap-10">
                <span className="font-mono-index text-xs font-medium uppercase tracking-[0.2em] text-[#9499a6]">
                  {item}
                </span>
                <span className="h-1 w-1 rounded-full bg-[#d96b38]" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function ServicesSection({
  scrollToSection,
  shouldReduceMotion,
  serviceItems,
}: {
  scrollToSection: (target: string) => void
  shouldReduceMotion: boolean
  serviceItems: EditableService[]
}) {
  return (
    <section id="services" className="relative px-6 py-24 sm:px-10 lg:px-16 lg:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Our Services"
          title="A build system for every digital layer."
          copy="From brand websites and e-commerce builds to full-scale React applications and performance tuning."
          shouldReduceMotion={shouldReduceMotion}
        />

        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-14 sm:gap-5">
          {serviceItems.map((service, index) => {
            const Icon = services[index % services.length].icon
            return (
              <Reveal key={service.title} delay={index * 0.06} shouldReduceMotion={shouldReduceMotion}>
                <SpotlightPanel disabled={shouldReduceMotion} className="h-full p-3.5 sm:p-8">
                  <div className="flex h-full flex-col justify-between gap-4 sm:gap-6">
                    <div>
                      <div className="flex items-center justify-between gap-4">
                        <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/12 bg-white/[0.04] text-[#f5f5f7] sm:h-11 sm:w-11">
                          <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                        </div>
                        <span className="font-mono-index text-right text-[9px] leading-tight text-[#9499a6] sm:text-xs">
                          {service.index} · {service.category}
                        </span>
                      </div>

                      <h3 className="mt-4 text-base font-semibold leading-tight tracking-tight text-[#f5f5f7] sm:mt-6 sm:text-2xl">
                        {service.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#9499a6] sm:mt-3 sm:text-sm">
                        {service.description}
                      </p>
                      <p className="mt-3 hidden text-xs leading-relaxed text-[#f5f5f7]/60 sm:block">
                        {service.deliverables}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 sm:gap-3 sm:pt-5">
                      <div className="flex flex-wrap gap-1 sm:gap-2">
                        {service.capabilities.slice(0, 2).map((cap) => (
                          <span
                            key={cap}
                            className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-[9px] font-medium leading-tight text-[#f5f5f7]/75 sm:px-3 sm:text-xs"
                          >
                            {cap}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => scrollToSection('contact')}
                        className="inline-flex min-h-8 cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[11px] font-semibold text-[#f5f5f7] transition-colors hover:text-[#d96b38] sm:text-xs"
                      >
                        Inquire
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </SpotlightPanel>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function PortfolioSection({
  onInspectWork,
  shouldReduceMotion,
  portfolioItems,
}: {
  onInspectWork: (work: Work) => void
  shouldReduceMotion: boolean
  portfolioItems: Work[]
}) {
  return (
    <section
      id="portfolio"
      className="relative border-y border-white/10 bg-[#0b0c10]/70 px-6 py-24 backdrop-blur-sm sm:px-10 lg:px-16 lg:py-32"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Founder Portfolios"
          title="Meet the people behind the forge."
          copy="Explore our personal portfolios and the systems, interfaces, and experiments we build."
          shouldReduceMotion={shouldReduceMotion}
        />

        <div className="mt-8 grid gap-4 sm:mt-14 sm:grid-cols-2 sm:gap-5 lg:gap-7">
          {portfolioItems.map((work, index) => (
            <Reveal key={work.id} delay={index * 0.08} shouldReduceMotion={shouldReduceMotion}>
              <WorkFrame
                work={work}
                onInspect={() => onInspectWork(work)}
                shouldReduceMotion={shouldReduceMotion}
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

const PORTFOLIO_PREVIEW_SPEED = 0.5

function applySlowPreviewPlayback(video: HTMLVideoElement | null) {
  if (!video) return
  video.defaultPlaybackRate = PORTFOLIO_PREVIEW_SPEED
  video.playbackRate = PORTFOLIO_PREVIEW_SPEED
}

function WorkFrame({
  work,
  onInspect,
  shouldReduceMotion,
}: {
  work: Work
  onInspect: () => void
  shouldReduceMotion: boolean
}) {
  const frameRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const pauseTimerRef = useRef<number | null>(null)
  const [isHovering, setIsHovering] = useState(false)
  const [videoReady, setVideoReady] = useState(false)

  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ['start end', 'center 65%'],
  })
  const scrollRotateX = useTransform(scrollYProgress, [0, 1], [shouldReduceMotion ? 0 : 5, 0])
  const scrollScale = useTransform(scrollYProgress, [0, 1], [shouldReduceMotion ? 1 : 0.96, 1])

  useEffect(() => {
    return () => {
      if (pauseTimerRef.current !== null) {
        window.clearTimeout(pauseTimerRef.current)
      }
    }
  }, [])

  const handleEnter = () => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current)
      pauseTimerRef.current = null
    }
    setIsHovering(true)
    const video = videoRef.current
    if (!shouldReduceMotion && video) {
      if (video.readyState >= 2) {
        setVideoReady(true)
      }
      applySlowPreviewPlayback(video)
      void video.play().catch(() => {})
    }
  }

  const handleLeave = () => {
    setIsHovering(false)
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current)
    }
    pauseTimerRef.current = window.setTimeout(() => {
      videoRef.current?.pause()
      pauseTimerRef.current = null
    }, 520)
  }

  const showVideo = isHovering && videoReady && !shouldReduceMotion && Boolean(work.video)

  return (
    <motion.div
      ref={frameRef}
      style={{
        perspective: 1400,
        rotateX: scrollRotateX,
        scale: scrollScale,
        transformOrigin: 'center bottom',
        willChange: 'transform',
      }}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      <SpotlightPanel disabled={shouldReduceMotion} className="group flex h-full flex-col overflow-hidden">
        {/* Minimal Browser Bar */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-white/20" />
            <span className="h-2 w-2 rounded-full bg-white/20" />
            <span className="h-2 w-2 rounded-full bg-white/20" />
            <span className="font-mono-index ml-2 text-[11px] text-[#9499a6]">
              {work.href.replace('https://', '').replace(/\/$/, '')}
            </span>
          </div>
          <span className="font-mono-index inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[#9499a6]">
            {showVideo ? (
              <>
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#d96b38]" />
                Playing
              </>
            ) : (
              'Hover preview'
            )}
          </span>
        </div>

        {/* Media Viewport */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#060709]">
          <div className="relative h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.015]">
            <img
              src={work.image}
              alt={`${work.title} preview`}
              loading="lazy"
              className="h-full w-full object-cover object-top opacity-95"
            />
            {!shouldReduceMotion && work.video ? (
              <video
                ref={videoRef}
                src={work.video}
                poster={work.image}
                muted
                loop
                playsInline
                preload="auto"
                onCanPlay={() => setVideoReady(true)}
                onLoadedMetadata={(event) => {
                  applySlowPreviewPlayback(event.currentTarget)
                  if (event.currentTarget.readyState >= 2) setVideoReady(true)
                }}
                onPlay={(event) => applySlowPreviewPlayback(event.currentTarget)}
                className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 ease-out ${
                  showVideo ? 'opacity-100' : 'opacity-0'
                }`}
              />
            ) : null}
          </div>
        </div>

        {/* Details */}
        <div className="flex flex-1 flex-col justify-between gap-6 p-6 sm:p-7">
          <div>
            <p className="font-mono-index text-[11px] uppercase tracking-[0.2em] text-[#d96b38]">
              {work.subtitle}
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight text-[#f5f5f7]">
              {work.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#9499a6]">{work.description}</p>

            <div className="mt-5 flex flex-wrap gap-2">
              {[...work.tags, ...work.stack].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-medium text-[#f5f5f7]/75"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={onInspect}
              className="studio-btn-ghost inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-xs font-semibold"
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Inspect preview
            </button>
            <a
              href={work.href}
              target="_blank"
              rel="noreferrer"
              className="studio-btn-primary inline-flex min-h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold no-underline"
            >
              Visit live site
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </SpotlightPanel>
    </motion.div>
  )
}

function ProcessSection({ shouldReduceMotion }: { shouldReduceMotion: boolean }) {
  const sectionRef = useRef<HTMLElement | null>(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 75%', 'end 55%'],
  })
  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1])

  return (
    <section ref={sectionRef} id="process" className="relative px-6 py-24 sm:px-10 lg:px-16 lg:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Process"
          title="From brief to launch, every step earns its place."
          copy="A structured four-phase delivery path from initial discovery to production handoff."
          shouldReduceMotion={shouldReduceMotion}
        />

        <div className="relative mt-16">
          <div className="pointer-events-none absolute left-4 right-4 top-6 hidden h-[1px] bg-white/12 lg:block">
            <motion.div
              className="h-full origin-left bg-[#f5f5f7]"
              style={{ scaleX: shouldReduceMotion ? 1 : lineScale }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {processSteps.map((step, index) => (
              <Reveal key={step.step} delay={index * 0.08} shouldReduceMotion={shouldReduceMotion}>
                <SpotlightPanel disabled={shouldReduceMotion} className="h-full p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-index inline-grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-xs font-medium text-[#f5f5f7]">
                      {step.step}
                    </span>
                    <span className="font-mono-index text-[11px] uppercase tracking-[0.18em] text-[#9499a6]">
                      {step.label}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold leading-tight tracking-tight text-[#f5f5f7] sm:mt-6 sm:text-lg">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#9499a6] sm:text-sm">{step.copy}</p>
                </SpotlightPanel>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function TeamSection({ shouldReduceMotion, team }: { shouldReduceMotion: boolean; team: EditableSiteContent['founders'] }) {
  return (
    <section
      id="team"
      className="relative border-y border-white/10 bg-[#0b0c10]/70 px-6 py-24 backdrop-blur-sm sm:px-10 lg:px-16 lg:py-32"
    >
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Meet Our Founders"
          title="Two web builders, one shared forge."
          copy="Co-Founders combining scalable backend architecture with clean frontend interfaces."
          shouldReduceMotion={shouldReduceMotion}
        />

        <div className="mt-8 grid grid-cols-1 gap-3 min-[390px]:grid-cols-2 sm:mt-14 sm:gap-7">
          {team.map((founder, index) => (
            <Reveal key={founder.name} delay={index * 0.08} shouldReduceMotion={shouldReduceMotion}>
              <SpotlightPanel disabled={shouldReduceMotion} className="group h-full p-4 sm:p-9">
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/14 bg-[#08090c] sm:h-32 sm:w-32 sm:rounded-2xl">
                        <img
                          src={founder.image}
                          alt={founder.name}
                          loading="lazy"
                          className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${founder.imageClass}`}
                        />
                      </div>
                      <div>
                        <p className="font-mono-index text-[8px] uppercase leading-relaxed tracking-[0.12em] text-[#d96b38] sm:text-[11px] sm:tracking-[0.18em]">
                          {founder.role}
                        </p>
                        <h3 className="mt-1.5 text-base font-semibold leading-tight tracking-tight text-[#f5f5f7] sm:text-2xl">
                          {founder.name}
                        </h3>
                        <p className="mt-1 text-[10px] font-medium leading-relaxed text-[#9499a6] sm:text-xs">{founder.specialty}</p>
                      </div>
                    </div>

                    <p className="mt-4 text-xs leading-relaxed text-[#f5f5f7]/75 sm:mt-6 sm:text-sm">
                      {founder.description}
                    </p>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
                    <a
                      href={founder.portfolio}
                      target="_blank"
                      rel="noreferrer"
                      className="studio-btn-primary inline-flex min-h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold no-underline"
                    >
                      View portfolio
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <a
                      href={founder.whatsapp}
                      target="_blank"
                      rel="noreferrer"
                      className="studio-btn-ghost inline-flex min-h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold no-underline"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5 text-[#4ade80]" aria-hidden="true" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              </SpotlightPanel>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

function ContactSection({
  isSubmitting,
  handleContactSubmit,
  submittedName,
  submitError,
  onResetSuccess,
  shouldReduceMotion,
  contact,
}: {
  isSubmitting: boolean
  handleContactSubmit: (event: FormEvent<HTMLFormElement>) => void
  submittedName: string
  submitError: string
  onResetSuccess: () => void
  shouldReduceMotion: boolean
  contact: EditableSiteContent['contact']
}) {
  return (
    <section id="contact" className="relative px-6 pb-28 pt-24 sm:px-10 lg:px-16 lg:pt-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Let's Work Together"
          title="Send a project brief into the forge."
          copy="Share what you are building and our team will reply directly as fast as possible."
          shouldReduceMotion={shouldReduceMotion}
        />

        <div className="mt-8 grid gap-5 sm:mt-14 lg:grid-cols-[0.88fr_1.12fr]">
          <Reveal shouldReduceMotion={shouldReduceMotion}>
            <div className="contact-details-grid grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-1">
              <ContactRow icon={Mail} title="Email">
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </ContactRow>
              <ContactRow icon={Phone} title="Phone">
                {contact.phones.map((phone) => <a key={phone} href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a>)}
              </ContactRow>
              <ContactRow icon={MapPin} title="Location">
                <span>{contact.location}</span>
              </ContactRow>
              <ContactRow icon={InstagramIcon} title="Instagram">
                <a href={instagramUrl} target="_blank" rel="noreferrer">
                  @_.codeforge._
                </a>
              </ContactRow>

              <SpotlightPanel disabled={shouldReduceMotion} className="col-span-2 p-4 sm:p-5 lg:col-span-1">
                <p className="text-sm font-semibold text-[#f5f5f7]">What happens next</p>
                <p className="mt-2 text-sm leading-relaxed text-[#9499a6]">
                  Your message will be sent securely and directly to our team. We&apos;ll receive it instantly and reply
                  to you as fast as possible.
                </p>
              </SpotlightPanel>
            </div>
          </Reveal>

          <Reveal delay={0.08} shouldReduceMotion={shouldReduceMotion}>
            <AnimatePresence mode="wait">
              {submittedName ? (
                <motion.div
                  key="sent"
                  className="studio-surface grid min-h-[500px] content-center rounded-2xl p-8"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                  transition={shouldReduceMotion ? { duration: 0.01 } : spring}
                >
                  <div className="grid h-12 w-12 place-items-center rounded-full bg-[#f5f5f7] text-[#08090c]">
                    <Check className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-6 text-3xl font-semibold tracking-tight text-[#f5f5f7]">
                    Thank you, {submittedName}.
                  </h3>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#9499a6] sm:text-base">
                    Your project brief has been successfully sent to the CodeForgers team. We will review it and get
                    back to you as fast as possible.
                  </p>
                  <button
                    type="button"
                    onClick={onResetSuccess}
                    className="studio-btn-ghost mt-7 w-fit cursor-pointer rounded-full px-6 py-2.5 text-xs font-semibold"
                  >
                    Send another brief
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  onSubmit={handleContactSubmit}
                  className="studio-surface grid gap-4 rounded-2xl p-6 sm:p-8"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                  transition={shouldReduceMotion ? { duration: 0.01 } : spring}
                >
                  <Field label="Name" name="name" autoComplete="name" required />
                  <Field label="Email" name="email" type="email" autoComplete="email" required />
                  <Field
                    label="Phone Number"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+91 98765 43210"
                  />
                  <label className="grid gap-2 text-sm font-medium text-[#f5f5f7]">
                    Message
                    <textarea
                      name="message"
                      rows={5}
                      className="min-h-36 resize-y rounded-xl border border-white/12 bg-[#0a0b0f] px-4 py-3 text-sm text-[#f5f5f7] outline-none transition-colors placeholder:text-[#9499a6]/55 focus:border-white/45"
                      placeholder="Tell us about your project..."
                      required
                    />
                  </label>

                  {submitError ? (
                    <p className="rounded-xl border border-[#d96b38]/40 bg-[#d96b38]/12 px-4 py-2.5 text-xs text-[#f6a884]">
                      {submitError}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="studio-btn-primary mt-1 inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-0 px-7 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-65"
                  >
                    {isSubmitting ? 'Sending...' : 'Send Message'}
                    {!isSubmitting ? <Send className="h-4 w-4" aria-hidden="true" /> : null}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

function WorkModal({
  work,
  onClose,
  shouldReduceMotion,
}: {
  work: Work | null
  onClose: () => void
  shouldReduceMotion: boolean
}) {
  useEffect(() => {
    if (!work) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [work, onClose])

  return (
    <AnimatePresence>
      {work ? (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="work-modal-title"
        >
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 16, filter: 'blur(6px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 16, filter: 'blur(6px)' }}
            transition={shouldReduceMotion ? { duration: 0.01 } : spring}
            onClick={(event) => event.stopPropagation()}
            className="studio-surface relative grid w-full max-w-5xl overflow-hidden rounded-2xl lg:grid-cols-[1.15fr_0.85fr]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close showcase preview"
              className="absolute right-4 top-4 z-20 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-white/15 bg-[#08090c]/85 text-[#f5f5f7] hover:border-white/40"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="relative aspect-[16/10] bg-black lg:aspect-auto lg:min-h-[380px]">
              {shouldReduceMotion ? (
                <img src={work.image} alt={work.title} className="h-full w-full object-cover object-top" />
              ) : (
                <video
                  src={work.video}
                  poster={work.image}
                  autoPlay
                  muted
                  loop
                  playsInline
                  onLoadedMetadata={(event) => applySlowPreviewPlayback(event.currentTarget)}
                  onPlay={(event) => applySlowPreviewPlayback(event.currentTarget)}
                  className="h-full w-full object-cover object-top"
                />
              )}
            </div>

            <div className="flex flex-col justify-between gap-6 p-6 sm:p-8">
              <div>
                <p className="font-mono-index text-[11px] uppercase tracking-[0.2em] text-[#d96b38]">
                  {work.subtitle}
                </p>
                <h3 id="work-modal-title" className="mt-2.5 text-3xl font-semibold tracking-tight text-[#f5f5f7]">
                  {work.title}
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-[#9499a6]">{work.description}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {[...work.tags, ...work.stack].map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-medium text-[#f5f5f7]/80"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <a
                href={work.href}
                target="_blank"
                rel="noreferrer"
                className="studio-btn-primary inline-flex min-h-11 w-fit items-center gap-2 rounded-full px-6 text-sm font-semibold no-underline"
              >
                Visit live website
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

function Footer({
  scrollToSection,
  shouldReduceMotion,
}: {
  scrollToSection: (target: string) => void
  shouldReduceMotion: boolean
}) {
  const footerRef = useRef<HTMLElement | null>(null)
  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ['start end', 'end end'],
  })
  const giantY = useTransform(scrollYProgress, [0, 1], [shouldReduceMotion ? 0 : 28, 0])

  return (
    <footer
      ref={footerRef}
      className="relative z-10 overflow-hidden border-t border-white/10 bg-[#08090c] px-6 py-16 sm:px-10 lg:px-16"
    >
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <button
              type="button"
              onClick={() => scrollToSection('home')}
              className="inline-flex cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-[#f5f5f7]"
            >
              <CodeForgersMark className="h-7 w-7" />
              <span className="text-xl font-semibold tracking-tight">CodeForgers</span>
            </button>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#9499a6]">
              Modern websites, web applications, e-commerce solutions, and digital experiences for startups, creators
              and businesses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {navItems.map((item) => (
              <button
                key={item.target}
                type="button"
                onClick={() => scrollToSection(item.target)}
                className="studio-btn-ghost cursor-pointer rounded-full px-4 py-2 text-xs font-medium"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-white/10 pt-8 text-xs text-[#9499a6] sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono-index uppercase tracking-widest">
            CodeForgers &copy; 2026 — India, remote-first delivery
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href={jaskaranPortfolio}
              target="_blank"
              rel="noreferrer"
              className="text-[#f5f5f7]/75 no-underline transition-colors hover:text-[#f5f5f7]"
            >
              Jaskaranveer Singh
            </a>
            <a
              href={manijitPortfolio}
              target="_blank"
              rel="noreferrer"
              className="text-[#f5f5f7]/75 no-underline transition-colors hover:text-[#f5f5f7]"
            >
              Manijit Sau
            </a>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[#f5f5f7]/75 no-underline transition-colors hover:text-[#f5f5f7]"
            >
              Instagram (@_.codeforge._)
            </a>
          </div>
        </div>

        <motion.p
          style={{ y: giantY }}
          className="pointer-events-none mt-10 select-none text-center text-[clamp(3.2rem,14vw,11rem)] font-bold leading-none tracking-[-0.04em] text-white/[0.03]"
          aria-hidden="true"
        >
          CodeForgers
        </motion.p>
      </div>
    </footer>
  )
}

function SectionHeading({
  eyebrow,
  title,
  copy,
  shouldReduceMotion,
}: {
  eyebrow: string
  title: string
  copy?: string
  shouldReduceMotion: boolean
}) {
  return (
    <Reveal shouldReduceMotion={shouldReduceMotion}>
      <div className="max-w-3xl">
        <p className="font-mono-index text-xs uppercase tracking-[0.22em] text-[#d96b38]">
          {eyebrow}
        </p>
        <h2 className="mt-3 text-[clamp(2rem,4.2vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#f5f5f7]">
          {title}
        </h2>
        {copy ? (
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#9499a6] sm:text-base">{copy}</p>
        ) : null}
      </div>
    </Reveal>
  )
}

function Reveal({
  children,
  delay = 0,
  shouldReduceMotion,
}: {
  children: ReactNode
  delay?: number
  shouldReduceMotion: boolean
}) {
  return (
    <motion.div
      initial={
        shouldReduceMotion
          ? false
          : { opacity: 0, y: 22, filter: 'blur(6px)' }
      }
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.16 }}
      transition={shouldReduceMotion ? { duration: 0 } : { ...spring, delay }}
      style={revealStyle}
    >
      {children}
    </motion.div>
  )
}

function ContactRow({
  children,
  icon: Icon,
  title,
}: {
  children: ReactNode
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>
  title: string
}) {
  return (
    <div className="studio-surface grid grid-cols-[44px_1fr] items-start gap-4 rounded-2xl p-4 sm:p-5">
      <div className="grid h-11 w-11 place-items-center rounded-xl border border-white/12 bg-white/[0.04] text-[#f5f5f7]">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-[#f5f5f7]">{title}</h3>
        <div className="mt-1 grid gap-1 text-sm text-[#9499a6] [&_a]:text-[#f5f5f7] [&_a]:no-underline [&_a:hover]:text-[#d96b38]">
          {children}
        </div>
      </div>
    </div>
  )
}

function Field({
  autoComplete,
  label,
  name,
  placeholder,
  required = false,
  type = 'text',
}: {
  autoComplete?: string
  label: string
  name: string
  placeholder?: string
  required?: boolean
  type?: string
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-[#f5f5f7]">
      {label}
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder ?? (label === 'Name' ? 'Your name' : 'your@email.com')}
        required={required}
        className="min-h-12 rounded-xl border border-white/12 bg-[#0a0b0f] px-4 text-sm text-[#f5f5f7] outline-none transition-colors placeholder:text-[#9499a6]/55 focus:border-white/45"
      />
    </label>
  )
}

function FloatingActions({
  scrollToTop,
  shouldReduceMotion,
  showScrollTop,
}: {
  scrollToTop: () => void
  shouldReduceMotion: boolean
  showScrollTop: boolean
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2.5">
      <AnimatePresence>
        {open ? (
          <motion.div
            className="studio-nav-bar w-[290px] overflow-hidden rounded-2xl"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
            transition={shouldReduceMotion ? { duration: 0.01 } : spring}
          >
            <div className="font-mono-index border-b border-white/10 px-4 py-3 text-[11px] uppercase tracking-[0.18em] text-[#9499a6]">
              WhatsApp Co-Founders
            </div>
            {floatingContacts.map((contact) => (
              <a
                key={contact.name}
                href={contact.href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 border-b border-white/8 px-4 py-3 text-[#f5f5f7] no-underline transition-colors last:border-b-0 hover:bg-white/[0.05]"
              >
                <span className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/12 bg-[#08090c]">
                  <img
                    src={contact.image}
                    alt={contact.name}
                    className={`h-full w-full object-cover ${contact.imageClass}`}
                  />
                </span>
                <span className="grid">
                  <span className="text-sm font-semibold">{contact.name}</span>
                  <span className="text-xs text-[#9499a6]">{contact.role}</span>
                </span>
              </a>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {showScrollTop ? (
          <ScrollTopButton onClick={scrollToTop} shouldReduceMotion={shouldReduceMotion} />
        ) : null}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="studio-btn-primary inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-0 px-4 text-xs font-semibold"
        aria-label="WhatsApp CodeForgers"
        aria-expanded={open}
        whileHover={shouldReduceMotion ? undefined : { y: -2 }}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
        transition={floatSpring}
      >
        {open ? <X className="h-4 w-4" aria-hidden="true" /> : <WhatsAppIcon className="h-4 w-4 text-[#16a34a]" aria-hidden="true" />}
        <span className="hidden sm:inline">{open ? 'Close' : 'WhatsApp'}</span>
      </motion.button>
    </div>
  )
}

function ScrollTopButton({
  onClick,
  shouldReduceMotion,
}: {
  onClick: () => void
  shouldReduceMotion: boolean
}) {
  const iconRef = useRef<HTMLSpanElement | null>(null)

  useEffect(() => {
    if (shouldReduceMotion || !iconRef.current) return
    const animation = animate(iconRef.current, {
      rotate: [-16, 0],
      scale: [0.88, 1],
      duration: 420,
      ease: 'outCubic',
    })
    return () => {
      animation.revert()
    }
  }, [shouldReduceMotion])

  return (
    <motion.button
      type="button"
      onClick={onClick}
      className="studio-nav-bar grid h-11 w-11 cursor-pointer place-items-center rounded-full text-[#f5f5f7]"
      aria-label="Scroll to top"
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.92 }}
      whileHover={shouldReduceMotion ? undefined : { y: -2 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
      transition={floatSpring}
    >
      <span ref={iconRef} className="pointer-events-none grid place-items-center">
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
      </span>
    </motion.button>
  )
}

function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  )
}

function SeoJsonLd() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: 'CodeForgers',
    alternateName: 'The Code Forge',
    description:
      'CodeForgers designs and engineers modern websites, web applications, e-commerce solutions and digital experiences for startups, creators and businesses.',
    email: contactEmail,
    telephone: ['+919781010283', '+916280962201'],
    founder: founders.map((founder) => ({ '@type': 'Person', name: founder.name })),
    sameAs: [jaskaranPortfolio, manijitPortfolio, instagramUrl],
    serviceType: services.map((service) => service.title),
  }

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
}

export default App
