import type { InjectionKey } from 'vue'
import type { AppContext } from './useApp'

export const appKey: InjectionKey<AppContext> = Symbol('app')
