import React from "react";
import { useCustomModal } from "./contexts/CustomModalContext";
import CircularProgress from "./CircularProgress";
import { MdLocationPin, MdOutlinePersonPinCircle } from "react-icons/md";
import { GoRequestChanges } from "react-icons/go";
import { useData } from "./contexts/DataContext";
import { usePopupModal } from "./contexts/PopupModalContext";
import { useToast } from "./contexts/ToastContext";
import axios from "axios";
import Button from "./Button";

import { MdDeleteForever } from "react-icons/md";

const InventoryItemManage = ({ item, ...props }) => {
  const { setCustomModal } = useCustomModal();
  const { data } = useData();
  const { setPopupModal } = usePopupModal();
  const { setToast } = useToast();

  const deleteItemHandler = (itemObj) => {
    const _id = itemObj._id;
    const item = itemObj.item;
    axios
      .delete("/api/v1/inventory", {
        params: { _id, item },
      })
      .then((res) => {
        if (res.data.success) {
          setToast({ message: res.data.msg, icon: "check", lifetime: 5000 });
          props.setInventoryItemManages(
            props.InventoryItemManages.filter((itemObj) => itemObj._id !== id)
          );
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.error(err);
        console.log("Failed to delete inventory item");
      });
  };

  const borrowHandler = (itemObj) => {
    const _id = itemObj._id;

    axios
      .patch(
        "/api/v1/inventory",
        {
          mode: "borrow",
          _id,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      )
      .then((res) => {
        if (res.data.success) {
          setToast({
            message:
              "Item borrowed successfully. Please wait for the approval of your borrow request.",
            icon: "check",
            lifetime: 10000,
          });
          if (props.setRefetch) {
            props.setRefetch((prev) => !prev);
          }
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Error borrowing item");
        console.error(err);
      });
  };

  const returnOrCancelHandler = (itemObj, mode) => {
    const _id = itemObj._id;

    axios
      .patch(
        "/api/v1/inventory",
        {
          mode,
          _id,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      )
      .then((res) => {
        if (res.data.success) {
          setToast({
            message: `${mode === "cancel" ? "Borrow request canceled" : ""}${
              mode === "return" ? "Item returned" : ""
            }`,
            icon: "check",
            lifetime: 5000,
          });
          if (props.setRefetch) {
            props.setRefetch((prev) => !prev);
          }
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log(
          `Error ${mode === "cancel" ? "canceling" : ""}${
            mode === "return" ? "returning" : ""
          } item`
        );
        console.error(err);
      });
  };

  const approveHandler = (itemObj, borrowerDoc) => {
    const _id = itemObj._id;

    axios
      .patch(
        "/api/v1/inventory",
        {
          mode: "approve",
          _id,
          borrowingUserId: borrowerDoc._id,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      )
      .then((res) => {
        if (res.data.success) {
          setToast({
            message: "Item approved",
            icon: "check",
            lifetime: 5000,
          });
          if (props.setRefetch) {
            props.setRefetch((prev) => !prev);
          }
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Error borrowing item");
        console.error(err);
      });
  };

  const rejectHandler = (itemObj, borrowerDoc) => {
    const _id = itemObj._id;

    axios
      .patch(
        "/api/v1/inventory",
        {
          mode: "reject",
          _id,
          borrowingUserId: borrowerDoc._id,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      )
      .then((res) => {
        if (res.data.success) {
          setToast({
            message: "Borrow request rejected",
            icon: "check",
            lifetime: 5000,
          });
          if (props.setRefetch) {
            props.setRefetch((prev) => !prev);
          }
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Error rejecting item");
        console.error(err);
      });
  };

  return (
    <div className="bg-[#5355e0] shadow-lg  rounded-lg px-4 py-5 2xl:mr-4 2xl:mb-4 flex group">
      <span className="flex-none flex flex-col justify-between items-center h-full">
        <img
          src={`/qrcodes/${item._id}.svg`}
          className="bg-white w-16 h-16 mb-3"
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
        {Boolean(
          item.borrowers.find((borrowerObj) => {
            return (
              borrowerObj._id === data.user._id && borrowerObj.approved === true
            );
          })
        ) ? (
          <Button
            variant="secondary"
            size="small"
            type="button"
            onClick={() => {
              setPopupModal({
                message: `Return ${item.item}?`,
                primary: "Return",
                handler: () => {
                  returnOrCancelHandler(item, "return");
                },
              });
            }}
            pill={true}
            className="text-xs m-0"
          >
            Return
          </Button>
        ) : Boolean(
            item.borrowers.find((borrowerObj) => {
              return (
                borrowerObj._id === data.user._id &&
                borrowerObj.approved === false
              );
            })
          ) ? (
          <Button
            variant="transparent"
            size="small"
            type="button"
            onClick={() => {
              setPopupModal({
                message: `Remove borrow request for ${item.item}?`,
                primary: "Remove",
                handler: () => {
                  returnOrCancelHandler(item, "cancel");
                },
              });
            }}
            pill={true}
            className="text-xs m-0"
          >
            Cancel
          </Button>
        ) : (
          <Button
            variant="primary"
            size="small"
            type="button"
            onClick={() => {
              setPopupModal({
                message: `Borrow ${item.item}?`,
                primary: "Borrow",
                handler: () => {
                  borrowHandler(item);
                },
              });
            }}
            pill={true}
            className="text-xs m-0"
          >
            Borrow
          </Button>
        )}
      </span>
      <div className="flex-auto ml-5 flex space-y-2 flex-col">
        <h4 className="text-xl leading-snug font-bold text-gray-50 mb-1 sm:mb-0 my-0">
          {item.item}
        </h4>
        <div className="flex items-center space-x-2 text-sm">
          <span className="flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[2px]">
            <MdLocationPin size={19} />
            <span className="">Location</span>
          </span>
          <ul className="flex flex-wrap">
            {item.placeToFind.map((place, i) => (
              <li key={i} className="mr-2">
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
        <div className="flex items-center space-x-2 text-sm">
          <span className="flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[2px]">
            <MdOutlinePersonPinCircle size={19} />
            <span className="">In charge</span>
          </span>
          <ul className="flex flex-wrap">
            {item.personInCharge.map((personDoc, i) => (
              <li key={i} className="mr-2">
                {personDoc.firstName} {personDoc.lastName}
                {item.personInCharge.length !== 0 &&
                  i !== item.personInCharge.length - 1 &&
                  ","}
              </li>
            ))}
          </ul>
        </div>
        {item.borrowers.length !== 0 && (
          <div className="flex items-center space-x-2 text-sm">
            <span className="self-start flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[5px]">
              <GoRequestChanges className="ml-[2px] mt-[3px]" size={14} />
              <span className="">Borrowers</span>
            </span>
            <ul className="flex flex-col space-y-2">
              {item.borrowers.map((borrowerDoc, i) => (
                <li
                  key={i}
                  className="mr-2 flex space-x-2 justify-between items-center"
                >
                  <span>
                    {borrowerDoc.firstName} {borrowerDoc.lastName} (
                    {borrowerDoc.itemsToBorrowNum} items)
                  </span>
                  {borrowerDoc.approved ? (
                    <span className="">Approved</span>
                  ) : (
                    <span className="flex flex-wrap space-x-2">
                      <Button
                        variant="primary"
                        size="small"
                        type="button"
                        onClick={() => {
                          setPopupModal({
                            message: `Approve ${borrowerDoc.firstName} ${borrowerDoc.lastName}'s request to borrow ${item.item}?`,
                            primary: "Approve",
                            handler: () => {
                              approveHandler(item, borrowerDoc);
                            },
                          });
                        }}
                        pill={true}
                        className="text-xs m-0"
                      >
                        Approve
                      </Button>
                      <Button
                        variant="danger"
                        size="small"
                        type="button"
                        onClick={() => {
                          setPopupModal({
                            message: `Reject ${borrowerDoc.firstName} ${borrowerDoc.lastName}'s request to borrow ${item.item}?`,
                            primary: "Reject",
                            handler: () => {
                              rejectHandler(item, borrowerDoc);
                            },
                          });
                        }}
                        pill={true}
                        className="text-xs m-0"
                      >
                        Reject
                      </Button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <span className="flex-none flex items-center">
        <span className="flex flex-col justify-center items-center space-y-3 relative h-min">
          {Boolean(
            item.personInCharge.find(
              (personObj) => personObj._id === data.user._id
            )
          ) && (
            <span
              className={`bg-[#5355e0] absolute invisible top-0 -right-[5px] group-hover:visible px-1 py-5 rounded-full z-10`}
            >
              <MdDeleteForever
                className="w-10 h-10 text-red-300 hover:text-red-500"
                onClick={() => {
                  setPopupModal({
                    message: "Are you sure you want to delete this item?",
                    variant: "danger",
                    primary: "Delete",
                    handler: () => {
                      deleteItemHandler(item);
                    },
                  });
                }}
              />
            </span>
          )}
          <CircularProgress
            min={0}
            max={item.totalItemsNum}
            value={item.borrowedItemsNum}
          />
          <span className="text-xs">
            {item.borrowedItemsNum}/{item.totalItemsNum}
          </span>
        </span>
      </span>
    </div>
  );
};

export default InventoryItemManage;
