import React from "react";

const colors = {
  blue: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
  dark: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
  red: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
  green: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  yellow:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
  indigo:
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300",
  purple:
    "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300",
  pink: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300",
};

const textColors = {
  blue: "text-blue-800 dark:text-blue-300",
  dark: "text-gray-800 dark:text-gray-300",
  red: "text-red-800 dark:text-red-300",
  green: "text-green-800 dark:text-green-300",
  yellow: "text-yellow-800 dark:text-yellow-300",
  indigo: "text-indigo-800 dark:text-indigo-300",
  purple: "text-purple-800 dark:text-purple-300",
  pink: "text-pink-800 dark:text-pink-300",
};

const Badge = ({ icon, children, color, className, ...props }) => {
  return (
    <span
      className={`${
        colors[color]
      } text-sm font-medium mr-2 px-2.5 py-[0.4rem] rounded inline-flex items-center space-x-1 ${
        className || ""
      }`}
    >
      <span className={textColors[color]}>{icon ? icon : <></>}</span>
      <span>{children}</span>
    </span>
  );
};

Badge.defaultProps = {
  color: "blue",
};

export default Badge;
