import React from "react";
import Info from "./svgs/Info";

const Tooltip = ({ message, children, ...props }) => {
  return (
    <span
      className={`group relative flex flex-col items-center justify-center p-1 z-10 ${
        props.className && props.className
      }`}
    >
      {children}
      <div className="[transform:perspective(50px)_translateZ(0)_rotateX(10deg)] group-hover:[transform:perspective(0px)_translateZ(0)_rotateX(0deg)] absolute bottom-0 mb-7 origin-bottom rounded text-white opacity-0 transition-all duration-300 group-hover:opacity-100 pointer-events-none min-w-min w-max max-w-[10rem]">
        <div className="flex max-w-md flex-col items-center">
          <div className="rounded bg-gray-900 p-2 text-xs text-center shadow-lg">
            {message}
          </div>
          <div className="clip-bottom h-2 w-4 bg-gray-900"></div>
        </div>
      </div>
    </span>
  );
};

Tooltip.defaultProps = {
  message: "Tooltip Title",
  children: <Info />,
};

export default Tooltip;
