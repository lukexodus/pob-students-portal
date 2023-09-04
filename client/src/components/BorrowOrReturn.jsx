import React, { useState, useEffect } from "react";
import { useForm, processFormState } from "./hooks/formHook";
import Input from "./Input";
import Button from "./Button";
import { useToast } from "./contexts/ToastContext";
import { capitalizeFirstLetter } from "../utils/utils";

const BorrowOrReturn = ({
  item,
  mode,
  borrowCancelReturnHandler,
  userId,
  ...props
}) => {
  const { setToast } = useToast();
  const [borrowedItemsNum, setBorrowedItemsNum] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [remarksCharsLength, setRemarksCharsLength] = useState(0);

  const [formState, inputHandler] = useForm({
    itemsToBorrowNum: { value: 1 },
    remarks: { value: "" },
  });

  useEffect(() => {
    if (mode === "return") {
      setBorrowedItemsNum(
        item.borrowers.find((borrowerObj) => borrowerObj._id === userId)
          .itemsToBorrowNum
      );
    }
  }, []);

  useEffect(() => {
    console.log("formState.inputs", formState.inputs);
    setRemarksCharsLength(
      formState.inputs.remarks.value ? formState.inputs.remarks.value.length : 0
    );
  }, [formState.inputs]);

  const submitHandler = () => {
    const itemsToBorrowNum = formState.inputs.itemsToBorrowNum.value;
    const remarks = formState.inputs.remarks.value;
    if (!itemsToBorrowNum || itemsToBorrowNum < 1) {
      setToast({
        message: "Number can't be zero or a negative value",
        icon: "cross",
      });
      return;
    }
    if (
      (mode === "borrow" || mode === "borrowAdd") &&
      itemsToBorrowNum > item.totalItemsNum - item.borrowedItemsNum
    ) {
      setToast({
        message: `You can only borrow at most ${
          item.totalItemsNum - item.borrowedItemsNum
        } item/s`,
        icon: "cross",
      });
      return;
    }

    if (mode === "return") {
      if (itemsToBorrowNum > borrowedItemsNum) {
        setToast({
          message: `${
            props.manageContext ? "User" : "You"
          } can only return at most ${borrowedItemsNum} item/s`,
          icon: "cross",
        });
        return;
      }
      if (remarks.length > 600) {
        setToast({
          message: "Remarks cannot exceed 600 characters",
          icon: "cross",
        });
        return;
      }
    }

    setIsProcessing(true);

    const queryPayload = { itemObj: item, mode, itemsToBorrowNum, userId };
    if (remarks) {
      queryPayload.remarks = remarks;
    }
    borrowCancelReturnHandler(queryPayload);
  };

  return (
    <>
      <h3 className="mb-4 text-xl font-medium text-gray-900 ">
        {mode === "borrowAdd" ? (
          <>
            Borrow{" "}
            <span className="underline underline-offset-3 decoration-3 decoration-blue-400 dark:decoration-blue-600">
              More
            </span>
          </>
        ) : (
          capitalizeFirstLetter(mode)
        )}{" "}
        {item.item}
        {props.borrowerDoc ? (
          <span className="font-light">
            {` (${props.borrowerDoc.firstName} ${props.borrowerDoc.lastName})`}
          </span>
        ) : (
          ""
        )}
      </h3>
      <form className="space-y-6">
        <Input
          element="input"
          id="itemsToBorrowNum"
          name="itemsToBorrowNum"
          type="number"
          label={`Number of items to ${
            mode === "borrowAdd" ? "borrow" : mode
          } ${
            mode === "return"
              ? `(${borrowedItemsNum} borrowed)`
              : mode === "borrow" || mode === "borrowAdd"
              ? `(${item.totalItemsNum - item.borrowedItemsNum} available)`
              : ""
          }`}
          labelStyle="block mb-2 text-sm font-medium text-gray-900"
          onInput={inputHandler}
          size="normalEven"
          variant="simple"
          defaultValue={borrowedItemsNum}
        />
        {mode === "return" ? (
          <div>
            <Input
              element="textarea"
              id="remarks"
              name="remarks"
              label={`Remarks (Optional)`}
              labelStyle="block mb-2 text-sm font-medium text-gray-900"
              onInput={inputHandler}
              size="normalEven"
              variant="simple"
              placeholder="Describe the status of the items..."
            />
            <div className="text-xs font-light w-full flex justify-end items-center">
              <span className="">{remarksCharsLength}/600</span>
            </div>
          </div>
        ) : (
          ""
        )}
        <Button
          variant="blue"
          className="w-full"
          onClick={() => {
            submitHandler();
          }}
          disabled={isProcessing}
        >
          {mode === "borrowAdd"
            ? "Borrow More"
            : `${capitalizeFirstLetter(mode)} Item`}
        </Button>
      </form>
    </>
  );
};

export default BorrowOrReturn;
