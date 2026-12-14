type BoardEntry<T> = T & { key: symbol }
export type BoardEntries<T> = Partial<Record<number, BoardEntry<T>>>

export function createBoardResource<T extends { isLoading: boolean; loadError: boolean }>(
  getEntries: () => BoardEntries<T>,
  setEntries: (entries: BoardEntries<T>, action: string) => void,
  initial: T,
  fetchBoard: (boardId: number) => Promise<Partial<T>>,
) {
  function update(boardId: number, entry: BoardEntry<T>, patch: Partial<T>, action: string) {
    const entries = getEntries()
    const current = entries[boardId]
    if (current?.key === entry.key) {
      setEntries({ ...entries, [boardId]: { ...current, ...patch } }, action)
    }
  }

  async function load(boardId: number) {
    const entries = getEntries()
    if (entries[boardId]?.isLoading) return

    const entry = { ...initial, key: Symbol(), isLoading: true }
    setEntries({ ...entries, [boardId]: entry }, 'load')
    try {
      update(boardId, entry, { ...(await fetchBoard(boardId)), isLoading: false }, 'loaded')
    } catch {
      update(boardId, entry, { ...initial, isLoading: false, loadError: true }, 'loadError')
    }
  }

  return {
    update,
    load,
    ensureLoaded: (boardId: number) => {
      if (!getEntries()[boardId]) void load(boardId)
    },
    clearBoard: (boardId: number) => {
      const entries = { ...getEntries() }
      delete entries[boardId]
      setEntries(entries, 'clearBoard')
    },
    reset: () => setEntries({}, 'reset'),
  }
}
