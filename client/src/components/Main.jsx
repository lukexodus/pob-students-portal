import React, { useEffect, useState } from 'react'
import { useUser } from "./contexts/UserContext";
import { useToast } from './contexts/ToastContext';
import { useMap } from './contexts/MapContext';
import LinkButton from './LinkButton';
import PageFallback1 from './PageFallback1';

const Main = () => {
  const { setToast } = useToast();
  const { user } = useUser();
  const { map } = useMap();

  const [isLocalDataReady, setIsLocalDataReady] = useState(false);

  useEffect(() => {
    if (user && map) {
      setIsLocalDataReady(true);
    }
  }, [user, map]);

  return (
    <>
    {isLocalDataReady ? <>
    <div className="flex flex-col items-start">
      <h1 className="mb-9">Welcome back{user ? `, ${user.firstName}` : ''}!</h1>
      <div className="w-full'">
        <h2>Manage</h2>
        <div className="py-4 flex flex-row flex-wrap">
          <LinkButton link="/" name="Advisee&nbsp;Section"/>
          <LinkButton link="/" name="Subject&nbsp;Classes"/>
          <LinkButton link="/dashboard/admin/lrn" name="LRNs"/>
          <LinkButton link="/dashboard/admin/requests" name="Account&nbsp;Requests"/>
        </div>  
      </div>
    </div>
  </> :
  <PageFallback1/> 
  }
    </>
  )
}

export default Main
