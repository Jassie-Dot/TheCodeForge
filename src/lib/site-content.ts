import { defaultProjects, founders, services, works, type Founder, type Service, type Work } from '../data/codeforgers'
import { contactEmail, contactPhones } from './contact'
import { locationLabel } from '../data/codeforgers'

export type EditableService = Omit<Service, 'icon'>

export type EditableSiteContent = {
  services: EditableService[]
  founders: Founder[]
  portfolios: Work[]
  projects: Work[]
  contact: { email: string; phones: string[]; location: string }
}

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
