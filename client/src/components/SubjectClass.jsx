import React, { useEffect, useState } from 'react'
import { useParams } from "react-router-dom";
import { useUser } from './contexts/UserContext';
import { useMap } from './contexts/MapContext';
import { subjectIcons } from '../config/icons';
import LinkButton from './LinkButton';
import PageFallback1 from './PageFallback1';

const SubjectClass = () => {
  const params = useParams();
  const section = params.section;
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
      <div className="flex flex-col space-y-6">
        <div className="flex flex-col items-center">
          <h1 className="uppercase">{section}</h1>
          <div class="inline-flex rounded-md shadow-sm" role="group">
          <button type="button" class="inline-flex items-center px-3 py-1 text-sm font-medium bg-transparent border rounded-l-lg text-white focus:z-10 focus:ring-2 focus:ring-gray-500 focus:text-white">
            <svg aria-hidden="true" class="w-4 h-4 mr-2 fill-current" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" clip-rule="evenodd"></path></svg>
            Profile
          </button>
          </div>
        </div>

        <div className="w-full'">
          <h2>Add</h2>
          <div className="py-4 flex flex-row flex-wrap">
            <LinkButton link="/event" name="Event"/>
            <LinkButton link="/announcement" name="Announcement"/>
            <LinkButton link="/achievement" name="Achievement"/>
          </div>  
        </div>
      </div>

      </> :
      <PageFallback1/> 
      }
    </>
  )
}

export default SubjectClass