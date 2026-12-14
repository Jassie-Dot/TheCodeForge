import { defaultProjects, founders, services, works, type Founder, type Service, type Work } from '../data/codeforgers.js'
import { contactEmail, contactPhones } from './contact.js'
import { locationLabel } from '../data/codeforgers.js'

export type EditableService = Omit<Service, 'icon'>

export type EditableSiteContent = {
  services: EditableService[]
  founders: Founder[]
  portfolios: Work[]
  projects: Work[]
  contact: { email: string; phones: string[]; location: string }
}

export const projectsSeedVersion = 1

export const defaultSiteContent: EditableSiteContent = {
  services: services.map(({ icon, ...service }) => {
    void icon
    return service
  }),
  founders,
  portfolios: works,
  projects: defaultProjects,
  contact: { email: contactEmail, phones: contactPhones, location: locationLabel },
}
