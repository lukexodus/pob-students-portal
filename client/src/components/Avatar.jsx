import React from "react";
import { generateCode } from "../utils/utils";

const sizes = {
  5: "w-10 h-10 min-w-10 min-h-10",
};

const fontSizes = {
  5: "",
};

const Avatar = ({ user, size, ...props }) => {
  return (
    <>
      {user.hasProfilePic ? (
        <img
          className={`rounded-full shadow-lg border-[0.5px] border-gray-300 ${sizes[size]} flex-none ${props.className}`}
          src={`/user/${user._id}.${user.ext}`}
        />
      ) : (
        <div
          className={`rounded-full shadow-lg border-[0.5px] flex items-center justify-center font-semibold bg-indigo-500 ${sizes[size]} ${fontSizes[size]} flex-none ${props.className}`}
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
};
