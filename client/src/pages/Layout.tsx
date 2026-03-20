import { Outlet } from "react-router-dom"
import Sidebar from "../components/Sidebar"
import BottomNav from "../components/BottomNav"
import ReminderManager from "../components/ReminderManager"


const Layout = () => {
  return (
    <div className="layout-container">
        <ReminderManager />
        <Sidebar />
        <div className="flex-1 overflow-y-scroll">
          <Outlet />
        </div>
      <BottomNav />
    </div>
  )
}

export default Layout
