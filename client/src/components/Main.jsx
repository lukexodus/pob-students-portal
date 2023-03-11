import React, { useEffect, useState } from 'react'
import { useData } from "./contexts/DataContext";
import LinkButton from './LinkButton';
import PageFallback1 from './PageFallback1';
import { useToast } from './contexts/ToastContext';
import CustomPopupModal from './CustomModal';

const Main = () => {
  const { setToast } = useToast();
  const { data } = useData();

  const [isLocalDataReady, setIsLocalDataReady] = useState(false);

  useEffect(() => {
    if (data) {
      setIsLocalDataReady(true);
    }
  }, [data]);

  return (
    <>
    {isLocalDataReady ? <>
    <div className="flex flex-col items-start">
      <h1 className="mb-9">Welcome back{data ? `, ${data.user.firstName}` : ''}!</h1>
      <div className="w-full">
        {!data.user.nonTeaching ? data.user.role === "admin" ? <>
          <div><div><h2>Manage</h2></div>
          <div className="py-4 flex flex-row flex-wrap">
            {data.user.adviseeSection ?
              <LinkButton link="/dashboard/admin/advisee-section" name="Advisee&nbsp;Section"/> : ''
            }
            <LinkButton link="/dashboard/admin/subject-classes" name="Subject&nbsp;Classes"/>
            <LinkButton link="/dashboard/admin/lrn" name="LRNs"/>
            <LinkButton link="/dashboard/admin/requests" name="Account&nbsp;Requests"/>
          </div>
          </div>
          <div><div className="flex justify-between flex-wrap"><h2 className="pr-16">Announcements</h2><h5>Add Announcement</h5></div></div>
        </>
         : data.user.role === 'superadmin' ? <>
         <h2>Manage</h2>
          <div className="py-4 flex flex-row flex-wrap">
            <LinkButton link="/dashboard/superadmin/sections" name="Sections"/>
            <LinkButton link="/dashboard/superadmin/subjects" name="Subjects"/>
            <LinkButton link="/dashboard/superadmin/users" name="Users"/>
          </div>
         </> :
         <>
         </> :
         <>
         </>} 
      </div>
    </div>
  </> :
  <PageFallback1/> 
  }
    </>
  )
}

export default Main
