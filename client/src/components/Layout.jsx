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

  const wrapperClassName = "flex flex-col items-center justify-between mx-auto min-h-screen bg-indigo-600";
  const mainClassName = "py-4 md:px-14 lg:px-20 xl:px-24 px-7 max-w-7xl mt-7";

  return (
    <div className="max-w-full min-h-screen">

      { !location.pathname.startsWith('/dashboard') ? <Header loggedIn={loggedIn} /> : '' }

      { !location.pathname.startsWith('/dashboard') ? (
      <div className={wrapperClassName}>
        <main className={mainClassName}>
          {children}
        </main>
        <Footer className="max-w-7xl" />
      </div>
      ) : (
        <div className={wrapperClassName}>
          <main className={mainClassName}>
            {children}
          </main>
        </div>
      ) }

    </div>
  )
}

export default Layout;
