import React, { useState, useEffect, useLayoutEffect } from 'react'
import { API_URL } from '../config/config';
import MenuBar from './MenuBar';
import { useUser } from './contexts/UserContext';
import { useMap } from './contexts/MapContext';

import SidebarIcon from './SidebarIcon';
import SectionIcon from './SectionIcon';
import SidebarIconFallback from './SidebarIconFallback';
import SidebarLink from './SidebarLink';

import { IconContext } from 'react-icons/lib';
import { MdSpaceDashboard } from 'react-icons/md';
import { SiGoogleclassroom } from 'react-icons/si';
import { FaIdCard } from 'react-icons/fa';

const fallbackIcons = Array(17).fill(null)

const bottomLinks = [
  {
    name: 'Sections',
    link: '/sections',
    component: <SiGoogleclassroom size={33} />
  },
  {
    link: '/report-card',
    name: 'Report Card',
    component: <FaIdCard size={33}/>
  }
]

function Sidebar({open, toggleSidebar}) {
  const { user } = useUser();
  const { map } = useMap();

  const [isSidebarIconsReady, setIsSidebarIconsReady] = useState(false);
  const [subjectClassesLinks, setSubjectClassesLinks] = useState([]);

  // {
  //  link: "/dashboard",
  //  name: "Dashboard",      // map
  //  component: <Icon/>      // embed
  // }

  useEffect(() => {
    if (user) {
      if (user.role !== 'admin') {
        bottomLinks.push({
          link: '/report-card',
          name: 'Report Card',
          component: <FaIdCard/>
        })
      }
    }
  }, [user])

  useEffect(() => {
    let subjectClassesLinksObjects = [];

    if (user && map) {
      if (user.role === 'admin') {
        const sections = Object.keys(user.subjectClasses);
        for (let section of sections) {
          const subjectClassLink = {};
          subjectClassLink.name = map.sections.find(obj => obj.value === section).name;
          subjectClassLink.component = <SidebarIcon component={<SectionIcon alpha2={map.sections.find(obj => obj.value === section).alpha2}/>} isComponentReady={true} />
          subjectClassLink.link = `/dashboard/${section}`
          subjectClassesLinksObjects.push(subjectClassLink);
        }
        setSubjectClassesLinks(subjectClassesLinksObjects);
        setIsSidebarIconsReady(true);
      }
    }
  }, [user, map])


  return (
    <div className={`fixed flex flex-col flex-none h-full bg-gray-100 md:w-72 ${open ? ' w-72' : 'w-14'} transition-all duration-300 overflow-x-hidden text-indigo-600 shadow-sm z-30 overflow-y-auto`}>
      <IconContext.Provider value={{color: '#4F46E5', ':hover' : {color: "#818CF8"}}}>
      <MenuBar className="w-12 h-12 z-10 absolute right-[0.28rem] top-3 rounded-full md:hidden transition-all duration-300" toggleMenu={() => toggleSidebar()} open={open} />

      {isSidebarIconsReady ? <>
      <a href="/" className="flex flex-col flex-none">
      <span className={`flex flex-row items-center p-2 mt-20 md:mt-12 self-start md:self-center ${open ? 'self-center' : ''} opacity-100  transition-all duration-300`}>
      {/* md:p-3 */}
        <img src={`${API_URL}/logo.png`} alt="CBNHS Poblacion Logo" className={`w-10 h-10 md:w-14 md:h-14 ${open ? 'w-14 h-14' : ''} transition-all duration-300`}/> 
        {/* md:h-12 md:w-12 */}
        <span className="font-extrabold text-3xl pl-3 tracking-wider lg:tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-sky-400">POBVERSE</span>
      </span>
      </a>

      <div className={`px-3 md:px-6 py-2 md:py-3 ${open ? 'py-3 px-[1.5rem]' : ''} flex-none`}>
        <hr className="border-t-2 rounded-full border-gray-200 shadow-lg" />
      </div>

      <div className="flex flex-col flex-auto justify-between">
        <div>
          <div className="mb-3">
            <a href='/dashboard'>
            <span className={`flex items-center justify-center space-x-4 overflow-x-hidden w-max md:ml-5 px-2 ${open ? 'ml-5' : ''} transition-all duration-300`}>
            <span className="w-10 flex items-center justify-center"><MdSpaceDashboard size={41}/></span>
              <span className={`text-xl`}>Dashboard</span>
            </span>
            </a>
          </div>

          {/* <SidebarIcon component={<SectionIcon alpha2="Et"/>} fallback={<SidebarIconFallback/>} isComponentReady={isSidebarIconsReady} /> */}

          {/* py-2 md:py-3 ${open ? 'py-3' : ''} */}

          <div className={``}>
            <ul className={`flex flex-col items-start justify-between md:ml-5 px-2 space-y-3 ${open ? 'ml-5' : ''} transition-all duration-300`}>
              {subjectClassesLinks.map((section, i) => (
                <li key={i} className=""><a href={section.link}><span className="flex items-center justify-center space-x-4 overflow-x-hidden w-max">{section.component}<span className={`text-xl`}>{section.name}</span></span></a></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pb-6">
          <div className={`px-3 md:px-6 py-2 md:py-3 ${open ? 'py-3 px-[1.5rem]' : ''}`}>
            <hr className="border-t-2 rounded-full border-gray-200" />
          </div>
          <ul className={`flex flex-col items-start justify-center md:ml-5 px-2 space-y-3 ${open ? 'ml-5' : ''} transition-all duration-300`}>
              {bottomLinks.map((link, i) => (
                <li key={i} className=""><a href={link.link}><span className="flex items-center justify-center space-x-4 overflow-x-hidden w-max"><span className="w-10 flex items-center justify-center">{link.component}</span><span className={`text-xl`}>{link.name}</span></span></a></li>
              ))}
          </ul>
        </div>
      </div>
      </> : 
        <>
        <ul className={`mt-24 flex flex-col space-y-3 items-start justify-center md:ml-5 px-2 space-y-3 ${open ? 'ml-5' : ''} transition-all duration-300`}>
          {fallbackIcons.map((_, i) => (
            <li key={i} className="flex items-center justify-center space-x-4 overflow-x-hidden w-max"><SidebarIconFallback/></li>
          ))}
        </ul>
        </>
        }
    </IconContext.Provider>
    </div>
  )
}

export default Sidebar
