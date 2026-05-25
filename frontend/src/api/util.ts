import { get } from './client'

export const utilApi = {
  pickFolder: () => get<{ path: string | null }>('/util/pick-folder'),
}
