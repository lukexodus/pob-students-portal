import React, { useEffect, useState } from "react";
import { useData } from "./contexts/DataContext";
import { useToast } from "./contexts/ToastContext";
import AccordionOverviewAttendance from "./AccordionOverviewAttendance";
import { useCustomModal } from "./contexts/CustomModalContext";
import Loading from "./Loading";
import axios from "axios";
import SectionIcon from "./SectionIcon";
import UserCardAttendance from "./UserCardAttendance";
import CircularProgress from "./CircularProgress";
import Tooltip from "./Tooltip";

const OverviewAttendance = () => {
  document.title = `Attendance | Overview`;

  const { data } = useData();
  const { setToast } = useToast();
  const { setCustomModal } = useCustomModal();

  const [isStatusReady, setIsStatusReady] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [totalSchoolDays, setTotalSchoolDays] = useState(null);
  const [finishedSchoolDays, setFinishedSchoolDays] = useState(null);

  const [users, setUsers] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [isGroupDataReady, setIsGroupDataReady] = useState(false);
  const [adviser, setAdviser] = useState(null);
  const [todayRecord, setTodayRecord] = useState(null);
  const [todayIsSchoolDay, setTodayIsSchoolDay] = useState(false);

  const [isInstructionsExpanded, setIsInstructionsExpanded] = useState(false);

  useEffect(() => {
    axios
      .get("/api/v1/attendance/status")
      .then((res) => {
        if (res.data.success) {
          setIsInitialized(res.data.isInitialized);
          setTotalSchoolDays(res.data.totalSchoolDays);
          setFinishedSchoolDays(res.data.finishedSchoolDays);
          setTodayIsSchoolDay(res.data.todayIsSchoolDay);
          setTodayRecord(res.data.todayRecord);
          setIsStatusReady(true);
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Failed to fetch attendance status");
        console.error(err);
        setToast({ message: "An error occured", icon: "cross" });
      });
  }, []);

  let sectionGroups;

  if (data.user.role === "admin" && !data.user.nonTeaching) {
    sectionGroups = Object.keys(data.user.subjectClasses).map((section, i) => {
      return { type: "section", section, i };
    });
    if (
      data.user.adviseeSection &&
      !sectionGroups.find(
        (sectionObj) => sectionObj.section === data.user.adviseeSection
      )
    ) {
      sectionGroups.unshift({ type: "section", section: adviseeSection });
    }
  }

  if (data.user.role === "superadmin") {
    sectionGroups = data.map.sections.map((sectionObj, i) => {
      return { type: "section", section: sectionObj.value, i };
    });
  }

  useEffect(() => {
    if (data.user.role === "student") {
      axios
        .get("/api/v1/attendance/overview", {
          params: {
            type: "section",
            section: data.user.section,
          },
        })
        .then((res) => {
          if (res.data.success) {
            setUsers(res.data.users);
            setAttendanceRecords(res.data.attendanceRecords);
            setAdviser(res.data?.adviser);
            setIsGroupDataReady(true);
          } else {
            setToast({
              message: "Failed to fetch overview data",
              icon: "cross",
            });
          }
        })
        .catch((err) => {
          console.log("(Fetch overview data) An error occured.");
          setToast({
            message: "An error occured...",
            icon: "cross",
          });
          console.error(err);
        });
    }
  }, []);

  const gridStyle =
    "grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4";

  return (
    <div className="w-full">
      {isStatusReady ? (
        <>
          {isInitialized ? (
            <>
              <div className="flex flex-col space-y-8 xl:space-y-0 xl:space-x-8 xl:flex-row xl:items-center mb-8">
                <div
                  className="flex flex-col space-y-3 border-indigo-300 border-opacity-50 border-2 p-4 md:p-6 xl:p-7 shadow-lg rounded-lg max-w-lg w-full h-full text-sm mx-auto"
                  id="instructions"
                >
                  <label
                    htmlFor="fileInput"
                    className="flex items-center justify-between"
                  >
                    <h3 className="my-0">Instructions</h3>
                  </label>
                  <div className="py-1">
                    <hr className="opacity-40" />
                  </div>
                  <div className="flex items-center justify-between w-full">
                    <img
                      src={`/user/qrcodes/${data.user._id}.svg`}
                      className="bg-white w-16 h-16 mr-3"
                      onClick={() =>
                        setCustomModal(
                          <div className="w-full flex flex-col items-center justify-center">
                            <img
                              src={`/user/qrcodes/${data.user._id}.svg`}
                              className="bg-white w-72 h-72"
                            />
                            <span className="text-black">
                              {data.user.firstName} {data.user.lastName}
                            </span>
                          </div>
                        )
                      }
                    />
                    <div className="max-w-sm ml-2">
                      Show this QR Code to the scanner for your attendance to be
                      recorded.
                    </div>
                  </div>
                  <span
                    className={`${
                      isInstructionsExpanded ? "hidden" : ""
                    } text-center font-light hover:underline text-xs`}
                    onClick={() => setIsInstructionsExpanded(true)}
                  >
                    Show more
                  </span>
                  <div
                    className={`${isInstructionsExpanded ? "" : "hidden"} pt-2`}
                  >
                    <ul className="list-disc list-inside flex flex-col space-y-1 text-justify">
                      <li>Ask from any admin user to scan your QR code.</li>
                      {data.user.role !== "student" ? (
                        <li>
                          Scanning these QR codes through other apps doesn't
                          work. Scan only using this website.
                        </li>
                      ) : (
                        <></>
                      )}
                      <li>
                        If your QR code is scanned multiple times a day, your
                        recorded time will be overridden with the time of the
                        last scan.
                      </li>
                      <li>
                        Users' attendance records can be viewed by clicking
                        their name in the 'Overview' section, but only admin
                        users can manually edit them.
                      </li>
                    </ul>
                    <div
                      className="hover:underline font-light mt-3 text-xs text-center w-full"
                      onClick={() => setIsInstructionsExpanded(false)}
                    >
                      Show less
                    </div>
                  </div>
                </div>
                <div className="flex space-x-2 xl:space-x-0 xl:flex-col justify-center xl:items-center w-full mb-7 xl:mb-0">
                  <div className="xl:mb-4">
                    {todayIsSchoolDay ? (
                      todayRecord.title === "present" ? (
                        <img src="/Target.svg" className={`w-20 xl:w-32`} />
                      ) : (
                        <img src="/AlarmClock.svg" className={`w-20 xl:w-32`} />
                      )
                    ) : (
                      <img src="/Leisure.svg" className={`w-20 xl:w-32`} />
                    )}
                  </div>
                  <div className="xl:text-center flex flex-col items-start xl:items-center justify-center">
                    <h2 className="">
                      {todayIsSchoolDay ? (
                        <>
                          You are{" "}
                          <mark className="px-2 text-white bg-sky-500 rounded dark:bg-sky-400">
                            {todayRecord.title}
                          </mark>{" "}
                          today!
                        </>
                      ) : (
                        <>
                          There are{" "}
                          <mark className="px-2 text-white bg-sky-500 rounded dark:bg-sky-400">
                            no classes
                          </mark>{" "}
                          for today!
                        </>
                      )}
                    </h2>
                    {todayIsSchoolDay ? (
                      todayRecord.title === "present" ? (
                        <h4 className="my-1 xl:my-3">
                          You arrived at {todayRecord.time}
                        </h4>
                      ) : (
                        ""
                      )
                    ) : (
                      ""
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center justify-between">
                  <h2 className="my-0 py-0">OVERVIEW</h2>
                  <Tooltip
                    message={
                      <>
                        Finished school days
                        <br />/ Total school days
                      </>
                    }
                    children={
                      <span className="flex items-center space-x-2">
                        <span className="font-mono text-xl">
                          {finishedSchoolDays}/{totalSchoolDays}
                        </span>
                        <CircularProgress
                          min={0}
                          max={totalSchoolDays}
                          value={finishedSchoolDays}
                          radiusParam={46}
                          strokeParam={4}
                          normRadiusParam={8}
                        />
                      </span>
                    }
                  />
                </div>
                <div className="py-5">
                  <hr className="opacity-40" />
                </div>
              </div>
              {data.user.role === "student" ? (
                <>
                  {isGroupDataReady ? (
                    <div className="w-full">
                      <h3
                        className={`my-0 bg-indigo-500 font-medium text-left text-white text-2xl p-4 rounded-t-xl flex space-x-2 items-center`}
                      >
                        <span className="text-sm font-light flex space-x-2 items-center">
                          <SectionIcon
                            alpha2={
                              data.map.sections.find(
                                (obj) => obj.value === data.user.section
                              ).alpha2
                            }
                            className="text-[0.75rem] h-7 w-7 text-white bg-gradient-to-t  from-blue-400 to-purple-400"
                          />
                        </span>
                        <span className="text-2xl font-light">
                          {" "}
                          {
                            data.map.sections.find(
                              (obj) => obj.value === data.user.section
                            ).name
                          }
                        </span>
                      </h3>
                      <div
                        className={`bg-indigo-500 p-5 border-t border-gray-200 border-opacity-40 rounded-b-xl`}
                      >
                        <div className="flex flex-col space-y-7">
                          {users.length === 0 ? (
                            <>There are no users in this group.</>
                          ) : (
                            <>
                              <>
                                {adviser ? (
                                  <div className="flex flex-col space-y-3">
                                    <h4 className="my-1 font-semibold">
                                      Adviser
                                    </h4>
                                    <div className={gridStyle}>
                                      <UserCardAttendance
                                        user={adviser}
                                        attendanceRecords={attendanceRecords}
                                        i={1}
                                      />
                                    </div>
                                  </div>
                                ) : (
                                  <></>
                                )}

                                <div className="flex flex-col space-y-3">
                                  <h4 className="my-1 font-semibold">
                                    Students
                                  </h4>
                                  <div className={gridStyle}>
                                    {users.map((user, i) => (
                                      <UserCardAttendance
                                        user={user}
                                        attendanceRecords={attendanceRecords}
                                        i={i}
                                      />
                                    ))}
                                  </div>
                                </div>
                              </>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <Loading />
                  )}
                </>
              ) : (
                <></>
              )}
              {data.user.role === "admin" || data.user.role === "superadmin" ? (
                <>
                  <div className="flex items-start justify-center flex-col space-y-10 xl:grid xl:grid-cols-2 xl:space-y-0 xl:gap-7 w-full">
                    {!data.user.nonTeaching ||
                    data.user.role === "superadmin" ? (
                      <div className="w-full flex flex-col space-y-6">
                        <h2>Sections</h2>
                        <AccordionOverviewAttendance groups={sectionGroups} />
                      </div>
                    ) : (
                      <></>
                    )}

                    <div className="w-full flex flex-col space-y-6">
                      <h2>Staff</h2>
                      <AccordionOverviewAttendance
                        groups={[
                          { type: "teaching" },
                          { type: "nonTeaching" },
                          { type: "superadmin" },
                        ]}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <></>
              )}
            </>
          ) : (
            <>Attendance has not been yet set to be tracked...</>
          )}
        </>
      ) : (
        <Loading />
      )}
    </div>
  );
};

export default OverviewAttendance;
