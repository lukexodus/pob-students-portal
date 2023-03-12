import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from "react-router-dom";
import { useData } from './contexts/DataContext';
import { subjectIcons } from '../config/icons';
import LinkButton from './LinkButton';
import PageFallback1 from './PageFallback1';
import Button from './Button';
import { IconContext } from 'react-icons/lib';
import { useCustomModal } from './contexts/CustomModalContext';
import AddAnnouncement from './AddAnnouncement';

const SubjectClass = () => {
  const params = useParams();
  const section = params?.section;
  const subject = params?.subject;
  const { data } = useData();
  const { setCustomModal } = useCustomModal();

  const navigate = useNavigate();

  const [isLocalDataReady, setIsLocalDataReady] = useState(false);
  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    if (data) {
      if (data.user.role === 'admin') {
        setSubjects(data.user.subjectClasses[section]);
      } else if (data.user.role === 'student') {

      }
      setIsLocalDataReady(true);
    }
  }, [data]);

  return (
    <>
    {isLocalDataReady ? <>
      <div className="flex flex-col space-y-6">
        <div className="flex flex-col items-center">
          <h1 className="uppercase">{section}</h1>

          <div className="inline-flex rounded-md shadow-sm" role="group">

          
            {data.user.role === 'admin' ? (
              <IconContext.Provider value={{ className: '', color: '' }}>
              <ul className="flex flex-wrap">
                {subjects.map((subjectItem, i) => (
                  <li key={i}>
                  <Button variant="transparent" size="smallResponsive" className={`flex items-center space-x-1 ${subjectItem === subject ? 'bg-indigo-100 text-indigo-900' : ''}`} onClick={() => {navigate(`/dashboard/${section}/${subjectItem}`)}} >
                  <span className="fill-white">{subjectIcons[subjectItem]}</span>
                  <span className="">{data.map.subjects.find(subj => subj.value === subjectItem).name}</span>
                  </Button>
                  </li>
                ))}
              </ul>
              </IconContext.Provider>
            ) : (
              <></>
            )}

          </div>

        </div>

        {data.user.role === 'admin' ? <div className="w-full'">
          <h2>Add</h2>
          <div className="py-4 flex flex-row flex-wrap">
            <LinkButton link="/event" name="Event"/>
            <LinkButton name="Announcement" onClick={() => {setCustomModal(<AddAnnouncement mode="subjectClass"/>)}}/>
            <LinkButton link="/achievement" name="Achievement"/>
          </div>  
        </div> : <></>}
      </div>

      </> :
      <PageFallback1/> 
      }
    </>
  )
}

export default SubjectClass