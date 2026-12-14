import { useLayoutEffect } from 'react'
import { Navigate, Outlet } from 'react-router'
import { useBoardStore } from '../entities/board'
import { useCardStore } from '../entities/card'
import { useColumnStore } from '../entities/column'
import { useAuth } from '../shared/lib/auth'

/**
 * Защищённые маршруты: пока грузим user — «Загрузка…», гость — на /login.
 */
export function RequireAuth() {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return <p className="py-16 text-center text-slate-500">Загрузка…</p>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <AuthenticatedOutlet key={user.id} />
}

function AuthenticatedOutlet() {
  useLayoutEffect(
    () => () => {
      useBoardStore.getState().reset()
      useColumnStore.getState().reset()
      useCardStore.getState().reset()
    },
    [],
  )

  return <Outlet />
}
