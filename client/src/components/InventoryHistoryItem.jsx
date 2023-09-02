import React, { useState } from "react";
import { idToReadable } from "../utils/utils";
import { RiUserReceivedFill } from "react-icons/ri";
import {
  MdOutlineCancelScheduleSend,
  MdOutlineAdd,
  MdRemoveCircle,
} from "react-icons/md";
import { GiReturnArrow } from "react-icons/gi";
import { HiBadgeCheck, HiOutlineBan } from "react-icons/hi";
import { useToast } from "./contexts/ToastContext";
import { useData } from "./contexts/DataContext";
import axios from "axios";
import { jsPDF } from "jspdf";

import { formatDateToYYYYMMDD } from "../utils/utils";

const icons = [
  { value: "borrow", icon: <RiUserReceivedFill /> },
  { value: "borrowAdd", icon: <RiUserReceivedFill /> },
  { value: "cancel", icon: <MdOutlineCancelScheduleSend /> },
  { value: "cancelAdd", icon: <MdOutlineCancelScheduleSend /> },
  { value: "return", icon: <GiReturnArrow /> },
  { value: "add", icon: <MdOutlineAdd /> },
  { value: "remove", icon: <MdRemoveCircle /> },
  { value: "approve", icon: <HiBadgeCheck /> },
  { value: "approveAdd", icon: <HiBadgeCheck /> },
  { value: "reject", icon: <HiOutlineBan /> },
  { value: "rejectAdd", icon: <HiOutlineBan /> },
];

