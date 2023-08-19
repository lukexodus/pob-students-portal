import React from "react";
import Avatar from "./Avatar";
import { Link } from "react-router-dom";
import { capitalizeFirstLetter } from "../utils/utils";

const UserCardAttendance = ({ user, attendanceRecords, ...props }) => {
  return (
    <span
      className="flex items-center space-x-2 w-full rounded-full p-[0.4rem]"
      key={props.i}
    >
      <Link
        to={`/dashboard/user/${user._id}`}
        target="_blank"
        title={`${user.firstName}'s profile`}
        className="flex-none"
      >
        <Avatar user={user} size={5} path="/user/" />
      </Link>
      <span className="flex flex-col space-y-[0.07rem] w-full">
        <Link
          to={`/dashboard/attendance/user/${user._id}`}
          className="text-white text-sm sm:text-base hover:underline self-start"
          target="_blank"
          title={`${user.firstName}'s attendance records`}
        >
          {user.firstName} {user.lastName}
        </Link>
        {attendanceRecords.length > 0 ? (
          <span className="flex items-center justify-between text-xs font-light">
            <span className="">
              {capitalizeFirstLetter(
                attendanceRecords.find((record) => record.userId === user._id)
                  .attendance[0].title
              )}
            </span>
            <span className="">
              {
                attendanceRecords.find((record) => record.userId === user._id)
                  .attendance[0].time
              }
            </span>
          </span>
        ) : (
          ""
        )}
      </span>
    </span>
  );
};

export default UserCardAttendance;
