import React, { useState, useEffect } from "react";
import useUpdateEffect from "./hooks/useUpdateEffect";
import Loading from "./Loading";
import { useToast } from "./contexts/ToastContext";
import { useData } from "./contexts/DataContext";
import { BsFillCalendarCheckFill } from "react-icons/bs";

const Attendance = () => {
  document.title = `Attendance`;
  const { setToast } = useToast();
  const { data } = useData();
  const [isLocalDataReady, setIsLocalDataReady] = useState(false);

  useUpdateEffect(() => {
    if (data) {
      setIsLocalDataReady(true);
    }
  }, [data]);

  return (
    <>
      {isLocalDataReady ? (
        <div className="flex flex-col space-y-4">
          <h1 className="flex space-x-3 md:space-x-5">
            <span className="my-0 py-0">
              <BsFillCalendarCheckFill />
            </span>
            <span>Attendance</span>
          </h1>
        </div>
      ) : (
        <Loading />
      )}
    </>
  );
};

export default Attendance;
