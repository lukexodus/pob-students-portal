import React from "react";
import { useNavigate } from "react-router-dom";
import CircularProgress from "./CircularProgress";

const RequirementAdmin = ({
  requirement,
  studentsNum,
  params,
  setIsStatusReportOpen,
  setRequirement,
  ...props
}) => {
  const options = {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  };
  const deadlineDateTime = new Date(requirement.deadlineDateTime);
  const deadlineDateTimeString = deadlineDateTime.toLocaleString(
    "en-US",
    options
  );

  return (
    <div className="mx-auto bg-[#5355e0] shadow-lg rounded-lg h-[calc(100%-1rem)] 2xl:mr-4 2xl:mb-4 truncate ">
      <div className="px-6 py-5">
        <div className="flex items-start">
          <span className="mr-3">
            <CircularProgress
              min={0}
              max={studentsNum}
              value={requirement.passedNum}
            />
          </span>
          <div className="flex-grow truncate">
            <div className="w-full flex flex-row flex-nowrap justify-between items-center mb-3 ">
              <span className="flex flex-col truncate ">
                <h4 className="text-2xl leading-snug font-bold text-gray-50 truncate mb-1 sm:mb-0 flex-shrink my-0 flex-auto ">
                  {requirement.requirement}
                </h4>
                <small className="font-extralight">
                  Due {deadlineDateTimeString}
                </small>
              </span>
              <span
                className="group flex items-center self-start pt-[5px] cursor-pointer ml-4"
                onClick={() => {
                  setIsStatusReportOpen(true);
                  setRequirement(requirement);
                }}
              >
                <span className="text-sm group-hover:underline">
                  See status report
                </span>
                <span className="flex-shrink-0 flex self-start items-center justify-center text-indigo-600 w-8 h-8 rounded-full bg-gradient-to-b from-indigo-50 to-indigo-100 hover:from-white hover:to-indigo-50 focus:outline-none focus-visible:from-white focus-visible:to-white transition duration-150 ml-2 cursor-pointer">
                  <span className="block font-bold"> -&gt;</span>
                </span>
              </span>
            </div>
            <div className="flex items-end justify-between whitespace-normal">
              <div className="text-indigo-100">
                <p className="mb-2">{requirement.details}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RequirementAdmin;
