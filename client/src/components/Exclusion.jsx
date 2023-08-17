import React from "react";
import { useCustomModal } from "./contexts/CustomModalContext";
import { usePopupModal } from "./contexts/PopupModalContext";
import { useToast } from "./contexts/ToastContext";
import axios from "axios";
import { useData } from "./contexts/DataContext";

import { MdDeleteForever } from "react-icons/md";

const Exclusion = ({ exclusion, refetch, ...props }) => {
  const { setCustomModal } = useCustomModal();
  const { setPopupModal } = usePopupModal();
  const { setToast } = useToast();
  const { data } = useData();

  if (!exclusion) {
    setCustomModal(null);
    setToast({
      message: "Sync required. Please refresh the page.",
      icon: "cross",
      lifetime: 6000,
    });
  }

  console.log("exclusion", exclusion);

  const startDate = new Date(exclusion.start);

  const options = { month: "short", day: "numeric", year: "numeric" };
  const startDateFormatted = startDate.toLocaleDateString("en-US", options);
  let endDateFormatted;
  if (exclusion.end) {
    const endDate = new Date(exclusion.end);
    endDateFormatted = endDate.toLocaleDateString("en-US", options);
  }

  const deleteExclusionHandler = (exclusionId) => {
    axios
      .delete("/api/v1/attendance/exclusions", {
        params: { _id: exclusionId },
      })
      .then((res) => {
        if (res.data.success) {
          setCustomModal(null);
          setToast({ message: res.data.msg, icon: "check", lifetime: 5000 });
          refetch();
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.error(err);
        setToast({ message: "Failed to delete exclusion...", icon: "cross" });
      });
  };

  return (
    <div className="flex flex-col space-y-2  text-gray-900">
      <div className="py-3"> </div>
      <div className="relative group">
        {data &&
        (data.user.role === "admin" || data.user.role === "superadmin") ? (
          <span
            className={`bg-red-100 absolute invisible group-hover:visible top-[0.1rem] right-0 p-1 rounded-full`}
          >
            <MdDeleteForever
              className="w-7 h-7 lg:w-[29px] lg:h-[29px] xl:w-9 xl:h-9 text-red-500 hover:text-red-600"
              onClick={() => {
                setPopupModal({
                  message: "Are you sure you want to delete this exclusion?",
                  variant: "danger",
                  primary: "Delete",
                  handler: () => {
                    deleteExclusionHandler(exclusion._id);
                  },
                });
              }}
            />
          </span>
        ) : (
          <></>
        )}
        <div className="flex flex-col space-y-0">
          <h3 className="my-0 max-w-[28rem]">
            {exclusion.title} ({startDateFormatted}
            {endDateFormatted ? ` - ${endDateFormatted}` : ""})
          </h3>
        </div>
      </div>
    </div>
  );
};

export default Exclusion;
