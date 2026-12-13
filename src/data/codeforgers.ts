import { Code2, Globe2, Smartphone, Zap, type LucideIcon } from 'lucide-react'

export const jaskaranPortfolio = 'https://jaskaranveerportfolio.vercel.app/'
export const manijitPortfolio = 'https://manijitportfolio.vercel.app/'
export const instagramUrl = 'https://www.instagram.com/_.codeforge._/'
export const locationLabel = 'India, remote-first delivery'

export type NavItem = {
  label: string
  target: string
}

export type Service = {
  index: string
  title: string
  category: string
  description: string
  deliverables: string
  capabilities: string[]
  icon: LucideIcon
}

export type Work = {
  id: string
  title: string
  subtitle: string
  description: string
  href: string
  image: string
  video: string
  tags: string[]
  stack: string[]
}

export type Founder = {
  name: string
  role: string
  specialty: string
  description: string
  portfolio: string
  whatsapp: string
  image: string
  imageClass: string
}

export type ProcessStep = {
  step: string
  title: string
  label: string
  copy: string
}

export type FloatingContact = {
  name: string
  role: string
  href: string
  image: string
  imageClass: string
}

export const navItems: NavItem[] = [
  { label: 'Services', target: 'services' },
  { label: 'Work', target: 'work' },
  { label: 'Portfolio', target: 'portfolio' },
  { label: 'Process', target: 'process' },
  { label: 'Team', target: 'team' },
  { label: 'Contact', target: 'contact' },
]

export const services: Service[] = [
  {
    index: '01',
    title: 'Web Development',
    category: 'Brand & Marketing Platforms',
    description:
      'Custom websites, landing pages, and business platforms built for clarity and performance.',
    deliverables:
      'Responsive multi-page architectures, semantic markup, editorial typography, and scalable storefront or marketing systems.',
    capabilities: ['Custom Websites', 'Landing Pages', 'E-Commerce', 'Business Platforms'],
    icon: Code2,
  },
  {
    index: '02',
    title: 'Web Applications',
    category: 'Product & Systems UI',
    description:
      'Dashboards, admin panels, SaaS interfaces, and internal tools with clean user flows.',
    deliverables:
      'Interactive React and TypeScript applications structured around state clarity, API integration, and durable component systems.',
    capabilities: ['SaaS Interfaces', 'Admin Panels', 'Dashboards', 'Internal Tools'],
    icon: Smartphone,
  },
  {
    index: '03',
    title: 'Digital Strategy',
    category: 'Structure & Positioning',
    description:
      'Conversion-focused structure, content planning, SEO foundations, and launch direction.',
    deliverables:
      'Clear information hierarchy, user-journey mapping, metadata setup, and pragmatic launch checklists tailored to your audience.',
    capabilities: ['Conversion Structure', 'Content Flow', 'SEO Foundations', 'Launch Direction'],
    icon: Globe2,
  },
  {
    index: '04',
    title: 'Performance Optimization',
    category: 'Speed & Technical Craft',
    description:
      'Lightning-fast experiences optimized for speed, mobile usability, SEO, and reliability.',
    deliverables:
      'Bundle splitting, asset compression, smooth motion curves, accessibility refinement, and responsive cross-device verification.',
    capabilities: ['Core Web Vitals', 'Mobile Usability', 'Technical SEO', 'Clean React'],
    icon: Zap,
  },
]

export const defaultProjects: Work[] = [
  {
    id: 'pink-farm',
    title: 'Pink Farm',
    subtitle: 'Organic Storefront & E-Commerce',
    description:
      'Full-stack organic lifestyle storefront with Next.js App Router, MongoDB, Prisma ORM, Brevo OTP auth, and Razorpay checkout.',
    href: 'https://www.pinkfarm.in/',
    image: '/projects/pinkfarm.webp',
    video: '',
    tags: ['Next.js', 'Prisma', 'MongoDB'],
    stack: ['Razorpay', 'Vercel'],
  },
  {
    id: 'tr-enterprises',
    title: 'TR Enterprises',
    subtitle: 'Corporate Web Presence',
    description:
      'A business website for presenting services, brand details, and customer contact paths through a direct web presence.',
    href: 'https://tr-enterpriises.vercel.app/',
    image: '/projects/tr.webp',
    video: '',
    tags: ['Business', 'Website'],
    stack: ['Vercel', 'Responsive'],
  },
]

