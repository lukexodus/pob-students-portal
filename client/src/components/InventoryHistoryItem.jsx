import React from "react";
import { RiUserReceivedFill } from "react-icons/ri";
import {
  MdOutlineCancelScheduleSend,
  MdOutlineAdd,
  MdRemoveCircle,
} from "react-icons/md";
import { GiReturnArrow } from "react-icons/gi";
import { HiBadgeCheck, HiOutlineBan } from "react-icons/hi";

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
  } = historyRecord;

  const historyDate = new Date(date);

  const options = {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hour12: true,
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
  return (
    <div className="flex space-x-2 items-center w-full">
      <span className=" flex-none">
        {icons.find((iconObj) => iconObj.value === mode).icon}
      </span>
      <span className="flex-auto text-sm font-light lg:text-base ">
        {message}
      </span>
      <span className="text-xs font-extralight flex-none">{formattedDate}</span>
    </div>
  );
};

export default InventoryHistoryItem;
