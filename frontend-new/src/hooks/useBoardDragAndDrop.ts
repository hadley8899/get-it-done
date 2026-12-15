import {
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { BoardList, BoardTask } from '@/types/board'

export type TaskMove =
  | { kind: 'reorder'; listUuid: string; taskUuids: string[] }
  | { kind: 'move'; fromListUuid: string; toListUuid: string; fromTaskUuids: string[]; toTaskUuids: string[] }

function findListUuid(lists: BoardList[], id: string) {
  if (lists.some((list) => list.uuid === id)) {
    return id
  }
  return lists.find((list) => list.tasks.some((task) => task.uuid === id))?.uuid ?? null
}

/**
 * Kanban drag and drop across lists: cards move between columns live while dragging
 * (so you can see where they will land) and the final position is saved once on drop.
 */
export function useBoardDragAndDrop({
  boardLists,
  setBoardLists,
  onPersist,
}: {
  boardLists: BoardList[]
  setBoardLists: Dispatch<SetStateAction<BoardList[]>>
  onPersist: (move: TaskMove) => Promise<void>
}) {
  const [activeTask, setActiveTask] = useState<BoardTask | null>(null)
  const snapshot = useRef<BoardList[] | null>(null)
  const originListUuid = useRef<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const collisionDetection: CollisionDetection = closestCorners

  const onDragStart = useCallback(({ active }: DragStartEvent) => {
    const id = String(active.id)
    snapshot.current = boardLists
    originListUuid.current = findListUuid(boardLists, id)
    setActiveTask(boardLists.flatMap((list) => list.tasks).find((task) => task.uuid === id) ?? null)
  }, [boardLists])

  const onDragOver = useCallback(({ active, over }: DragOverEvent) => {
    if (!over) {
      return
    }

    const activeId = String(active.id)
    const overId = String(over.id)

    setBoardLists((lists) => {
      const fromUuid = findListUuid(lists, activeId)
      const toUuid = findListUuid(lists, overId)

      if (!fromUuid || !toUuid || fromUuid === toUuid) {
        return lists
      }

      const fromList = lists.find((list) => list.uuid === fromUuid)!
      const toList = lists.find((list) => list.uuid === toUuid)!
      const task = fromList.tasks.find((entry) => entry.uuid === activeId)
      if (!task) {
        return lists
      }

      const overIndex = toList.tasks.findIndex((entry) => entry.uuid === overId)
      const translated = active.rect.current.translated
      const isBelowOverItem = translated !== null && translated.top > over.rect.top + over.rect.height / 2
      const insertAt = overIndex === -1 ? toList.tasks.length : overIndex + (isBelowOverItem ? 1 : 0)

      return lists.map((list) => {
        if (list.uuid === fromUuid) {
          return { ...list, tasks: list.tasks.filter((entry) => entry.uuid !== activeId) }
        }
        if (list.uuid === toUuid) {
          const tasks = [...list.tasks]
          tasks.splice(insertAt, 0, task)
          return { ...list, tasks }
        }
        return list
      })
    })
  }, [setBoardLists])

  const reset = useCallback(() => {
    setActiveTask(null)
    snapshot.current = null
    originListUuid.current = null
  }, [])

  const onDragCancel = useCallback(() => {
    if (snapshot.current) {
      setBoardLists(snapshot.current)
    }
    reset()
  }, [reset, setBoardLists])

  const onDragEnd = useCallback(({ active, over }: DragEndEvent) => {
    const activeId = String(active.id)
    const fromUuid = originListUuid.current
    const before = snapshot.current
    reset()

    if (!over || !fromUuid || !before) {
      if (before) {
        setBoardLists(before)
      }
      return
    }

    let finalLists = boardLists
    const listUuid = findListUuid(boardLists, activeId)
    const list = boardLists.find((entry) => entry.uuid === listUuid)
    if (!list) {
      return
    }

    const oldIndex = list.tasks.findIndex((task) => task.uuid === activeId)
    const overIndex = list.tasks.findIndex((task) => task.uuid === String(over.id))
    if (overIndex !== -1 && overIndex !== oldIndex) {
      finalLists = boardLists.map((entry) =>
        entry.uuid === list.uuid ? { ...entry, tasks: arrayMove(entry.tasks, oldIndex, overIndex) } : entry,
      )
      setBoardLists(finalLists)
    }

    const order = (uuid: string) => finalLists.find((entry) => entry.uuid === uuid)?.tasks.map((task) => task.uuid) ?? []
    const originalOrder = (uuid: string) => before.find((entry) => entry.uuid === uuid)?.tasks.map((task) => task.uuid) ?? []

    if (listUuid === fromUuid) {
      const taskUuids = order(fromUuid)
      if (taskUuids.join('|') !== originalOrder(fromUuid).join('|')) {
        void onPersist({ kind: 'reorder', listUuid: fromUuid, taskUuids })
      }
      return
    }

    void onPersist({
      kind: 'move',
      fromListUuid: fromUuid,
      toListUuid: listUuid!,
      fromTaskUuids: order(fromUuid),
      toTaskUuids: order(listUuid!),
    })
  }, [boardLists, onPersist, reset, setBoardLists])

  return { sensors, collisionDetection, activeTask, onDragStart, onDragOver, onDragEnd, onDragCancel }
}
