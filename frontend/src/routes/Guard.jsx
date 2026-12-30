import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Skeleton } from 'antd'
import { useStore } from '../context/Store'
export default function Guard({ admin = false }) {
  const { user } = useStore(),
    location = useLocation()
  if (user === undefined) return <Skeleton active />
  if (!user || (admin && user.role !== 'admin'))
    return (
      <Navigate replace to={admin ? '/admin/login' : '/login'} state={{ from: location.pathname }} />
    )
  return <Outlet />
}
