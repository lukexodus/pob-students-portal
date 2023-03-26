import React from "react";

import { RxActivityLog } from "react-icons/rx";
import { FaPencilRuler } from "react-icons/fa";

const ActivityAdmin = ({
  activity,
  studentsNum,
  params,
  setIsScoresReportOpen,
  setActivity,
  ...props
}) => {
  const startDateTime = new Date(activity.startDateTime);
  const endDateTime = new Date(activity.endDateTime);

  const options = { month: "short", day: "numeric" };
  // hour: 'numeric', minute: 'numeric'
  const startDateTimeString = startDateTime.toLocaleString("en-US", options);

  let endDateTimeString;
  let specificDay;

  if (
    startDateTime.getFullYear() === endDateTime.getFullYear() &&
    startDateTime.getMonth() === endDateTime.getMonth() &&
    startDateTime.getDate() === endDateTime.getDate()
  ) {
    specificDay = true;
  } else {
    specificDay = false;
    endDateTimeString = endDateTime.toLocaleString("en-US", options);
  }

  return (
    <div className="mx-auto bg-[#5355e0] shadow-lg rounded-lg h-[calc(100%-1rem)] 2xl:mr-4 2xl:mb-4 px-6 py-5 flex items-start space-x-4">
      <div className="h-full flex flex-none py-[6px]">
        {activity.type === "activity" ? (
          <FaPencilRuler size={20} />
        ) : activity.type === "exam" ? (
          <RxActivityLog size={20} />
        ) : (
          <></>
        )}
      </div>
      <div className="flex-grow">
        <div className="w-full flex flex-row flex-nowrap justify-between items-center mb-3 ">
          <span className="flex flex-col ">
            <h4 className="text-2xl leading-snug font-bold text-gray-50 mb-1 sm:mb-0 flex-shrink my-0 flex-auto ">
              {activity.activity}
            </h4>
            <small className="font-extralight">
              {specificDay
                ? `${startDateTimeString}`
                : `${startDateTimeString} - ${endDateTimeString}`}
            </small>
          </span>
          {activity.trackScores ? (
            <span
              className="group flex items-center self-start pt-[5px] cursor-pointer ml-7"
              onClick={() => {
                setActivity(activity);
                setIsScoresReportOpen(true);
              }}
            >
              <span className="text-sm group-hover:underline">Scores</span>
              <span className="flex-shrink-0 flex self-start items-center justify-center text-indigo-600 w-8 h-8 rounded-full bg-gradient-to-b from-indigo-50 to-indigo-100 hover:from-white hover:to-indigo-50 focus:outline-none focus-visible:from-white focus-visible:to-white transition duration-150 ml-2 cursor-pointer">
                <span className="block font-bold"> -&gt;</span>
              </span>
            </span>
          ) : (
            <></>
          )}
        </div>
        <div className="flex items-end justify-between whitespace-normal">
          <div className="text-indigo-100">
            <p className="mb-2">{activity.details}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActivityAdmin;
