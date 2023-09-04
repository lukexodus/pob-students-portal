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

import { Canvg, presets } from "canvg";

const preset = presets.offscreen();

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
    previouslyBorrowedNum,
    remarks,
    schoolYear,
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

  async function toPng(data) {
    const { width, height, svg } = data;
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d");
    const v = await Canvg.from(ctx, svg, preset);

    await v.render();

    const blob = await canvas.convertToBlob();
    const pngUrl = URL.createObjectURL(blob);

    return pngUrl;
  }

  function getImgFromUrl(url, callback) {
    let img = new Image();
    img.src = url;
    img.onload = function () {
      callback(img);
    };
    img.onError = function () {
      console.error("Cannot load img", url);
      setToast({
        message: "An error occured. Download failed.",
        icon: "cross",
      });
    };
  }

  async function getSvgImgFromUrl(url, callback) {
    let img = new Image();
    img.src = await toPng({ width: 600, height: 600, svg: url });
    img.onload = function () {
      callback(img);
    };
    img.onError = function () {
      console.error("Cannot load img", url);
      setToast({
        message: "An error occured. Download failed.",
        icon: "cross",
      });
      setIsDownloading(false);
    };
  }

  async function startGeneration({ personInCharge }) {
    await getSvgImgFromUrl(`/qrcodes/${item._id}.svg`, (qrCodeImg) =>
      generatePDF({ personInCharge, qrCodeImg })
    );
  }

  function generatePDF({ personInCharge, qrCodeImg }) {
    let doc = new jsPDF();

    const lineHeight = 4.25;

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
    const verticalSpaceOffset = 4.35;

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
    doc.text(
      150.45,
      224 + verticalSpaceOffset,
      ["approve", "approveAdd"].includes(mode)
        ? "Approver's Signature"
        : mode === "return"
        ? "Confirmer's Signature"
        : new Error(""),
      {
        align: "left",
      }
    );

    doc.setFont("helvetica", "bold");
    doc.text(9.9, 46.05, "Transaction Details:", {
      align: "left",
    });

    const charLimitNum1 = 38;

    const borrowingUserFullname = `${borrowingUser.lastName}, ${borrowingUser.firstName}`;

    let transactionDetailsFields = [
      [
        "Borrower's Name: ",
        borrowingUser.firstName.length + borrowingUser.lastName.length >
        charLimitNum1 - 2
          ? borrowingUserFullname.substr(0, charLimitNum1) + "..."
          : `${borrowingUser.lastName}, ${borrowingUser.firstName}`,
      ],
    ];
    if (borrowingUser.lrn) {
      transactionDetailsFields.push(["Borrower's ID/LRN: ", borrowingUser.lrn]);
    }
    transactionDetailsFields.push([
      "Borrower's Email: ",
      borrowingUser.email.length > charLimitNum1
        ? borrowingUser.email.substr(0, charLimitNum1) + "..."
        : borrowingUser.email,
    ]);
    if (borrowingUser.section) {
      transactionDetailsFields.push([
        "Borrower's Section: ",
        data.map.sections.find((_) => _.value === borrowingUser.section).name,
      ]);
    }
    const dateDate = new Date(date);
    const dateOfBorrowing = new Date(dateBorrowed);
    const dueDateDate = new Date(dueDate);
    transactionDetailsFields.push([
      "Date of Borrowing: ",
      dateOfBorrowing.toLocaleString("en-US", options),
    ]);
    if (mode === "return") {
      transactionDetailsFields.push([
        "Date of Returning: ",
        dateDate.toLocaleString("en-US", options),
      ]);
    }
    transactionDetailsFields = transactionDetailsFields.concat([
      [
        "Equipment Borrowed: ",
        item.item.length > charLimitNum1
          ? item.item.substr(0, charLimitNum1) + "..."
          : item.item,
      ],
      [
        ["approve", "approveAdd"].includes(mode)
          ? "No. of Items Requested: "
          : mode === "return"
          ? "No. of Items Returned"
          : new Error("mode inalivd"),
        ["approve", "approveAdd"].includes(mode)
          ? itemsToBorrowNum
          : mode === "return"
          ? `${itemsToBorrowNum}/${previouslyBorrowedNum}  (Returned / Previously Borrowed)`
          : new Error("mode inalivd"),
      ],
      [
        "Borrowing Period: ",
        `${dateOfBorrowing.toLocaleString(
          "en-US",
          optionsWithoutTime
        )} - ${dueDateDate.toLocaleString("en-US", optionsWithoutTime)}`,
      ],
      [
        "Equipment Due Date: ",
        dueDateDate.toLocaleString("en-US", optionsWithoutTime),
      ],
    ]);
    doc.setFont("helvetica", "normal");
    let transactionFieldsInitialY = 52.4;
    let transactionFieldsY = transactionFieldsInitialY;
    for (const field of transactionDetailsFields) {
      doc.text(9.9, transactionFieldsY, field[0], {
        align: "left",
      });
      doc.text(43.45, transactionFieldsY, String(field[1]), {
        align: "left",
      });
      transactionFieldsY += lineHeight;
    }

    doc.setFont("helvetica", "bold");
    const approvalOrConfirmation = ["approve", "approveAdd"].includes(mode)
      ? "Approval"
      : mode === "return"
      ? "Confirmation"
      : new Error("mode invalid");
    const approvalOrConfirmation2 = ["approve", "approveAdd"].includes(mode)
      ? "Approved"
      : mode === "return"
      ? "Confirmed"
      : new Error("mode invalid");
    doc.text(9.9, 100.25, `${approvalOrConfirmation} Details:`, {
      align: "left",
    });
    doc.setFont("helvetica", "normal");
    let approvalFieldsInitialY = 106.6;
    let approvalFieldsY = approvalFieldsInitialY;

    const managingUserFullname = `${managingUser.firstName} ${managingUser.lastName}`;

    const approvalDetailsFields = [
      [
        `${approvalOrConfirmation2} by: `,
        managingUser.firstName.length + managingUser.lastName.length >
        charLimitNum1 - 2
          ? managingUserFullname.substr(0, charLimitNum1) + "..."
          : managingUserFullname,
        ,
      ],
      [
        `Date of ${approvalOrConfirmation}: `,
        dateDate.toLocaleString("en-US", options),
      ],
    ];

    for (const field of approvalDetailsFields) {
      console.log("field", field);
      doc.text(9.9, approvalFieldsY, field[0], {
        align: "left",
      });
      doc.text(43.45, approvalFieldsY, String(field[1]), {
        align: "left",
      });
      approvalFieldsY += lineHeight;
    }

    doc.setFont("helvetica", "bold");
    doc.text(155.55, 46.05, "Record Keeping:", {
      align: "left",
    });
    doc.setFont("helvetica", "normal");
    doc.text(155.55, 52.4, "Transaction ID", {
      align: "left",
    });
    doc.text(155.55, 52.4 + lineHeight, idToReadable(historyRecord._id), {
      align: "left",
    });
    doc.text(155.55, 65.1, "Equipment QR Code:", {
      align: "left",
    });
    doc.addImage(qrCodeImg, "PNG", 159, 68.25, 35.75, 35.75);
    doc.setFontSize(5.5);
    doc.text(163.15, 106.75, "(Scan using the school website)", {
      align: "left",
    });

    doc.setFontSize(8.5);

    if (["approve", "approveAdd"].includes(mode)) {
      doc.setFont("helvetica", "bold");
      doc.text(9.9, 120.2, "Important Notes: ", {
        align: "left",
      });
      doc.setFont("helvetica", "normal");
      let borrowerResponsibilitiesInitialY = 126.55;
      let borrowerResponsibilitiesY = borrowerResponsibilitiesInitialY;

      const borrowerResponsibilities = [
        "Borrower Responsibilities: ",
        "1. Return the borrowed equipment in its original condition.",
        "2. Ensure the equipment is used for its intended purpose",
        "    and handled with care.",
        "3. Report any damages or malfunctions promptly.",
        "4. Return the equipment on or before the specified due date.",
      ];
      for (const line of borrowerResponsibilities) {
        doc.text(9.9, borrowerResponsibilitiesY, line, {
          align: "left",
        });
        borrowerResponsibilitiesY += lineHeight;
      }
      let termsAndConditionsInitialY = 154.6;
      let termsAndConditionsY = termsAndConditionsInitialY;
      const termsAndConditions = [
        "Terms and Conditions:",
        "1. Borrowed equipment must not be transferred to others",
        "    without prior approval.",
        "2. Failure to return the equipment by the due date may result",
        "    in penalties.",
        "3. Borrowers are responsible for any loss, theft, or damage",
        "    to the equipment.",
        "4. Usage of the equipment should comply with school policies",
        "    and guidelines.",
        "5. Any misuse of the equipment may lead to suspension",
        "    of borrowing privileges.",
      ];
      for (const line of termsAndConditions) {
        doc.text(9.9, termsAndConditionsY, line, {
          align: "left",
        });
        termsAndConditionsY += lineHeight;
      }
    } else if (mode === "return") {
      doc.setFont("helvetica", "bold");
      doc.text(9.9, 120.2, "Remarks: ", {
        align: "left",
      });
      doc.setFont("helvetica", "normal");
      doc.text(9.9, 126.55, remarks, {
        align: "left",
        maxWidth: 81.4,
      });
    }

    doc.setFont("helvetica", "bold");
    doc.text(100, 120.2, "Contact Information:", {
      align: "left",
    });
    doc.setFont("helvetica", "normal");
    const contactsInitialY = 126.6;
    let contactsY = contactsInitialY;
    for (const personObj of personInCharge.slice(0, 17)) {
      doc.text(
        100,
        contactsY,
        `${personObj.firstName} ${personObj.lastName} - ${personObj.email}`,
        {
          align: "left",
        }
      );
      contactsY += lineHeight;
    }

    const fileBlob = doc.output("blob");

    const url = URL.createObjectURL(fileBlob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `${
      ["approve", "approveAdd"].includes(mode)
        ? "Borrow Request Approval Receipt"
        : mode === "return"
        ? "Equipment Return Receipt"
        : ""
    } ${idToReadable(historyRecord._id)}.xlsx`;
    document.body.appendChild(link);
    link.click();

    URL.revokeObjectURL(url);

    setIsDownloading(false);
  }

  function fetchInfo(_id) {
    setIsDownloading(true);
    setToast({ message: "Downloading receipt..." });

    axios
      .get("/api/v1/inventory/item", { params: { _id: _id } })
      .then((res) => {
        if (res.data.success) {
          console.log("res.data", res.data);
          startGeneration({
            personInCharge: res.data.personInCharge,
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
