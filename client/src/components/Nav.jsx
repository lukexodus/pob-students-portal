import React, { useState } from 'react';
import Button from './Button';
import MenuBar from './MenuBar';

function Nav({links, cta}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="shadow-md w-full fixed top-0 left-0">
      <div className="md:flex items-center justify-between bg-white py-4 md:px-10 px-7">
      <div className="font-bold text-3xl cursor-pointer flex items-center text-gray-800">
        <span className="text-3xl text-indigo-600 mr-3">
        <img src="logo.png" alt="CBNHS Poblacion Logo" className="w-16 h-16"/>
        </span>
        Poblacion
      </div>
      <div className="absolute right-8 top-8 cursor-pointer md:hidden" onClick={() => setOpen(!open)}>
        <MenuBar />
      </div>
      <nav>
      <ul className={`md:flex md:items-center md:pb-0 pb-8 absolute md:static bg-white md:z-auto z-[-1] left-0 w-full md:w-auto md:pl-0 pl-9 transition-all duration-500 ease-in ${open ? "top-20 opacity-100" : "top-[-490px] opacity-0"} md:opacity-100`}>
        {links.map((link, i) => (
          <li key={i} className="md:ml-7 text-xl md:my-0 my-5">
            <a href={link.link} className="text-gray-800 hover:text-gray-400 duration-500">{link.name}</a>
          </li>
        ))}
        {/* <Button variant="cta" size="normal" pill={true} >Sign&nbsp;In</Button> */}
        {cta}
      </ul>
      </nav>
      </div>
    </div>
  )
}

Nav.defaultProps = {
  links: [
    { name: "HOME", link: "/" },
    { name: "DASHBOARD", link: "/dashboard" },
    { name: "SECTIONS", link: "/sections" }
  ]
}

export default Nav
