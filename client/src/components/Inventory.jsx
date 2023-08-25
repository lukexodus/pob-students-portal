import React, { useState, useEffect } from "react";
import PageFallback1 from "./PageFallback1";
import { useToast } from "./contexts/ToastContext";
import LinkButton from "./LinkButton";
import ButtonGroup from "./ButtonGroup";
import { useData } from "./contexts/DataContext";
import ScanInventory from "./ScanInventory";
import BorrowedItems from "./BorrowedItems";
import InventoryList from "./InventoryList";
import ManageItems from "./ManageItems";
import OverviewInventory from "./OverviewInventory";

import { MdInventory2 } from "react-icons/md";
import ScrollToTopButton from "./ScrollToTopButton";

const options = [
  {
    name: "Inventory List",
    value: "inventoryList",
  },
  {
    name: "Scan",
    value: "scan",
  },
  {
    name: "Borrowed",
    value: "borrowedItems",
  },
];

let manageTabAdded = false;

const Sections = () => {
  const { setToast } = useToast();
  const [tab, setTab] = useState("inventoryList");

  const { data } = useData();
  const [isLocalDataReady, setIsLocalDataReady] = useState(false);

  useEffect(() => {
    if (data) {
      setIsLocalDataReady(true);
      if (!manageTabAdded && ["admin", "superadmin"].includes(data.user.role)) {
        options.push({
          name: "Manage",
          value: "manage",
        });
        options.push({
          name: "Overview",
          value: "overview",
        });
        manageTabAdded = true;
      }
    }
  }, [data]);

  return (
    <>
      {isLocalDataReady ? (
        <div className="flex flex-col space-y-10 relative">
          <div className="flex flex-col space-y-1">
            <h1 className="flex space-x-3 md:space-x-4">
              <span className="my-0 py-0">
                <MdInventory2 />
              </span>
              <span>Inventory</span>
            </h1>
            <ButtonGroup options={options} stateHandler={setTab} state={tab} />
          </div>
          {tab === "scan" ? <ScanInventory /> : ""}
          {tab === "manage" ? <ManageItems /> : ""}
          {tab === "inventoryList" ? <InventoryList /> : ""}
          {tab === "borrowedItems" ? <BorrowedItems /> : ""}
          {tab === "overview" ? <OverviewInventory /> : ""}
          <ScrollToTopButton
            className="fixed bottom-5 right-5 opacity-70"
            bgColor="bg-indigo-100"
            arrowColor="fill-zinc-400 stroke-zinc-400"
          />
        </div>
      ) : (
        <PageFallback1 />
      )}
    </>
  );
};

export default Sections;
