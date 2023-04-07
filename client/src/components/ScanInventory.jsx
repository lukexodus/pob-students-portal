import React, { useEffect, useState, useCallback } from "react";
import { useToast } from "./contexts/ToastContext";
import { QrcodeScanner } from "./QrcodeScanner";
import axios from "axios";
import { sanitizeString } from "../utils/utils";
import InventoryItem from "./InventoryItem";

import NotFound from "./svgs/NotFound";

const Scan = () => {
  document.title = `Scan QR Code`;
  const [lastScannedCode, setLastScannedCode] = useState("");
  const { setToast } = useToast();
  const [itemFound, setItemFound] = useState(false);
  const [itemObj, setItemObj] = useState(null);

  useEffect(() => {
    if (lastScannedCode && typeof lastScannedCode === "string") {
      axios
        .get("/api/v1/inventory", {
          params: { mode: "one", _id: sanitizeString(lastScannedCode) },
        })
        .then((res) => {
          if (res.data.success) {
            setItemObj(res.data.inventoryItem);
            setItemFound(true);
          } else {
            setItemFound(false);
            setItemObj(null);
          }
        })
        .catch((err) => {
          console.log("Failed to fetch inventory items");
          console.error(err);
        });
    }
  }, [lastScannedCode]);

  const handleCodeScanned = useCallback((code) => {
    setLastScannedCode(code);
  }, []);

  return (
    <div className="flex flex-col space-y-3">
      <h2>Scan</h2>
      <div className="flex flex-col space-y-3 2xl:flex-row 2xl:space-x-3">
        <div className="px-2 py-4 flex-none w-full">
          <QrcodeScanner onCodeScanned={handleCodeScanned} />
        </div>
        <div className="flex flex-col space-y-3 items-center justify-center w-full flex-auto max-w-[580px] 2xl:max-w-full">
          {lastScannedCode ? (
            itemFound ? (
              <InventoryItem item={itemObj} />
            ) : (
              <>
                <NotFound className="w-20 h-20 fill-white" />
                <h4>Item not found in the database</h4>
              </>
            )
          ) : (
            ""
          )}
        </div>
      </div>
    </div>
  );
};

export default Scan;
