import React, { useEffect, useState } from 'react'
import { useUser } from "./contexts/UserContext";
import { useToast } from './contexts/ToastContext';

const Main = () => {
  const { user } = useUser();
  const { setToast } = useToast();

  const linkStyle = "uppercase bg-indigo-400 px-[9px] py-[5px] rounded-md text-xs text-white mr-2 mb-2 inline-block";

  return (
    <div className="flex flex-col items-start">
      <h1 className="mb-9">Welcome back{user ? `, ${user.firstName}` : ''}!</h1>
      <div className="w-full'">
        <h2>Manage</h2>
        <div className="py-4 flex flex-row flex-wrap">
          <a href="/"><span className={linkStyle}>Advisee&nbsp;Section</span></a>
          <a href="/"><span className={linkStyle}>Subject&nbsp;Classes</span></a>
          <a href="/dashboard/admin/lrn"><span className={linkStyle}>LRNs</span></a>
          <a href="/dashboard/admin/requests"><span className={linkStyle}>Account&nbsp;Requests</span></a>
        </div>  
      </div>
      <button type="button" className="ml-auto -mx-1.5 -my-1.5 bg-gray-200 hover:bg-gray-100 text-gray-400 hover:text-gray-600 rounded-lg focus:ring-2 focus:ring-gray-300 p-1.5 inline-flex h-8 w-8" aria-label="Close" onClick={() => setToast({message: "Hello World! How are you?", icon: "check"})}>
            <span className="sr-only">Close</span>
            <svg aria-hidden="true" className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"></path></svg>
        </button>
    </div>
  )
}

export default Main