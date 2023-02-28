import React, { useEffect, useState } from 'react';
import { useLocation } from "react-router-dom";
import Header from './Header';
import Footer from './Footer';
import { isLoggedIn } from '../services/auth';


const Layout = ({children}) => {
  const [loggedIn, setLoggedIn] = useState(false);

  let location = useLocation();

  useEffect(() => {
    if (isLoggedIn()) {
      setLoggedIn(true);
    } else {
      setLoggedIn(false);
    }
  }, [])

  return (
    <div className="bg-indigo-600 max-w-full min-h-screen">

      { !location.pathname.startsWith('/dashboard') ? <Header loggedIn={loggedIn} /> : '' }

      { !location.pathname.startsWith('/dashboard') ? (
      <div className="flex flex-col items-center justify-between mx-auto min-h-screen">
        <div className="">
          <main className="py-4 md:px-16 lg:px-20 xl:px-24 px-7 max-w-7xl">
            {children}
          </main>
        </div>
        <Footer className="max-w-7xl" />
      </div>
      ) : (
        <div className="flex flex-col items-center justify-between mx-auto min-h-screen">
          <div className="">
            <main className="py-4 md:px-16 lg:px-20 xl:px-24 px-7 max-w-7xl">
              {children}
            </main>
          </div>
        </div>
      ) }

    </div>
  )
}

export default Layout;
