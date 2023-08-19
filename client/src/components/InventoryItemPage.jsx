import React, { useState, useEffect } from "react";
import { useCustomModal } from "./contexts/CustomModalContext";
import { usePopupModal } from "./contexts/PopupModalContext";
import CircularProgress from "./CircularProgress";
import { MdLocationPin, MdOutlinePersonPinCircle } from "react-icons/md";
import { GoRequestChanges } from "react-icons/go";
import { useData } from "./contexts/DataContext";
import { useToast } from "./contexts/ToastContext";
import axios from "axios";
import { IoMdArrowRoundBack } from "react-icons/io";
import Button from "./Button";
import BorrowOrReturn from "./BorrowOrReturn";
import { sanitizeString } from "../utils/utils";
import { useParams } from "react-router-dom";
import { MdDeleteForever } from "react-icons/md";
import Loading from "./Loading";
import { Link } from "react-router-dom";

import NotFound from "./svgs/NotFound";

const InventoryItemPage = ({ ...props }) => {
  const { setCustomModal } = useCustomModal();
  const { data } = useData();
  const { setPopupModal } = usePopupModal();
  const { setToast } = useToast();
  const { itemId } = useParams();

  const [itemFound, setItemFound] = useState(false);
  const [itemObj, setItemObj] = useState(null);
  const [approvedBorrowers, setApprovedBorrowers] = useState([]);

  const [isLoaded, setIsLoaded] = useState(false);
  const [isFetchingDone, setIsFetchingDone] = useState(false);
  const [isErrorOccured, setIsErrorOccured] = useState(false);

  useEffect(() => {
    if (data && isFetchingDone) {
      setIsLoaded(true);
    }
  }, [data, isFetchingDone]);

  useEffect(() => {
    axios
      .get("/api/v1/inventory", {
        params: { mode: "one", _id: sanitizeString(itemId) },
      })
      .then((res) => {
        if (res.data.success) {
          let inventoryItem = res.data.inventoryItem;
          const approvedBorrowersList = [];
          if (inventoryItem.borrowers.length !== 0) {
            for (const borrower of inventoryItem.borrowers) {
              if (borrower.approved) {
                approvedBorrowersList.push(borrower);
              }
            }
          }
          setApprovedBorrowers(approvedBorrowersList);
          setItemObj(inventoryItem);
          setItemFound(true);
          document.title = inventoryItem.item;
          console.log("res.data.inventoryItem", res.data.inventoryItem);
        } else {
          setItemFound(false);
          setItemObj(null);
        }
        setIsFetchingDone(true);
      })
      .catch((err) => {
        console.log("Failed to fetch inventory items");
        console.error(err);
        setIsErrorOccured(true);
      });
  }, []);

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

  const borrowCancelReturnHandler = (itemObj, mode, itemsToBorrowNum) => {
    const _id = itemObj._id;
    let message;

    if (mode === "borrow") {
      message =
        "Borrow request sent. Processing of your request may take at least 3 days. You'll be notified by email when your request will be approved or rejected. Please wait.";
    } else if (mode === "cancel") {
      message = "Borrow request canceled";
    } else if (mode === "return") {
      message = "Item/s returned";
    }

    let requestData = {
      mode,
      _id,
    };

    if (mode === "borrow" || mode === "return") {
      requestData = { ...requestData, itemsToBorrowNum };
    }

    if (mode === "return") {
      requestData = { ...requestData, borrowingUserId: data.user._id };
    }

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
          });
          setCustomModal(null);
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
        setToast({ message, icon: "cross" });
      });
  };

  return (
    <div className="flex justify-center items-center w-full">
      {isLoaded ? (
        <div className="flex flex-col bg-[#5355e0] shadow-lg text-sm text-white py-7 sm:py-10 px-3 sm:px-10 md:px-6 lg:px-12 rounded-xl space-y-6 max-w-5xl">
          {itemFound ? (
            <>
              <div className="flex">
                <Link
                  to="/dashboard/inventory"
                  className="text-white flex items-center space-x-1 hover:underline"
                >
                  <span className="">
                    <IoMdArrowRoundBack size={27} className="" />
                  </span>
                  <span className="text-lg group-hover:underline">
                    Inventory List
                  </span>
                </Link>
              </div>
              <div className="flex group space-x-8 lg:space-x-20">
                <div className="flex-auto ml-3 sm:ml-5 flex space-y-[0.65rem] md:space-y-4 lg:space-y-5 flex-col">
                  <h4 className="text-lg xl:text-xl leading-snug font-semibold lg:font-bold text-gray-50 mb-[2px] sm:mb-[3px] my-0">
                    {itemObj.item}
                  </h4>
                  <div className="flex text-xs lg:text-sm flex-col items-start self-start space-x-0 sm:space-x-1 space-y-2 xl:space-y-3">
                    <span className="flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[2px] items-center">
                      <MdLocationPin size={19} />
                      <span className="">Location</span>
                    </span>
                    <ul className="flex flex-wrap">
                      {itemObj.placeToFind.map((place, i) => (
                        <li key={i} className="mr-2">
                          {
                            data.map.places.find(
                              (placeDoc) => placeDoc.value === place
                            ).name
                          }
                          {itemObj.placeToFind.length !== 0 &&
                            i !== itemObj.placeToFind.length - 1 &&
                            ","}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex text-xs lg:text-sm flex-col items-start self-start space-x-0 sm:space-x-1 space-y-2 xl:space-y-3">
                    <span className="flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[2px] items-center">
                      <MdOutlinePersonPinCircle size={19} />
                      <span className="">In&nbsp;charge</span>
                    </span>
                    <ul className="flex flex-wrap">
                      {itemObj.personInCharge.map((personDoc, i) => (
                        <li key={i} className="mr-2">
                          {personDoc.firstName} {personDoc.lastName}
                          {itemObj.personInCharge.length !== 0 &&
                            i !== itemObj.personInCharge.length - 1 &&
                            ","}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {approvedBorrowers.length !== 0 && (
                    <div className="flex items-start space-x-1 space-y-3 text-xs lg:text-sm flex-col">
                      <span className="flex bg-indigo-500 p-1 rounded pr-[7px] mr-1 space-x-[5px] items-center">
                        <GoRequestChanges
                          className="ml-[2px] mt-[3px]"
                          size={14}
                        />
                        <span className="">Borrowers</span>
                      </span>
                      <ul className="flex flex-col space-y-2">
                        {approvedBorrowers.map((borrowerDoc, i) => (
                          <li key={i} className="mr-2">
                            {borrowerDoc.firstName} {borrowerDoc.lastName}{" "}
                            <span className="font-extralight">
                              ({borrowerDoc.itemsToBorrowNum} items)
                            </span>
                            {/* {borrowers.length !== 0 && i !== borrowers.length - 1 && ","} */}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <span className="flex-none flex flex-col space-y-4 justify-between items-center h-full">
                  <img
                    src={`/qrcodes/${itemObj._id}.svg`}
                    className="bg-white w-16 h-16"
                    onClick={() =>
                      setCustomModal(
                        <div className="w-full flex flex-col items-center justify-center">
                          <img
                            src={`/qrcodes/${itemObj._id}.svg`}
                            className="bg-white w-72 h-72"
                          />
                          <span className="text-black">{itemObj.item}</span>
                        </div>
                      )
                    }
                  />
                  {Boolean(
                    itemObj.borrowers.find((borrowerObj) => {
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
                          <BorrowOrReturn
                            item={itemObj}
                            mode="return"
                            borrowCancelReturnHandler={
                              borrowCancelReturnHandler
                            }
                            userId={data.user._id}
                          />
                        );
                      }}
                      pill={true}
                      className="text-xs m-0 z-10"
                    >
                      Return
                    </Button>
                  ) : Boolean(
                      itemObj.borrowers.find((borrowerObj) => {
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
                          message: `Cancel borrow request for ${itemObj.item}?`,
                          primary: "Confirm",
                          handler: () => {
                            borrowCancelReturnHandler(itemObj, "cancel");
                          },
                        });
                      }}
                      pill={true}
                      className="text-xs m-0 z-10"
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
                            item={itemObj}
                            mode="borrow"
                            borrowCancelReturnHandler={
                              borrowCancelReturnHandler
                            }
                            userId={data.user._id}
                          />
                        );
                      }}
                      pill={true}
                      className="text-xs m-0 z-10"
                    >
                      Borrow
                    </Button>
                  )}
                  <span className="flex-none flex items-center">
                    <span className="flex flex-col justify-center items-center space-y-3 relative h-min">
                      {Boolean(
                        itemObj.personInCharge.find(
                          (personObj) => personObj._id === data.user._id
                        )
                      ) && (
                        <span
                          className={`bg-[#5355e0] absolute invisible -top-[4px] -right-[5px] group-hover:visible px-1 py-6 rounded-full z-10`}
                        >
                          <MdDeleteForever
                            className="w-10 h-10 text-red-300 hover:text-red-500"
                            onClick={() => {
                              setPopupModal({
                                message:
                                  "Are you sure you want to delete this item?",
                                variant: "danger",
                                primary: "Delete",
                                handler: () => {
                                  deleteItemHandler(itemObj);
                                },
                              });
                            }}
                          />
                        </span>
                      )}
                      <CircularProgress
                        min={0}
                        max={itemObj.totalItemsNum}
                        value={itemObj.borrowedItemsNum}
                      />
                      <span className="text-xs">
                        {itemObj.borrowedItemsNum}/{itemObj.totalItemsNum}
                      </span>
                    </span>
                  </span>
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center">
              <NotFound className="w-20 h-20 fill-white" />
              <h4>Item not found in the database</h4>
            </div>
          )}
        </div>
      ) : (
        <Loading />
      )}
      {isErrorOccured ? "An error occured" : ""}
    </div>
  );
};

export default InventoryItemPage;