const InventoryHistoryItem = ({ historyRecord, bgColor, ...props }) => {
  const {
    mode,
    borrowingUser,
    managingUser,
    item,
    user,
    date,
    _id,
    itemsToBorrowNum,
    dueDate,
    dateBorrowed,
    previouslyBorrowedNum
  } = historyRecord;

  const { setToast } = useToast();
  const { data } = useData();

  const [isDownloading, setIsDownloading] = useState(false);

  const historyDate = new Date(date);

  const options = {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hour12: true,
  };
  const optionsWithoutTime = {
    year: "numeric",
    month: "short",
    day: "numeric",
  };

  const formattedDate = historyDate.toLocaleString("en-US", options);

  let message;
  switch (mode) {
    case "borrow":
      message = (
        <>
          <a
            href={`/dashboard/user/${borrowingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {borrowingUser.firstName} {borrowingUser.lastName}
          </a>{" "}
          requested to borrow {itemsToBorrowNum}{" "}
          <a
            href={`/dashboard/inventory/${item._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {item.item}
          </a>
        </>
      );
      break;

    case "borrowAdd":
      message = (
        <>
          <a
            href={`/dashboard/user/${borrowingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {borrowingUser.firstName} {borrowingUser.lastName}
          </a>{" "}
          requested to borrow additional {itemsToBorrowNum}{" "}
          <a
            href={`/dashboard/inventory/${item._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {item.item}
          </a>
        </>
      );
      break;

    case "cancel":
      message = (
        <>
          <a
            href={`/dashboard/user/${borrowingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {borrowingUser.firstName} {borrowingUser.lastName}
          </a>{" "}
          canceled the request to borrow {itemsToBorrowNum}{" "}
          <a
            href={`/dashboard/inventory/${item._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {item.item}
          </a>
        </>
      );
      break;

    case "cancelAdd":
      message = (
        <>
          <a
            href={`/dashboard/user/${borrowingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {borrowingUser.firstName} {borrowingUser.lastName}
          </a>{" "}
          canceled the request to borrow additional {itemsToBorrowNum}{" "}
          <a
            href={`/dashboard/inventory/${item._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {item.item}
          </a>
        </>
      );
      break;

    case "return":
      message = (
        <>
          <a
            href={`/dashboard/user/${borrowingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {borrowingUser.firstName} {borrowingUser.lastName}
          </a>{" "}
          returned {itemsToBorrowNum}{" "}
          <a
            href={`/dashboard/inventory/${item._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {item.item}
          </a>
        </>
      );
      break;

    case "add":
      message = (
        <>
          <a
            href={`/dashboard/user/${user._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {user.firstName} {user.lastName}
          </a>{" "}
          added the item '
          <a
            href={`/dashboard/inventory/${item._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {item.item}
          </a>
          '
        </>
      );
      break;

    case "remove":
      message = (
        <>
          <a
            href={`/dashboard/user/${user._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {user.firstName} {user.lastName}
          </a>{" "}
          removed the item '
          <a
            href={`/dashboard/inventory/${item._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {item.item}
          </a>
          '
        </>
      );
      break;

    case "approve":
      message = (
        <>
          <a
            href={`/dashboard/user/${managingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {managingUser.firstName} {managingUser.lastName}
          </a>{" "}
          approved{" "}
          <a
            href={`/dashboard/user/${borrowingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {borrowingUser.firstName} {borrowingUser.lastName}
          </a>
          's request to borrow {itemsToBorrowNum}{" "}
          <a
            href={`/dashboard/inventory/${item._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {item.item}
          </a>
        </>
      );
      break;

    case "approveAdd":
      message = (
        <>
          <a
            href={`/dashboard/user/${managingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {managingUser.firstName} {managingUser.lastName}
          </a>{" "}
          approved{" "}
          <a
            href={`/dashboard/user/${borrowingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {borrowingUser.firstName} {borrowingUser.lastName}
          </a>
          's request to borrow additional {itemsToBorrowNum}{" "}
          <a
            href={`/dashboard/inventory/${item._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {item.item}
          </a>
        </>
      );
      break;

    case "reject":
      message = (
        <>
          <a
            href={`/dashboard/user/${managingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {managingUser.firstName} {managingUser.lastName}
          </a>{" "}
          rejected{" "}
          <a
            href={`/dashboard/user/${borrowingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {borrowingUser.firstName} {borrowingUser.lastName}
          </a>
          's request to borrow {itemsToBorrowNum}{" "}
          <a
            href={`/dashboard/inventory/${item._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {item.item}
          </a>
        </>
      );
      break;

    case "rejectAdd":
      message = (
        <>
          <a
            href={`/dashboard/user/${managingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {managingUser.firstName} {managingUser.lastName}
          </a>{" "}
          rejected{" "}
          <a
            href={`/dashboard/user/${borrowingUser._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {borrowingUser.firstName} {borrowingUser.lastName}
          </a>
          's request to borrow additional {itemsToBorrowNum}{" "}
          <a
            href={`/dashboard/inventory/${item._id}`}
            target="_blank"
            className={`hover:underline ${
              bgColor && bgColor === "white" ? "text-blue-700" : "text-blue-200"
            }`}
          >
            {item.item}
          </a>
        </>
      );
      break;

    default:
      message = "...";
  }

  function getImgFromUrl(logoURL, callback) {
    var img = new Image();
    img.src = logoURL;
    img.onload = function () {
      callback(img);
    };
  }

  function generatePDF({ personInCharge, schoolYear }) {
    let doc = new jsPDF();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text(105, 13.5, "Republic of the Philippines", { align: "center" });
    doc.text(105, 17.2, "CITY OF BATAC NATIONAL HIGH SCHOOL POBLACION", {
      align: "center",
    });
    doc.text(105, 20.8, "Ilocos Norte", { align: "center" });
    doc.text(
      105,
      25.4,
      ["approve", "approveAdd"].includes(mode)
        ? "BORROW REQUEST APPROVAL RECEIPT"
        : mode === "return"
        ? "EQUIPMENT RETURN RECEIPT"
        : "",
      { align: "center" }
    );

    doc.setFont("helvetica", "normal");
    doc.text(10.1, 34.2, formatDateToYYYYMMDD(new Date(date)), {
      align: "left",
    });
    doc.text(10.1, 38.4, `Academic Year: ${schoolYear.substr(2, 9)}`, {
      align: "left",
    });

    const linesYOffset = -1.7;
    const linesXOffset = 0;
    const verticalSpaceOffset = 4.35

    doc.setLineWidth(0.35);

    // Horizontal lines
    doc.line(
      6.5 + linesXOffset,
      42.5 + linesYOffset,
      203.4 + linesXOffset,
      42.5 + linesYOffset
    );
    doc.line(
      6.5 + linesXOffset,
      92.4 + linesYOffset + verticalSpaceOffset,
      151.8 + linesXOffset,
      92.4 + linesYOffset + verticalSpaceOffset
    );
    doc.line(
      6.5 + linesXOffset,
      112.4 + linesYOffset + verticalSpaceOffset,
      203.4 + linesXOffset,
      112.4 + linesYOffset + verticalSpaceOffset
    );
    doc.line(
      6.5 + linesXOffset,
      199.5 + linesYOffset + verticalSpaceOffset,
      203.4 + linesXOffset,
      199.5 + linesYOffset + verticalSpaceOffset
    );

    // Vertical lines
    doc.line(
      6.7 + linesXOffset,
      42.5 + linesYOffset,
      6.7 + linesXOffset,
      199.65 + linesYOffset + verticalSpaceOffset
    );
    doc.line(
      95.15 + linesXOffset,
      112.35 + linesYOffset + verticalSpaceOffset,
      95.15 + linesXOffset,
      199.65 + linesYOffset + verticalSpaceOffset
    );
    doc.line(
      151.65 + linesXOffset,
      42.5 + linesYOffset,
      151.65 + linesXOffset,
      112.6 + linesYOffset + verticalSpaceOffset
    );
    doc.line(
      203.2 + linesXOffset,
      42.5 + linesYOffset,
      203.2 + linesXOffset,
      199.65 + linesYOffset + verticalSpaceOffset
    );

    // Signature lines
    doc.line(
      17.95 + linesXOffset,
      221.9 + linesYOffset + verticalSpaceOffset,
      74.9 + linesXOffset,
      221.9 + linesYOffset + verticalSpaceOffset
    );
    doc.line(
      135.9 + linesXOffset,
      221.9 + linesYOffset + verticalSpaceOffset,
      192.9 + linesXOffset,
      221.9 + linesYOffset + verticalSpaceOffset
    );

    doc.text(32.6, 224 + verticalSpaceOffset, "Borrower's Signature", {
      align: "left",
    });
    doc.text(150.45, 224 + verticalSpaceOffset, "Approver's Signature", {
      align: "left",
    });

    doc.setFont("helvetica", "bold");
    doc.text(9.9, 46.05, "Transaction Details", {
      align: "left",
    });

    let transactionDetailsFields = [
      [
        "Borrower's Name: ",
        `${borrowingUser.lastName}, ${borrowingUser.firstName}`,
      ],
    ];
    if (borrowingUser.lrn) {
      transactionDetailsFields.push(["Borrower's ID/LRN: ", borrowingUser.lrn]);
    }
    transactionDetailsFields.push(["Borrower's Email: ", borrowingUser.email]);
    if (borrowingUser.section) {
      transactionDetailsFields.push([
        "Borrower's Section: ",
        data.map.sections.find((_) => _.value === borrowingUser.section).name,
      ]);
    }
    const dateDate = new Date(date)
    const dateOfBorrowing = new Date(dateBorrowed)
    const dueDateDate = new Date(dueDate);
    transactionDetailsFields.push(["Date of Borrowing: ", dateOfBorrowing.toLocaleString("en-US", options)])
    if (mode === "return") {
      transactionDetailsFields.push(["Date of Returning: ", date.toLocaleString("en-US", options)])
    }
    transactionDetailsFields = transactionDetailsFields.concat([
      ["Equipment Borrowed: ", item.item],
      ["No. of Items Requested: ", ["approve", "approveAdd"].includes(mode) ? itemsToBorrowNum : `${itemsToBorrowNum}/${previouslyBorrowedNum}`],
      ["Borrowing Period: ", `${dateOfBorrowing.toLocaleString("en-US", optionsWithoutTime)} - ${dueDateDate.toLocaleString("en-US", optionsWithoutTime)}`],
      [
        "Equipment Due Date: ",
        dueDateDate.toLocaleString("en-US", optionsWithoutTime),
      ],
    ]);
    doc.setFont("helvetica", "normal");
    let transactionFieldsInitialY = 52.4;
    let transactionFieldsY = transactionFieldsInitialY;
    for (const field of transactionDetailsFields) {
      console.log("field", field)
      doc.text(9.9, transactionFieldsY, field[0], {
        align: "left",
      });
      doc.text(43.45, transactionFieldsY, String(field[1]), {
        align: "left",
      });
      transactionFieldsY += 4.25;
    }

    doc.setFont("helvetica", "bold");
    const approvalOrConfirmation = ["approve", "aprpoveAdd"].includes(mode) ? 'Approval' : mode === "return" ? 'Confirmation' : new Error('mode invalid')
    const approvalOrConfirmation2 = ["approve", "aprpoveAdd"].includes(mode) ? 'Approved' : mode === "return" ? 'Confirmed' : new Error('mode invalid')
    doc.text(9.9, 100.25, `${approvalOrConfirmation} Details`, {
      align: "left",
    });
    doc.setFont("helvetica", "normal");
    let approvalFieldsInitialY = 106.6;
    let approvalFieldsY = approvalFieldsInitialY;

    const approvalDetailsFields =[[`${approvalOrConfirmation2} by: `, `${managingUser.firstName} ${managingUser.lastName}`], [`Date of ${approvalOrConfirmation}: `, dateDate.toLocaleString("en-US", options)]]

    for (const field of approvalDetailsFields) {
      console.log("field", field)
      doc.text(9.9, approvalFieldsY, field[0], {
        align: "left",
      });
      doc.text(43.45, approvalFieldsY, String(field[1]), {
        align: "left",
      });
      approvalFieldsY += 4.25;
    }

    const fileBlob = doc.output("blob");

    const url = URL.createObjectURL(fileBlob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `${["approve", "approveAdd"].includes(mode)
    ? "BORROW REQUEST APPROVAL RECEIPT"
    : mode === "return"
    ? "EQUIPMENT RETURN RECEIPT"
    : ""} ${idToReadable(
      historyRecord._id
    )}.xlsx`;
    document.body.appendChild(link);
    link.click();

    URL.revokeObjectURL(url);
  }

  function fetchInfo(_id) {
    setIsDownloading(true);
    setToast({ message: "Downloading receipt..." });

    axios
      .get("/api/v1/inventory/item", { params: { _id: _id } })
      .then((res) => {
        if (res.data.success) {
          console.log("res.data", res.data);
          generatePDF({
            personInCharge: res.data.personInCharge,
            schoolYear: res.data.schoolYear,
          });
          setToast(null);
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Error fetching item data");
        console.error(err);
        setToast({ message: "An error occured", icon: "cross" });
      })
      .finally(() => {
        setIsDownloading(false);
      });
  }

  return (
    <div className="flex space-x-2 items-center w-full">
      <span className="flex-none">
        {icons.find((iconObj) => iconObj.value === mode).icon}
      </span>
      <span className="flex-auto text-sm font-light lg:text-base ">
        {message}
        {["approve", "approveAdd", "return"].includes(mode) ? (
          <>
            {" | "}
            <span
              className={`underline hover:cursor-pointer ${
                bgColor && bgColor === "white"
                  ? "text-blue-700"
                  : "text-blue-200"
              } ${isDownloading ? "pointer-events-none opacity-60" : ""}`}
              onClick={() => {
                setToast({ message: "Downloading receipt..." });
                console.log("Downloading receipt...");
                fetchInfo(historyRecord.item._id);
              }}
            >
              Download Receipt
            </span>
          </>
        ) : (
          ""
        )}
      </span>
      <span className="text-xs font-extralight flex-none">{formattedDate}</span>
    </div>
  );
};

export default InventoryHistoryItem;
