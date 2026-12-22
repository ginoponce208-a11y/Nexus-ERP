import Dexie, { type Table } from 'dexie'
import type { Change, Context, Data } from '../types/model'
import { seed } from './seed'
export interface Repository {
  load(): Promise<Data>
  commit(rev: number, ctx: Context, change: Change): Promise<Data>
  reset(): Promise<Data>
}
export class LocalRepository extends Dexie implements Repository {
  private snapshot!: Table<Data, string>
  constructor(name = 'nexus-erp-v1') {
    super(name)
    this.version(1).stores({ snapshot: '' })
  }
  load() {
    return this.transaction('rw', this.snapshot, async () => {
      const state = await this.snapshot.get('demo')
      if (state) return state
      const d = seed()
      await this.snapshot.add(d, 'demo')
      return d
    })
  }
  commit(rev: number, ctx: Context, change: Change) {
    return this.transaction('rw', this.snapshot, async () => {
      const d = await this.snapshot.get('demo')
      if (!d || rev !== d.rev)
        throw Error('Se actualizaron los datos en otra operación. Revisa los cambios.')
      change(d, ctx)
      d.rev++
      await this.snapshot.put(d, 'demo')
      return d
    })
  }
  reset() {
    return this.transaction('rw', this.snapshot, async () => {
      const d = seed()
      d.rev = ((await this.snapshot.get('demo'))?.rev || 0) + 1
      await this.snapshot.put(d, 'demo')
      return d
    })
  }
}
