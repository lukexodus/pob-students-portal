import React, { useEffect, useState } from "react";
import SectionIcon from "./SectionIcon";
import Avatar from "./Avatar";
import { useData } from "./contexts/DataContext";
import useUpdateEffect from "./hooks/useUpdateEffect";
import { FaChalkboardTeacher } from "react-icons/fa";
import Loading from "./Loading";

const AccordionReed = ({ section, i, isLast, ...props }) => {
  const { data } = useData();
  const [isOpen, setIsOpen] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [sectionData, setSectionData] = useState(null);
  const [isSectionDataReady, setIsSectionDataReady] = useState(false);

  useUpdateEffect(() => {
    // axios
    //     .get("/api/v1/section", {
    //       params: {
    //         section: section.section,
    //       },
    //     })
    //     .then((res) => {
    //       if (res.data.success) {
    //         sectionData(
    //           res.data.section
    //         );
    //         isSectionDataReady(true);
    //       } else {
    //         setToast({
    //           message: "Failed to fetch section data",
    //           icon: "cross",
    //         });
    //       }
    //     })
    //     .catch((err) => {
    //       console.log("(Fetch section data) An error occured.");
    //       setToast({
    //         message: "Failed to fetch section data",
    //         icon: "cross",
    //       });
    //       console.error(err);
    //     });
  }, [isInitialized]);

  return (
    <div className={`w-full ${props.className}`}>
      <h3
        className={`my-0 focus:ring-4 focus:ring-gray-200 bg-indigo-500 hover:bg-indigo-400 font-medium text-left text-white text-2xl p-4 ${
          !isLast ? props.corners : isOpen ? "" : props.corners
        }`}
      >
        <button
          type="button"
          className={`flex items-center justify-between w-full ${
            !isLast ? props.corners : isOpen ? "" : props.corners
          }`}
          onClick={() => {
            setIsOpen((prev) => !prev);
            setIsInitialized(true);
          }}
        >
          <span className="flex  items-center justify-between w-full  ">
            <span className="text-sm font-light flex space-x-2 items-center">
              <SectionIcon
                alpha2={
                  data.map.sections.find((obj) => obj.value === section.section)
                    .alpha2
                }
                className="text-[0.75rem] h-7 w-7 text-white bg-gradient-to-t  from-blue-400 to-purple-400"
              />
              <span className="text-2xl">
                {
                  data.map.sections.find((obj) => obj.value === section.section)
                    .name
                }
              </span>
            </span>

            {section.adviser ? (
              <>
                <span className="text-sm font-light flex space-x-2 items-center mr-3">
                  <span>
                    <FaChalkboardTeacher />
                  </span>
                  <span className="">
                    {section.adviser.firstName} {section.adviser.lastName}
                  </span>
                </span>
              </>
            ) : (
              ""
            )}
          </span>
          <svg
            className={`w-6 h-6 shrink-0 ${
              isOpen ? "transform rotate-180" : ""
            }`}
            fill="currentColor"
            viewBox="0 0 20 20"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
              clipRule="evenodd"
            ></path>
          </svg>
        </button>
      </h3>
      <div
        className={`${isOpen ? "" : "hidden"} bg-indigo-500 ${
          isLast && isOpen ? props.corners : ""
        }`}
      >
        <div className="p-5 border-t border-gray-200 border-opacity-40"></div>
      </div>
    </div>
  );
};

export default AccordionReed;
