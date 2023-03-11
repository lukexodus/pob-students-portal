import React, { useState } from 'react'
import { Outlet } from 'react-router-dom';
import PopupModal from './PopupModal';
import Sidebar from './Sidebar';
import { usePopupModal } from './contexts/PopupModalContext';
import { useCustomModal } from './contexts/CustomModalContext';
import CustomPopupModal from './CustomModal';

function Dashboard() {
  const [open, setOpen] = useState(false);
  const { popupModal } = usePopupModal();
  const { customModal } = useCustomModal();
  console.log(customModal)

  return (
    <div className="flex flex-row relative">
      <Sidebar open={open} toggleSidebar={() => setOpen(!open)} />
      <div className={`flex-auto h-screen w-[calc(100%-3.5rem)] absolute left-14 z-0 md:left-72 md:w-[calc(100%-18rem)] ${open ? 'md:left-72 md:w-[calc(100%-18rem)]' : ''} transition-all duration-300 flex flex-col`}><span className="text-grey-300 bg-gray-800 w-full text-center">みんなとエテルのため頑張って！</span><Outlet/></div>
      {popupModal ? <PopupModal {...popupModal}/> : ''}
      {customModal ? <CustomPopupModal>{customModal}</CustomPopupModal> : ''}
    </div>
  )
}

export default Dashboard
