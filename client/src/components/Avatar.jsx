import React from "react";
import { generateCode } from "../utils/utils";

const sizes = {
  1: "w-5 h-5 min-w-5 min-h-5",
  2: "w-6 h-6 min-w-6 min-h-6",
  3: "w-7 h-7 min-w-7 min-h-7 text-[0.8rem]",
  4: "w-8 h-8 min-w-8 min-h-8 text-[0.87rem]",
  5: "w-10 h-10 min-w-10 min-h-10",
  6: "w-12 h-12 min-w-12 min-h-12",
  7: "w-14 h-14 min-w-14 min-h-14",
  8: "w-16 h-16 min-w-16 min-h-16",
  9: "w-20 h-20 min-w-20 min-h-20 text-4xl",
};

const fontSizes = {
  5: "",
};

const Avatar = ({ user, size, path, ...props }) => {
  return (
    <>
      {user.hasProfilePic ? (
        <img
          className={`rounded-full shadow  ${sizes[size]} flex-none cursor-pointer ${props.className} border-[0.5px] border-gray-300`}
          src={`${path}${user._id}.${user.ext}`}
        />
      ) : (
        <div
          className={`rounded-full shadow  flex items-center justify-center font-semibold bg-indigo-500 ${sizes[size]} ${fontSizes[size]} flex-none cursor-pointer text-white ${props.className} border-[0.5px] border-white`}
        >
          {generateCode(user.firstName)}
        </div>
      )}
    </>
  );
};

export default Avatar;

Avatar.defaultProps = {
  size: 5,
  path: "/user/",
};
