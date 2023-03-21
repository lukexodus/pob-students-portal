import React, { useState, useEffect } from "react";
import { useCustomModal } from "./contexts/CustomModalContext";
import { useToast } from "./contexts/ToastContext";
import { MdOutlineAdd } from "react-icons/md";
import AddItem from "./AddItem";
import LinkButton from "./LinkButton";
import { useData } from "./contexts/DataContext";

const InventoryList = () => {
  const { setToast } = useToast();
  const { setCustomModal } = useCustomModal();

  const { data } = useData();

  return (
    <div className="flex flex-col space-y-4">
      <div className="flex flex-row justify-between">
        <h2>Inventory List</h2>
        {["admin", "superadmin"].includes(data.user.role) && (
          <span className="flex space-x-1 self-end group">
            <span className="flex justify-center items-center">
              <MdOutlineAdd size={22} className="text-white" />
            </span>
            <h5
              className="my-0 group-hover:underline"
              onClick={() => setCustomModal(<AddItem />)}
            >
              Add Item
            </h5>
          </span>
        )}
      </div>
    </div>
  );
};

export default InventoryList;
