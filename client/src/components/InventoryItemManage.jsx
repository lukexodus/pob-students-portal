import React, { useState } from "react";
import { useCustomModal } from "./contexts/CustomModalContext";
import CircularProgress from "./CircularProgress";
import { MdLocationPin, MdOutlinePersonPinCircle } from "react-icons/md";
import { GoRequestChanges } from "react-icons/go";
import { useData } from "./contexts/DataContext";
import { usePopupModal } from "./contexts/PopupModalContext";
import { useToast } from "./contexts/ToastContext";
import useClickOutside from "./hooks/useClickOutside";
import axios from "axios";
import Button from "./Button";
import BorrowOrReturn from "./BorrowOrReturn";
import ItemStatus from "./ItemStatus";
import EditItem from "./EditItem";
import Tooltip from "./Tooltip";
import InventoryHistory from "./InventoryHistory";

import { HiBadgeCheck } from "react-icons/hi";

import { BsThreeDots } from "react-icons/bs";
import { AiOutlineEnter } from "react-icons/ai";

import Dropdown from "./Dropdown";

import { BiChair, BiCctv } from "react-icons/bi";
import { BsSpeakerFill, BsLadder } from "react-icons/bs";
import { TbDevices2 } from "react-icons/tb";
import { MdBiotech, MdSportsBaseball } from "react-icons/md";
import {
  FaGuitar,
  FaFireExtinguisher,
  FaPaperclip,
  FaPaintBrush,
} from "react-icons/fa";
import { AiFillCar } from "react-icons/ai";
import { GiBookshelf, GiWateringCan, GiWifiRouter } from "react-icons/gi";
import { CgSmartHomeRefrigerator } from "react-icons/cg";

const categoryIcons = [
  { value: "furnitures", icon: <BiChair /> },
  { value: "audioVisualEquipment", icon: <BsSpeakerFill /> },
  { value: "computerHardwareAndPeripherals", icon: <TbDevices2 /> },
  { value: "labEquipment", icon: <MdBiotech /> },
  { value: "sportsEquipment", icon: <MdSportsBaseball /> },
  { value: "musicalInstrumentsAndEquipment", icon: <FaGuitar /> },
  { value: "janitorialEquipment", icon: <BsLadder /> },
  { value: "transportationEquipment", icon: <AiFillCar /> },
  { value: "safetyEquipment", icon: <FaFireExtinguisher /> },
  { value: "artSuppliesAndEquipment", icon: <FaPaintBrush /> },
  { value: "libraryResources", icon: <GiBookshelf /> },
  { value: "officeSuppliesAndEquipment", icon: <FaPaperclip /> },
  { value: "foodServiceEquipment", icon: <CgSmartHomeRefrigerator /> },
  { value: "outdoorEquipment", icon: <GiWateringCan /> },
  { value: "technologyInfrastructure", icon: <GiWifiRouter /> },
  { value: "securityEquipment", icon: <BiCctv /> },
];

