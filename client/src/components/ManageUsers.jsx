import React, {useState, useEffect} from 'react'
import PageFallback1 from './PageFallback1';
import { useToast } from './contexts/ToastContext';

const Sections = () => {
    const {setToast} = useToast();
    const [isLocalDataReady, setIsLocalDataReady] = useState(false);

  return (
    <>
    {isLocalDataReady ? 
    <div>Manage Users</div> :
    <PageFallback1/> 
    }
    </>
  )
}

export default Sections