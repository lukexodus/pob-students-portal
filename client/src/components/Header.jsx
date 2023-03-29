import React, { useState, useEffect } from "react";
import MenuBar from "./MenuBar";
import Button from "./Button";
import { useNavigate } from "react-router-dom";
import { isLoggedIn } from "../services/auth";

import { MdSpaceDashboard } from "react-icons/md";
import { HiInformationCircle } from "react-icons/hi";
import { RiContactsFill } from "react-icons/ri";
import { FiLogIn } from "react-icons/fi";

function Header({ links }) {
  const [open, setOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [prevScrollPos, setPrevScrollPos] = useState(0);

  let navigateURL;

  let navigate = useNavigate();

  if (isLoggedIn()) {
    navigateURL = "/dashboard";
  } else {
    navigateURL = "/auth";
  }

  // useEffect(() => {
  //   function handleScroll() {
  //     const currentScrollPos =
  //       window.pageYOffset || document.documentElement.scrollTop;
  //     if (prevScrollPos <= 800) {
  //       setIsHidden(false);
  //     } else {
  //       if (prevScrollPos < currentScrollPos) {
  //         setIsHidden(true);
  //         if (open) {
  //           setOpen(false);
  //         }
  //       }
  //     }

  //     setPrevScrollPos(currentScrollPos);
  //   }

  //   window.addEventListener("scroll", handleScroll);

  //   return () => window.removeEventListener("scroll", handleScroll);
  // }, [prevScrollPos]);

  return (
    <div
      className={`shadow-lg w-full sticky top-0 left-0 bg-white mx-auto duration-300 ${
        isHidden ? "-translate-y-full duration-200" : "translate-y-0"
      } z-10`}
    >
      <div className="md:flex items-center justify-between py-[0.4rem] md:py-2 md:px-10 xl:px-4 px-7 max-w-7xl mx-auto">
        <div className="font-bold text-3xl cursor-pointer flex items-center text-indigo-600 z-20 space-x-2 md:space-x-3">
          <span className="text-3xl text-indigo-600">
            <a href="/">
              <img
                src={`/garshs.png`}
                alt="GARSHS Logo"
                className="w-11 h-11 md:h-[3.2rem] md:w-[3.2rem]"
              />
            </a>
          </span>
          <span className="tracking-wide md:tracking-widest">
            <a
              href="/"
              className="font-bold md:font-extrabold text-transparent bg-clip-text bg-gradient-to-r hover:bg-gradient-to-l from-indigo-600 to-sky-400 flex flex-col"
            >
              <span className="text-xl h-[1.47rem]">GARSHS</span>
              <span className="text-xs  h-4 tracking-[0.45rem] md:tracking-[0.6rem] pl-[0.13rem]">
                PORTAL
              </span>
            </a>
          </span>
        </div>
        <Button
          className={`opacity-0 sm:opacity-100 md:opacity-0 duration-200 px-[0.84rem] py-[0.52rem] text-[0.94rem] tracking-[0.1rem] absolute right-[4.2rem] top-[0.37rem] cursor-pointer`}
          variant="cta"
          pill={true}
          onClick={() => {
            navigate(navigateURL);
            setOpen(false);
          }}
        >
          {!isLoggedIn() ? (
            <span className="flex space-x-[0.57rem]">
              <FiLogIn size={17} />
              <span>SIGN IN</span>
            </span>
          ) : (
            <span className="flex space-x-1">
              <MdSpaceDashboard size={17} />
              <span>DASHBOARD</span>
            </span>
          )}
        </Button>
        <div
          className="absolute right-7 top-[1.5rem] cursor-pointer md:hidden"
          onClick={() => setOpen(!open)}
        >
          <MenuBar
            open={open}
            toggleMenu={() => setOpen(!open)}
            className="w-3 h-3 transition-all duration-300"
          />
        </div>
        <nav>
          <ul
            className={`md:flex md:items-center md:space-x-7 md:pb-0 pb-7 pt-3 md:pt-[0.17rem] absolute md:static bg-white md:z-auto z-[-1] left-0 w-full md:w-auto md:pl-0 pl-9 transition-all duration-300 ease-in ${
              open ? "top-16" : "top-[-150px]"
            } md:opacity-100`}
          >
            {links.map((link, i) => (
              <li key={i} className="md:ml-7 text-[1.3rem] md:my-0 my-5">
                <a
                  href={link.link}
                  className={`hover:text-indigo-400 duration-300 ${
                    open ? "opacity-100 delay-200" : "opacity-0 duration-150"
                  } md:opacity-100 font-semibold`}
                  onClick={() => setOpen(false)}
                >
                  {link.name}
                </a>
              </li>
            ))}
            <Button
              className={`block sm:hidden md:block md:opacity-100 ${
                open ? "opacity-100 delay-150" : "opacity-0 duration-150"
              } duration-200 px-[1rem] py-[0.59rem] text-[0.97rem] tracking-[0.1rem]`}
              variant="cta"
              pill={true}
              onClick={() => {
                navigate(navigateURL);
                setOpen(false);
              }}
            >
              {!isLoggedIn() ? (
                <span className="flex space-x-[0.57rem]">
                  <FiLogIn size={17} />
                  <span>SIGN IN</span>
                </span>
              ) : (
                <span className="flex space-x-1">
                  <MdSpaceDashboard size={17} />
                  <span>DASHBOARD</span>
                </span>
              )}
            </Button>
          </ul>
        </nav>
      </div>
    </div>
  );
}

Header.defaultProps = {
  links: [
    {
      name: (
        <span className="flex space-x-2 items-center">
          <HiInformationCircle size={23} />
          <span>ABOUT</span>
        </span>
      ),
      link: "/about",
    },
    {
      name: (
        <span className="flex space-x-2 items-center">
          <RiContactsFill size={21} />
          <span>CONTACT</span>
        </span>
      ),
      link: "/contact",
    },
  ],
};

export default Header;
