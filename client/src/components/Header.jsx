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
        if (prevScrollPos < currentScrollPos) {
          setIsHidden(true);
          if (open) {
            setOpen(false);
          }
        };
      }
      
      setPrevScrollPos(currentScrollPos);
    }

    window.addEventListener('scroll', handleScroll);

    return () => window.removeEventListener('scroll', handleScroll);
  }, [prevScrollPos]);

  return (
    <div className={`shadow-md w-full sticky top-0 left-0 bg-white mx-auto duration-300 ${isHidden ? '-translate-y-full duration-200' : 'translate-y-0'}`}>
      <div className="md:flex items-center justify-between py-2 md:py-3 md:px-10 xl:px-4 px-7 max-w-7xl mx-auto">
        <div className="font-bold text-3xl cursor-pointer flex items-center text-indigo-600 z-20">
          <span className="text-3xl text-indigo-600 mr-3">
          <a href="/"><img src={`${API_URL}/logo.png`} alt="CBNHS Poblacion Logo" className="w-14 h-14 md:h-16 md:w-16"/></a>
          </span>
          <span className="pl-1 tracking-wide md:tracking-widest"><a href="/" className="font-bold md:font-extrabold text-3xl text-transparent bg-clip-text bg-gradient-to-t hover:bg-gradient-to-r from-indigo-600 to-indigo-400">POBVERSE</a></span>
        </div>
        <div className="absolute right-7 top-5 cursor-pointer md:hidden" onClick={() => setOpen(!open)}>
          <MenuBar open={open} toggleMenu={() => setOpen(!open)} />
        </div>
        <nav>
          <ul className={`md:flex md:items-center md:pb-0 pb-7 pt-3 absolute md:static bg-white md:z-auto z-[-1] left-0 w-full md:w-auto md:pl-0 pl-9 transition-all duration-300 ease-in ${open ? "top-16" : "top-[-150px]"} md:opacity-100`}>
            {links.map((link, i) => (
              <li key={i} className="md:ml-7 text-xl md:my-0 my-5">
                <a href={link.link} className={`hover:text-indigo-400 duration-300 ${open ? 'opacity-100 delay-200' : 'opacity-0 duration-150'} md:opacity-100 font-semibold`} onClick={() => setOpen(false)} >{link.name}</a>
              </li>
            ))}
            <Button className={`md:opacity-100 ${open ? 'opacity-100 delay-150' : 'opacity-0 duration-150'} duration-200 px-[1.3rem text-lg] tracking-wider`} variant="cta" size="normal" pill={true} onClick={() => {navigate(navigateURL); setOpen(false); }} >{ !loggedIn ? 'SIGN IN' : 'DASHBOARD' }</Button>;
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
