import React, { useEffect, useState, useCallback } from "react";
import { useToast } from "./contexts/ToastContext";
import { QrcodeScanner } from "./QrcodeScanner";

const Scan = () => {
  const [lastScannedCode, setLastScannedCode] = useState("");
  const { setToast } = useToast();

  const handleCodeScanned = useCallback((code) => {
    setLastScannedCode(code);
  }, []);

  return (
    <div>
      <h2>Scan</h2>
      <div className="px-2 py-4">
        <QrcodeScanner onCodeScanned={handleCodeScanned} />
      </div>
      <div className="flex justify-center">
        {lastScannedCode && (
          <span className="px-2 py-1 rounded bg-sky-400 text-white">
            {lastScannedCode}
          </span>
        )}
      </div>
    </div>
  );
};

export default Scan;
