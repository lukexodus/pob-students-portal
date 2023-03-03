import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom';
import MenuBar from './MenuBar';
import { useUser } from './contexts/UserContext';
import { useMap } from './contexts/MapContext';
import { isLoggedIn } from '../services/auth';

import SidebarIcon from './SidebarIcon';
import SectionIcon from './SectionIcon';
import SidebarIconFallback from './SidebarIconFallback';
import { logout } from '../services/auth';

import { MdSpaceDashboard, MdInventory } from 'react-icons/md';
import { SiGoogleclassroom } from 'react-icons/si';
import { FaIdCard, FaUserCircle } from 'react-icons/fa';
import { BiLogOut } from 'react-icons/bi';
import { BsFillCalendarCheckFill, BsCalendarXFill } from 'react-icons/bs';

const fallbackIcons = Array(15).fill(null)

const bottomLinks = [
  {
    name: 'Sections',
    link: '/sections',
    component: <SiGoogleclassroom size={33} className="text-indigo-600 hover:text-indigo-400" />
  },
  {
    link: '/inventory',
    name: 'Inventory',
    component: <MdInventory size={39} className="text-indigo-600 hover:text-indigo-400"/>
  },
  {
    link: '/attendance',
    name: 'Attendance',
    component: <BsFillCalendarCheckFill size={32} className="text-indigo-600 hover:text-indigo-400"/>
  }
]

function Sidebar({open, toggleSidebar}) {
  const { user } = useUser();
  const { map } = useMap();

  const navigate = useNavigate();

  const [isSidebarIconsReady, setIsSidebarIconsReady] = useState(false);
  const [subjectClassesLinks, setSubjectClassesLinks] = useState([]);
  const [profilePic, setProfilePic] = useState('/sampleProfilePic.png');

  useEffect(() => {
    if (!isLoggedIn()) {
      logout();
      navigate('/');
    }
  }, [])

  useEffect(() => {
    if (user) {
      if (user.role !== 'admin') {
        bottomLinks.push({
          link: '/report-card',
          name: 'Report Card',
          component: <div className="text-indigo-600 hover:text-indigo-400"><FaIdCard/></div>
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
    <div className={`fixed flex flex-col flex-none h-full bg-gray-100 md:w-72 ${open ? ' w-72' : 'w-14'} transition-all duration-300 overflow-x-hidden text-indigo-600 shadow-sm z-10 overflow-y-auto`}>
      <MenuBar className="w-12 h-12 z-10 absolute right-[0.28rem] top-3 rounded-full md:hidden transition-all duration-300" toggleMenu={() => toggleSidebar()} open={open} />

      {isSidebarIconsReady ? <>
      <a href="/" className="flex flex-col flex-none">
      <span className={`flex flex-row items-center p-2 mt-20 md:mt-12 self-start md:self-center ${open ? 'self-center' : ''} opacity-100  transition-all duration-300`}>
      {/* md:p-3 */}
        <img src={`/logo.png`} alt="" className={`w-10 h-10 md:w-14 md:h-14 ${open ? 'w-14 h-14' : ''} transition-all duration-300`}/> 
        {/* md:h-12 md:w-12 */}
        <span className="font-extrabold text-3xl pl-3 tracking-wider text-transparent bg-clip-text bg-gradient-to-r hover:bg-gradient-to-l from-indigo-600 to-sky-400">POBVERSE</span>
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
            <span className="w-10 flex items-center justify-center"><MdSpaceDashboard size={41} className="text-indigo-600 hover:text-indigo-400"/></span>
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

        <div className="">
          <div className={`px-3 md:px-6 py-3 ${open ? 'px-[1.5rem]' : ''}`}>
            <hr className="border-t-2 rounded-full border-gray-200" />
          </div>
          <ul className={`flex flex-col items-start justify-center md:ml-5 px-2 space-y-3 ${open ? 'ml-5' : ''} transition-all duration-300`}>
              {bottomLinks.map((link, i) => (
                <li key={i} className=""><a href={link.link}><span className="flex items-center justify-center space-x-4 overflow-x-hidden w-max"><span className="w-10 flex items-center justify-center">{link.component}</span><span className={`text-xl`}>{link.name}</span></span></a></li>
              ))}
          </ul>

          <div className="py-3"></div>


          <div className={`bg-gray-200 w-full flex items-center pl-2 md:pl-6 pr-4 py-5 shadow-lg ${open ? 'pl-[1.5rem]' : ''} transition-all duration-300`}>
            <div className="rounded-full flex-none">
                {profilePic ? (
                  <img className={` rounded-full w-10 h-10 md:w-12 md:h-12 ${open ? 'w-12 h-12' : ''} transition-all duration-300 cursor-pointer shadow-lg border-[0.5px] bg-gray-300`} src={profilePic} alt={user.firstName + " " + user.lastName} />
                ) : (
                  <div className="text-indigo-600 hover:text-indigo-400"><FaUserCircle className={`w-10 h-10 md:w-12 md:h-12 ${open ? 'w-12 h-12' : ''} transition-all duration-300 cursor-pointer shadow-lg`} /></div>
                )}
            </div>
            <div className="flex flex-col pl-3 flex-none cursor-pointer">
              <div className="text-xl font-semibold">{user.firstName} {user.lastName}</div>
              <div className="text-sm font-light tracking-tight">{user.email}</div>
            </div>
            <div className="text-indigo-600 hover:text-indigo-400 flex-auto flex cursor-pointer"><span className="ml-auto p-1" onClick={() => {logout(); navigate('/')}}><BiLogOut size={28} /></span></div>
          </div>
        </div>


      </div>
      </> : 
        <>
        <div className={`flex items-start justify-center md:ml-4 px-2 space-y-3 ${open ? 'ml-4' : ''} transition-all duration-300 animate-puls w-max pt-[5.5rem] md:pt-16`}>
          <div className={`h-10 w-10 md:h-14 md:w-14 bg-gray-100 dark:bg-gray-200 rounded-full ${open ? 'h-14 w-14' : ''}`}></div><span className="w-4"></span><div className="h-8 w-40 bg-gray-100 dark:bg-gray-200 rounded-full"></div>
        </div>

        <ul className={`mt-7 flex flex-col items-start justify-center md:ml-5 px-2 space-y-3 ${open ? 'ml-5' : ''} transition-all duration-300`}>
          {fallbackIcons.map((_, i) => (
            <li key={i} className="flex items-center justify-center space-x-4 overflow-x-hidden w-max"><SidebarIconFallback/></li>
          ))}
        </ul>
        </>
        }
    </div>
  )
}

export default Sidebar
