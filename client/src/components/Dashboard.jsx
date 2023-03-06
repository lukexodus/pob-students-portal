import React, { useState } from 'react'
import { Outlet } from 'react-router-dom';
import PopupModal from './PopupModal';
import Sidebar from './Sidebar';
import { usePopupModal } from './contexts/PopupModalContext';

function Dashboard() {
  const [open, setOpen] = useState(false);
  const { popupModal } = usePopupModal();

  return (
    <div className="flex flex-row relative">
      <Sidebar open={open} toggleSidebar={() => setOpen(!open)} />
      <div className={`flex-auto h-screen w-[calc(100%-3.5rem)] absolute left-14 z-0 md:left-72 md:w-[calc(100%-18rem)] ${open ? 'md:left-72 md:w-[calc(100%-18rem)]' : ''} transition-all duration-300 flex flex-col`}><span className="text-grey-300 bg-gray-800 w-full text-center">みんなとエテルの未来のために頑張って！</span><Outlet/></div>
      {popupModal ? <PopupModal {...popupModal}/> : ''}
    </div>
  )
}

export default Dashboard
