import React, { useEffect, useState } from "react";
import Badge from "./Badge";
import axios from "axios";
import { useToast } from "./contexts/ToastContext";

import { GrHostMaintenance } from "react-icons/gr";
import { GiAutoRepair } from "react-icons/gi";
import { SlMagnifierRemove } from "react-icons/sl";
import { MdBrokenImage } from "react-icons/md";

import Spinner from "./Spinner";

const ItemStatus = ({ item, userId, ...props }) => {
  const [itemDoc, setItemDoc] = useState(null);
  const [isItemReady, setIsItemReady] = useState(false);

  const { setToast } = useToast();

  useEffect(() => {
    axios
      .get("/api/v1/inventory", { params: { mode: "status", _id: item._id } })
      .then((res) => {
        if (res.data.success) {
          setItemDoc(res.data.inventoryItem);
          setIsItemReady(true);
          console.log("itemDoc", res.data.inventoryItem);
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Failed to fetch item status");
        console.error(err);
        setToast({ message: "Failed to fetch item status", icon: "cross" });
        setToast({ message: "An error occured", icon: "cross" });
      });
  }, []);

  return (
    <div className="pb-2">
      {isItemReady ? (
        <>
          <h3 className="mb-4 text-xl font-semibold text-gray-900 ">
            {item.item}
            <span className="bg-blue-100 text-blue-800 text-xl font-semibold mr-2 px-2 py-0.5 rounded dark:bg-blue-200 dark:text-blue-800 ml-2">
              Status
            </span>
          </h3>
          <div className="shadow-sm ring-1 ring-gray-300 ring-opacity-50 rounded-lg py-3 px-4 text-large">
            {itemDoc.description ? (
              itemDoc.description
            ) : (
              <span className="font-light opacity-70">
                No description yet...
              </span>
            )}
          </div>
          <div className="mt-1 px-2">
            <Badge
              icon={<GrHostMaintenance size={14} />}
              color="green"
              className="mt-2 mr-2"
            >
              {itemDoc.underMaintenanceNum} under maintenance
            </Badge>
            <Badge
              icon={<GiAutoRepair size={16} />}
              color="yellow"
              className="mt-2 mr-2"
            >
              {itemDoc.inRepairNum} in repair
            </Badge>
            <Badge
              icon={<SlMagnifierRemove size={15} />}
              color="dark"
              className="mt-2 mr-2"
            >
              {itemDoc.lostNum} lost
            </Badge>
            <Badge
              icon={<MdBrokenImage size={16} />}
              color="red"
              className="mt-2 mr-2"
            >
              {itemDoc.damagedNum} damaged
            </Badge>
          </div>
        </>
      ) : (
        <Spinner />
      )}
    </div>
  );
};

export default ItemStatus;
