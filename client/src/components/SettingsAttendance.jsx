import React, { useState, useEffect, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import axios from "axios";
import { useCustomModal } from "./contexts/CustomModalContext";
import Tooltip from "./Tooltip";
import { useData } from "./contexts/DataContext";
import ExcludeDay from "./ExcludeDay";
import Exclusion from "./Exclusion";

import { BsCalendar2RangeFill, BsCalendarMinusFill } from "react-icons/bs";
import { MdOutlineRemove } from "react-icons/md";

const SettingsAttendance = () => {
  const calendarRef = useRef(null);
  const { setCustomModal } = useCustomModal();
  const { data } = useData();

  const [exclusions, setExclusions] = useState([]);

  const [fromDay, setFromDay] = useState("");
  const [toDay, setToDay] = useState("");

  const onExclusionAdded = (exclusionObj) => {
    if (calendarRef.current) {
      let calendar = calendarRef.current.getApi();
      calendar.addEvent(exclusionObj);
    }
  };

  const handleDatesSet = (interval) => {
    axios
      .get("/api/v1/attendance/exclusions", {
        params: {
          start: new Date(interval.start).toISOString(),
          end: new Date(interval.end).toISOString(),
        },
      })
      .then((res) => {
        if (res.data.success) {
          setExclusions(res.data.exclusions);
          console.log(res.data.exclusions);
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Failed to fetch exclusions");
        console.error(err);
      });
  };

  const refetch = () => {
    if (calendarRef.current) {
      calendarRef.current.getApi().refetchExclusions();
    }
  };

  const handleExclusionClick = (info) => {
    console.log("info.event.title", info.event.title);
    const exclusion = exclusions.find(
      (exclusionObj) => exclusionObj.title === info.event.title
    );
    console.log("exclusion", exclusion);
    setCustomModal(<Exclusion exclusion={exclusion} refetch={refetch} />);
  };

  return (
    <div className="flex flex-col space-y-16">
      <div className="flex flex-col space-y-5">
        <h2 className="flex items-center ">
          <span className="mr-3">
            <BsCalendar2RangeFill />
          </span>
          <span className="mr-1">Range</span>
          <Tooltip
            message="Select the duration within which attendance is tracked."
            className="font-light"
          />
        </h2>
        <div className="flex flex-wrap justify-between max-w-sm  ">
          <div className="flex flex-col space-y-2 mr-10 mb-3">
            <span className="flex space-x-1 items-center justify-between">
              <title>From </title>
              <Tooltip
                message={
                  <>
                    Ex.
                    <br />
                    The first day of classes
                  </>
                }
                className="font-light"
              />
            </span>
            <input
              id="fromDay"
              name="fromDay"
              type="date"
              onChange={(exclusion) => {
                setFromDay(exclusion.target.value);
              }}
              value={fromDay}
              className="transition ease-in-out duration-300 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block max-w-[7rem] p-[0.625rem]"
            />
          </div>
          <div className="flex flex-col space-y-1">
            <span className="flex space-x-1 items-center justify-between">
              <title>To </title>
              <Tooltip
                message={
                  <>
                    Ex.
                    <br />
                    The day before the closing day
                  </>
                }
                className="font-light"
              />
            </span>
            <input
              id="toDay"
              name="toDay"
              type="date"
              onChange={(exclusion) => {
                setToDay(exclusion.target.value);
              }}
              value={toDay}
              className="transition ease-in-out duration-300 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block max-w-[7rem] p-[0.625rem]"
            />
          </div>
        </div>
      </div>
      <div className="flex flex-col space-y-3">
        <div className="flex items-center justify-between">
          <h2 className=" flex items-center">
            <span className="mr-3">
              <BsCalendarMinusFill />
            </span>
            <span className="mr-1">Blacklist</span>
            <Tooltip
              message="Select which days are excluded in the tracking of attendance (Suspended classes, holidays, etc.). Attendance will not be tracked during Saturdays and Sundays so you don't have to blacklist them. "
              className="font-light"
            />
          </h2>
          {(data.user.role === "admin" && !data.user.nonTeaching) ||
          data.user.role === "superadmin" ? (
            <span
              className="flex items-center hover:underline"
              onClick={() => {
                setCustomModal(
                  <ExcludeDay onExclusionAdded={onExclusionAdded} />
                );
              }}
            >
              <MdOutlineRemove size={20} />
              <h5 className="my-0">Exclude Day</h5>
            </span>
          ) : (
            <></>
          )}
        </div>
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          events={exclusions}
          datesSet={(interval) => handleDatesSet(interval)}
          eventClick={handleExclusionClick}
        />
      </div>
    </div>
  );
};

export default SettingsAttendance;
