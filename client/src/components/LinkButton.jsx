import React from "react";
import { Link } from "react-router-dom";

const LinkButton = ({ name, link, onClick, className, ...props }) => {
  return (
    <Link to={link}>
      <span
        className={`uppercase bg-indigo-400 px-[11px] py-[7px] md:px-3 rounded-md text-xs md:text-sm text-white mr-2 md:mr-3 mb-2 md:mb-3 inline-block focus:bg-indigo-300 hover:bg-indigo-300 focus:outline-none shadow-lg hover:cursor-pointer ${
          className ? className : ""
        }`}
        onClick={onClick}
      >
        {name}
      </span>
    </Link>
  );
};

export default LinkButton;
