import React from "react";
import { useCustomModal } from "./contexts/CustomModalContext";
import CircularProgress from "./CircularProgress";
import { MdLocationPin, MdOutlinePersonPinCircle } from "react-icons/md";
import { GoRequestChanges } from "react-icons/go";
import { useData } from "./contexts/DataContext";
import { usePopupModal } from "./contexts/PopupModalContext";
import { useToast } from "./contexts/ToastContext";
import axios from "axios";

import { MdDeleteForever } from "react-icons/md";

const InventoryItem = ({
  item,
  inventoryItems,
  setInventoryItems,
  setRefetch,
  ...props
}) => {
  const { setCustomModal } = useCustomModal();
  const { data } = useData();
  const { setPopupModal } = usePopupModal();
  const { setToast } = useToast();

  const borrowers = [];
  if (item.borrowers.length !== 0) {
    for (const borrower of item.borrowers) {
      if (borrower.approved) {
        borrowers.push(borrower);
      }
    }
  }

  const deleteItemHandler = (id) => {
    console.log("id", id);
    axios
      .delete("/api/v1/inventory", {
        params: { id },
      })
      .then((res) => {
        if (res.data.success) {
          setToast({ message: res.data.msg, icon: "check", lifetime: 5000 });
          setInventoryItems(
            inventoryItems.filter((itemObj) => itemObj._id !== id)
          );
          setRefetch((prev) => !prev);
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.error(err);
        console.log("Failed to delete inventory item");
      });
  };

  return (
    <div className="bg-[#5355e0] shadow-lg  rounded-lg px-4 py-5 2xl:mr-4 2xl:mb-4 flex relative group">
      {Boolean(
        item.personInCharge.find((personObj) => personObj._id === data.user._id)
      ) && (
        <span
          className={`bg-[#5355e0] absolute top-8 right-1 invisible group-hover:visible px-3 py-4 rounded z-10`}
        >
          <MdDeleteForever
            className="w-10 h-10 text-red-300 hover:text-red-500"
            onClick={() => {
              setPopupModal({
                message: "Are you sure you want to delete this item?",
                variant: "danger",
                primary: "Delete",
                handler: () => {
                  deleteItemHandler(item._id);
                },
              });
            }}
          />
        </span>
      )}
      <span className="flex-none">
        <img
          src={`/qrcodes/${item._id}.svg`}
          className="bg-white w-16 h-16"
          onClick={() =>
            setCustomModal(
              <div className="w-full flex flex-col items-center justify-center">
                <img
                  src={`/qrcodes/${item._id}.svg`}
                  className="bg-white w-72 h-72"
                />
                <span className="text-black">{item.item}</span>
              </div>
            )
          }
        />
      </span>
      <div className="flex-auto ml-5 flex space-y-2 flex-col">
        <h4 className="text-xl leading-snug font-bold text-gray-50 mb-1 sm:mb-0 my-0">
          {item.item}
        </h4>
        <div className="flex items-center space-x-1 text-sm">
          <span className="flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[2px]">
            <MdLocationPin size={19} />
            <span className="">Location</span>
          </span>
          <ul className="flex flex-wrap">
            {item.placeToFind.map((place, i) => (
              <li key={i} className="mr-4">
                {
                  data.map.places.find((placeDoc) => placeDoc.value === place)
                    .name
                }
                {item.placeToFind.length !== 0 &&
                  i !== item.placeToFind.length - 1 &&
                  ","}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-center space-x-1 text-sm">
          <span className="flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[2px]">
            <MdOutlinePersonPinCircle size={19} />
            <span className="">In charge</span>
          </span>
          <ul>
            {item.personInCharge.map((personDoc, i) => (
              <li key={i} className="mr-4">
                {personDoc.firstName} {personDoc.lastName}
                {item.personInCharge.length !== 0 &&
                  i !== item.personInCharge.length - 1 &&
                  ","}
              </li>
            ))}
          </ul>
        </div>
        {item.borrowers.length !== 0 && (
          <div className="flex items-center space-x-1 text-sm">
            <span className="flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[5px]">
              <GoRequestChanges className="ml-[2px] mt-[3px]" size={14} />
              <span className="">Borrowers</span>
            </span>
            <ul>
              {borrowers.map((borrowerDoc, i) => (
                <li key={i} className="mr-4">
                  {borrowerDoc.firstName} {borrowerDoc.lastName}
                  {item.borrowers.length !== 0 &&
                    i !== item.borrowers.length - 1 &&
                    ","}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <span className="flex-none flex flex-col justify-center items-center space-y-3">
        <CircularProgress
          min={0}
          max={item.totalItemsNum}
          value={item.borrowedItemsNum}
        />
        <span className="text-xs">
          {item.borrowedItemsNum}/{item.totalItemsNum}
        </span>
      </span>
    </div>
  );
};

export default InventoryItem;
