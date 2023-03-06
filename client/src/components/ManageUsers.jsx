import React, {useState, useEffect} from 'react'
import PageFallback1 from './PageFallback1';
import { useToast } from './contexts/ToastContext';
import { usePopupModal } from './contexts/PopupModalContext';

const ManageUsers = () => {
    const { setToast } = useToast();
    const { setPopupModal } = usePopupModal();
    const [isLocalDataReady, setIsLocalDataReady] = useState(true);

  return (
    <>
    {isLocalDataReady ? 
    <div>
        <h1 className="mb-9">Manage Users</h1>
        <button className="block text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center" type="button" onClick={() => {setPopupModal({message: "Are you sure you want to delete this user?"})}}>
        Toggle modal
        </button>
    </div> :
    <PageFallback1/> 
    }
    </>
  )
}

export default ManageUsers