const InventoryItemManage = ({ item, setRefetch, ...props }) => {
  const { setCustomModal } = useCustomModal();
  const { data } = useData();
  const { setPopupModal } = usePopupModal();
  const { setToast } = useToast();

  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const userIsPersonInCharge = item.personInCharge.some(
    (personObj) => personObj._id === data.user._id
  );

  const dropdownOptions = [
    {
      onClick: () => {
        if (userIsPersonInCharge) {
          setCustomModal(<EditItem item={item} setRefetch={setRefetch} />);
        } else {
          setToast({
            message: "You cannot edit this item",
            icon: "cross",
            lifetime: 5000,
          });
        }
      },
      name: "Edit",
    },
    {
      onClick: () => {
        if (userIsPersonInCharge) {
          setPopupModal({
            message: "Are you sure you want to delete this item?",
            variant: "danger",
            primary: "Delete",
            handler: () => {
              deleteItemHandler(item);
            },
          });
        } else {
          setToast({
            message: "You cannot delete this item",
            icon: "cross",
            lifetime: 5000,
          });
        }
      },
      name: "Delete",
    },
  ];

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
          props.setInventoryItems(
            props.inventoryItems.filter((itemObj) => itemObj._id !== _id)
          );
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.error(err);
        console.log("Failed to delete inventory item");
        setToast({ message: "Failed to delete item...", icon: "cross" });
      });
  };

  const borrowCancelReturnHandler = ({
    itemObj,
    mode,
    itemsToBorrowNum,
    userId,
    remarks,
  }) => {
    const _id = itemObj._id;
    let message;

    if (mode === "borrow" || mode === "borrowAdd") {
      message =
        "Borrow request sent. Processing of your request may take at least 3 days. You'll be notified by email when your request is approved or rejected. Please wait.";
    } else if (mode === "cancel" || mode === "cancelAdd") {
      message = "Borrow request canceled";
    } else if (mode === "return") {
      message = "Item/s returned";
    }

    let requestData = {
      mode,
      _id,
    };

    if (mode === "borrow" || mode === "return") {
      requestData.itemsToBorrowNum = itemsToBorrowNum;
    }

    if (mode === "return") {
      if (userId) {
        requestData.borrowingUserId = userId;
      } else {
        requestData.borrowingUserId = data.user._id;
      }
      if (remarks) {
        requestData.remarks = remarks;
      }
    }

    setIsProcessing(true);
    setToast({
      message: `${mode === "borrow" ? "Borrowing" : "Returning"} item...`,
    });

    axios
      .patch("/api/v1/inventory", requestData, {
        headers: {
          "Content-Type": "application/json",
        },
      })
      .then((res) => {
        if (res.data.success) {
          setToast({
            message,
            icon: "check",
            lifetime: 7000,
          });
          if (setRefetch) {
            setRefetch((prev) => !prev);
          }
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        const message = `Error ${mode === "cancel" ? "canceling" : ""}${
          mode === "return" ? "returning" : ""
        }${mode === "borrow" ? "borrowing" : ""} item`;
        console.log(message);
        console.error(err);
        setToast({ message: message, icon: "cross" });
      })
      .finally(() => {
        setCustomModal(null);
        setIsProcessing(false);
      });
  };

  const approveHandler = (itemObj, borrowerDoc, mode = "approve") => {
    if (!["approve", "approveAdd"].includes(mode)) {
      throw new Error("[approveHandler] Mode not recognized");
    }

    setIsApproving(true);
    setToast({ message: "Approving..." });

    const _id = itemObj._id;

    axios
      .patch(
        "/api/v1/inventory",
        {
          mode: mode,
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
            message: "Borrow request approved",
            icon: "check",
            lifetime: 5000,
          });
          if (setRefetch) {
            setRefetch((prev) => !prev);
          }
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Error approving borrow request");
        console.error(err);
        setToast({
          message: "Failed to approve borrow request...",
          icon: "cross",
        });
      })
      .finally(() => {
        setIsApproving(false);
      });
  };

  const rejectHandler = (itemObj, borrowerDoc, mode = "reject") => {
    if (!["reject", "rejectAdd"].includes(mode)) {
      throw new Error("[rejectHandler] Mode not recognized");
    }

    setIsRejecting(true);
    setToast({ message: "Rejecting..." });

    const _id = itemObj._id;

    axios
      .patch(
        "/api/v1/inventory",
        {
          mode: mode,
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
          if (setRefetch) {
            setRefetch((prev) => !prev);
          }
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Error rejecting item");
        console.error(err);
        setToast({ message: "An error occured", icon: "cross" });
      })
      .finally(() => {
        setIsRejecting(false);
      });
  };

  let dropdownNode = useClickOutside(() => {
    setIsDropdownOpen(false);
  });

  return (
    <div className="bg-[#5355e0] shadow-lg  rounded-lg px-3 sm:px-4 py-4 sm:py-5 flex space-x-3">
      <span className="flex-none flex flex-col justify-between items-center h-full mr-1 space-y-5">
        <img
          src={`/qrcodes/${item._id}.svg`}
          className="bg-white w-16 h-16 z-10"
          onClick={() =>
            setCustomModal(
              <div className="w-full flex flex-col items-center justify-center">
                <img
                  src={`/qrcodes/${item._id}.svg`}
                  className="bg-white w-72 h-72"
                />
                <span className="text-black">{item.item}</span>
                <small className="font-extralight mt-4 text-center">
                  Use only this website to scan the QR code.
                  <br />
                  Inventory -&gt; Scan
                </small>
              </div>
            )
          }
        />
        <span className="flex-none flex flex-col justify-center items-center space-y-3 relative h-min">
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
      <div className="flex-auto ml-3 sm:ml-5 flex space-y-[0.65rem] flex-col">
        <div className="flex items-center justify-between">
          <span className="flex space-x-[0.15rem]">
            <h4 className="text-lg xl:text-xl leading-snug font-semibold lg:font-bold text-gray-50 my-0">
              {item.item}
            </h4>
            <Tooltip
              message={
                data.map.categories.find((_) => _.value === item.category).name
              }
              children={
                categoryIcons.find((_) => _.value === item.category).icon
              }
            />
          </span>
          <div className="flex justify-center items-start flex-none relative">
            <BsThreeDots
              size={30}
              className={`text-white hover:bg-[#7577f4] hover:bg-opacity-85 rounded-full p-[0.45rem] w-9 h-9 ${
                isDropdownOpen ? "invisible" : ""
              }`}
              onClick={() => setIsDropdownOpen((prev) => !prev)}
            />
            <Dropdown
              className="absolute top-9 right-2 z-20"
              isOpen={isDropdownOpen}
              ref={dropdownNode}
              items={dropdownOptions}
            />
          </div>
        </div>
        <div className="relative">
          <div className="flex items-center justify-start flex-wrap relative -top-2">
            {Boolean(
              item.borrowers.find((borrowerObj) => {
                return (
                  borrowerObj._id === data.user._id &&
                  borrowerObj.approved === true
                );
              })
            ) ? (
              <Button
                variant="secondary"
                size="small"
                type="button"
                onClick={() => {
                  setCustomModal(
                    <div>
                      <h3 className="mb-4 text-xl font-medium text-gray-900">
                        Return Process
                      </h3>
                      <div>
                        Please return the item/s to one of the people in charge
                        of the item. Afterwards, after the person in charge
                        confirms the return transaction, you can then download a
                        receipt of the transaction. Keep this receipt since this
                        will be needed in case the return transaction has to be
                        verified.
                      </div>
                    </div>
                  );
                }}
                pill={true}
                className="text-xs mr-2 mt-2 z-10"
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
                    message: `Cancel borrow request for ${item.item}?`,
                    primary: "Confirm",
                    handler: () => {
                      borrowCancelReturnHandler({
                        itemObj: item,
                        mode: "cancel",
                      });
                    },
                  });
                }}
                pill={true}
                className="text-xs mr-2 mt-2 z-10"
                disabled={isProcessing}
              >
                Cancel
              </Button>
            ) : (
              <Button
                variant="primary"
                size="small"
                type="button"
                onClick={() => {
                  setCustomModal(
                    <BorrowOrReturn
                      item={item}
                      mode="borrow"
                      borrowCancelReturnHandler={borrowCancelReturnHandler}
                      userId={data.user._id}
                    />
                  );
                }}
                pill={true}
                className="text-xs mr-2 mt-2 z-10"
                disabled={isProcessing}
              >
                Borrow
              </Button>
            )}
            <Button
              variant="secondary"
              size="small"
              type="button"
              onClick={() => {
                setCustomModal(
                  <ItemStatus item={item} userId={data.user._id} />
                );
              }}
              pill={true}
              className="text-xs mr-2 mt-2 z-10 w-min"
            >
              Status
            </Button>
            <Button
              variant="secondary"
              size="small"
              type="button"
              onClick={() => {
                setCustomModal(
                  <InventoryHistory
                    mode="item"
                    paddings=""
                    itemId={item._id}
                    bgColor="white"
                  />
                );
              }}
              pill={true}
              className="text-xs mr-2 mt-2 z-10 w-min"
            >
              History
            </Button>
          </div>
        </div>
        <div className="flex text-xs lg:text-sm flex-col items-start sm:items-center sm:flex-row self-start space-x-0 sm:space-x-1 space-y-2 sm:space-y-0">
          <span className="flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[2px] items-center">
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
        <div className="flex text-xs lg:text-sm flex-col items-start sm:items-center sm:flex-row self-start space-x-0 sm:space-x-1 space-y-2 sm:space-y-0">
          <span className="flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[2px] items-center">
            <MdOutlinePersonPinCircle size={19} />
            <span className="">In&nbsp;charge</span>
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
          <div className="flex justify-center space-y-2 text-xs lg:text-sm flex-col">
            <span className="self-start flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[5px] items-center">
              <GoRequestChanges className="ml-[2px] mt-[3px]" size={14} />
              <span className="">Borrowers</span>
            </span>
            <ul className="flex flex-col space-y-3 divide-y-[1px] divide-indigo-300 divide-opacity-50">
              {item.borrowers.map((borrowerDoc, i) => (
                <li
                  key={i}
                  className={`mr-2 flex-col space-y-2 ${
                    borrowerDoc.additionalRequestNum ? "pt-3" : "pt-2"
                  }`}
                >
                  <div className="flex space-x-2 justify-between items-center">
                    <span className="flex space-x-1 items-center">
                      <span>
                        {borrowerDoc.firstName} {borrowerDoc.lastName}{" "}
                        {`(${borrowerDoc.itemsToBorrowNum} item${
                          borrowerDoc.itemsToBorrowNum > 1 ? "s" : ""
                        })`}
                      </span>
                      {borrowerDoc.approved ? (
                        <Tooltip
                          message="Approved"
                          children={<HiBadgeCheck size={18} />}
                        />
                      ) : (
                        ""
                      )}
                    </span>
                    {borrowerDoc.approved ? (
                      <span className="flex space-x-2">
                        <Button
                          variant="secondary"
                          size="small"
                          type="button"
                          onClick={() => {
                            setCustomModal(
                              <BorrowOrReturn
                                item={item}
                                mode="return"
                                borrowCancelReturnHandler={
                                  borrowCancelReturnHandler
                                }
                                userId={borrowerDoc._id}
                                manageContext={true}
                                borrowerDoc={borrowerDoc}
                              />
                            );
                          }}
                          pill={true}
                          className="text-xs m-0"
                          disabled={isProcessing}
                        >
                          Return
                        </Button>
                        <Button
                          variant="secondary"
                          size="small"
                          type="button"
                          onClick={() => {
                            setPopupModal({
                              message: `Extend ${borrowerDoc.firstName} ${
                                borrowerDoc.lastName
                              }'s possession of the ${
                                borrowerDoc.itemsToBorrowNum
                              } ${item.item} for ${item.duration} more day${
                                item.duration > 0 ? "s" : ""
                              }?`,
                              primary: "Extend",
                              handler: () => {
                                console.log("Extend");
                              },
                            });
                          }}
                          pill={true}
                          className="text-xs m-0"
                          disabled={isProcessing}
                        >
                          Extend
                        </Button>
                      </span>
                    ) : (
                      <span className="flex space-x-2">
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
                          disabled={isApproving}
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
                          disabled={isRejecting}
                        >
                          Reject
                        </Button>
                      </span>
                    )}
                  </div>
                  {borrowerDoc.additionalRequestNum ? (
                    <div className="pl-3 flex space-x-2 justify-between items-center">
                      <span className="flex space-x-1">
                        <AiOutlineEnter className="transform -scale-x-100" />
                        <span>
                          Requests to borrow additional{" "}
                          {borrowerDoc.additionalRequestNum} item
                          {borrowerDoc.additionalRequestNum > 1 ? "s" : ""}
                        </span>
                      </span>
                      <span className="flex space-x-2">
                        <Button
                          variant="primary"
                          size="small"
                          type="button"
                          onClick={() => {
                            setPopupModal({
                              message: `Approve ${borrowerDoc.firstName} ${borrowerDoc.lastName}'s request to borrow additional ${item.item}?`,
                              primary: "Approve",
                              handler: () => {
                                approveHandler(item, borrowerDoc, "approveAdd");
                              },
                            });
                          }}
                          pill={true}
                          className="text-xs m-0"
                          disabled={isApproving}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          size="small"
                          type="button"
                          onClick={() => {
                            setPopupModal({
                              message: `Reject ${borrowerDoc.firstName} ${borrowerDoc.lastName}'s request to borrow additional ${item.item}?`,
                              primary: "Reject",
                              handler: () => {
                                rejectHandler(item, borrowerDoc, "rejectAdd");
                              },
                            });
                          }}
                          pill={true}
                          className="text-xs m-0"
                          disabled={isRejecting}
                        >
                          Reject
                        </Button>
                      </span>
                    </div>
                  ) : (
                    <></>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default InventoryItemManage;
