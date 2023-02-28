import axios from 'axios';
import React, { useState, useEffect } from 'react'
import { API_URL } from '../config/config';
import MenuBar from './MenuBar';
import { useUser } from './contexts/UserContext';

function Sidebar({open, toggleSidebar}) {
  const itemSpacing = `px-3 md:px-6 py-2 md:py-3 ${open ? 'py-3 px-[1.5rem]' : ''}`;
  const { user, setUser } = useUser();

  useEffect(() => {
    axios.get('/api/v1/user')
      .then(res => {
        if (res.data.success) {
          setUser(res.data.user);
        }
      })
      .catch(err => {
        console.log(err);
      })
  }, [])

  return (
    <div className={`fixed flex flex-col flex-none min-h-screen bg-gray-100 md:w-72 ${open ? ' w-72' : 'w-14'} transition-all duration-300 overflow-x-hidden text-indigo-600 shadow-sm z-30`}>
      <MenuBar className="w-12 h-12 z-10 absolute right-[0.28rem] top-3 rounded-full md:hidden transition-all duration-300" toggleMenu={() => toggleSidebar()} open={open} />

      <a href="/" className="flex flex-col">
      <span className={`flex flex-row items-center p-2 mt-20 md:mt-12 self-start md:self-center ${open ? 'self-center' : ''} opacity-100  transition-all duration-300`}>
      {/* md:p-3 */}
        <img src={`${API_URL}/logo.png`} alt="CBNHS Poblacion Logo" className={`w-10 h-10 md:w-14 md:h-14 ${open ? 'w-14 h-14' : ''} transition-all duration-300`}/> 
        {/* md:h-12 md:w-12 */}
        <span className="font-extrabold text-2xl pl-3 tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-sky-400">POBVERSE</span>
        </span>
      </a>

      <div className={itemSpacing}>
        <hr />
      </div>

      <div className={itemSpacing}>

      </div>
    </div>
  )
}

export default Sidebar