export const works: Work[] = [
  {
    id: 'manijit-portfolio',
    title: 'Manijit Portfolio',
    subtitle: 'Frontend & Interactive Craft',
    description:
      'A comprehensive showcase of technical expertise, featuring responsive web applications, modern interfaces, and scalable web solutions.',
    href: manijitPortfolio,
    image: '/manijit-portfolio-hero.png',
    video: '/manijit-preview.mp4',
    tags: ['Web Developer', 'Interactive UI'],
    stack: ['React', 'Motion', 'Frontend Systems', 'Responsive UX'],
  },
  {
    id: 'jaskaranveer-portfolio',
    title: 'Jaskaranveer Portfolio',
    subtitle: 'Backend & Full-Systems Showcase',
    description:
      'A comprehensive showcase of technical expertise, featuring responsive web applications, modern interfaces, and scalable web solutions.',
    href: jaskaranPortfolio,
    image: '/jaskaran-portfolio-hero.png',
    video: '/jaskaran-preview.mp4',
    tags: ['Web Developer', 'Scalable Systems'],
    stack: ['React', 'TypeScript', 'Backend APIs', 'Modern UI'],
  },
]

export const processSteps: ProcessStep[] = [
  {
    step: '01',
    title: 'Map the ground',
    label: 'Discovery',
    copy: 'We clarify goals, audience, required pages, and conversion moments before any visual work starts.',
  },
  {
    step: '02',
    title: 'Shape the interface',
    label: 'Design',
    copy: 'Layouts, content flow, and interaction states are designed around the work your visitors came to do.',
  },
  {
    step: '03',
    title: 'Forge the build',
    label: 'Engineering',
    copy: 'The site or web app is built with responsive React, clean components, and practical performance choices.',
  },
  {
    step: '04',
    title: 'Launch and tune',
    label: 'Delivery',
    copy: 'We check speed, mobile behavior, SEO basics, and handoff details so the product is ready to use.',
  },
]

export const founders: Founder[] = [
  {
    name: 'Manijit Sau',
    role: 'Co-Founder & Web Developer',
    specialty: 'Frontend Technologies & Interface Craft',
    description:
      'Web developer focused on frontend technologies, building premium web applications and scalable digital solutions.',
    portfolio: manijitPortfolio,
    whatsapp: 'https://wa.me/916280967201',
    image: '/manijit.jpg',
    imageClass: 'object-[center_14%]',
  },
  {
    name: 'Jaskaranveer Singh',
    role: 'Co-Founder & Web Developer',
    specialty: 'Backend Technologies & Scalable Solutions',
    description:
      'Web developer focused on backend technologies, building premium web applications and scalable digital solutions.',
    portfolio: jaskaranPortfolio,
    whatsapp: 'https://wa.me/919781010283',
    image: '/jaskaran-cropped.jpg',
    imageClass: 'object-[center_30%] scale-[1.28]',
  },
]

export const floatingContacts: FloatingContact[] = [
  {
    name: 'Manijit Sau',
    role: 'Co-Founder & Web Developer',
    href: 'https://wa.me/916280967201',
    image: '/manijit.jpg',
    imageClass: 'object-[center_15%] scale-[1.18]',
  },
  {
    name: 'Jaskaranveer Singh',
    role: 'Co-Founder & Web Developer',
    href: 'https://wa.me/919781010283',
    image: '/jaskaran-cropped.jpg',
    imageClass: 'object-[center_30%] scale-[1.28]',
  },
]

export const marqueeCapabilities = [
  'Custom Websites',
  'Web Applications',
  'E-Commerce Solutions',
  'SaaS & Admin Panels',
  'Interactive 3D Web',
  'Digital Strategy',
  'SEO Foundations',
  'Performance Optimization',
]
