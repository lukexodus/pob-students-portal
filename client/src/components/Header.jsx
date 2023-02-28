import React, { useState, useEffect } from 'react';
import MenuBar from './MenuBar';
import Button from './Button';
import { API_URL } from '../config/config';
import { useNavigate } from "react-router-dom";

function Header({links, loggedIn}) {
  const [open, setOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [prevScrollPos, setPrevScrollPos] = useState(0);
  
  let navigateURL;

  let navigate = useNavigate();

  if (loggedIn) {
    navigateURL = '/dashboard';
  } else {
    navigateURL = '/auth';
  }

  useEffect(() => {
    function handleScroll() {
      const currentScrollPos = window.pageYOffset || document.documentElement.scrollTop;
      if (prevScrollPos <= 800) {
        setIsHidden(false);
      } else {
        setIsHidden(prevScrollPos < currentScrollPos);
      }
      
      setPrevScrollPos(currentScrollPos);
    }

    window.addEventListener('scroll', handleScroll);

    return () => window.removeEventListener('scroll', handleScroll);
  }, [prevScrollPos]);

  return (
    <div className={`shadow-md w-full sticky top-0 left-0 bg-white mx-auto duration-300 ${isHidden ? '-translate-y-full duration-200' : 'translate-y-0'}`}>
      <div className="md:flex items-center justify-between py-3 md:px-10 xl:px-4 px-7 max-w-7xl mx-auto">
        <div className="font-bold text-3xl cursor-pointer flex items-center text-gray-800 z-20">
          <span className="text-3xl text-indigo-600 mr-3">
          <img src={`${API_URL}/logo.png`} alt="CBNHS Poblacion Logo" className="w-14 h-14 md:h-16 md:w-16"/>
          </span>
          <span>CBNHS Pob</span>
        </div>
        <div className="absolute right-8 top-7 cursor-pointer md:hidden" onClick={() => setOpen(!open)}>
          <MenuBar />
        </div>
        <nav>
          <ul className={`md:flex md:items-center md:pb-0 pb-7 absolute md:static bg-white md:z-auto z-[-1] left-0 w-full md:w-auto md:pl-0 pl-9 transition-all duration-300 ease-in ${open ? "top-20" : "top-[-150px]"} md:opacity-100`}>
            {links.map((link, i) => (
              <li key={i} className="md:ml-7 text-xl md:my-0 my-5">
                <a href={link.link} className={`text-gray-800 hover:text-gray-400 duration-300 ${open ? 'opacity-100 delay-200' : 'opacity-0 duration-150'} md:opacity-100 `}>{link.name}</a>
              </li>
            ))}
            <Button className={`md:opacity-100 ${open ? 'opacity-100 delay-150' : 'opacity-0 duration-150'} duration-200`} variant="cta" size="normal" pill={true} onClick={() => {navigate(navigateURL)}} >{ !loggedIn ? 'Sign&nbsp;In' : 'Dashboard' }</Button>;
          </ul>
        </nav>
      </div>
    </div>
  )
}

Header.defaultProps = {
  links: [
    { name: "ABOUT", link: "/about" },
    { name: "CONTACT", link: "/contact" }
  ]
}

export default Header
