import { useState, useEffect } from "react";

export default function useSelectAll() {
  const [inputState, setInputState] = useState(null);
  const [selectAllValue, setSelectAllValue] = useState(false);

  useEffect(() => {
    if (inputState) {
      const values = Object.values(inputState);
      if (values.some((_) => _ === false)) {
        setSelectAllValue(false);
      } else if (values.every((_) => _ === true)) {
        setSelectAllValue(true);
      }
    }
  }, [inputState]);

  const selectHandler = (id) => {
    setInputState((prevState) => {
      return { ...prevState, [id]: !prevState[id] };
    });
  };

  const selectAllHandler = (event) => {
    if (event.target.checked) {
      for (const key in inputState) {
        inputState[key] = true;
      }
    } else {
      for (const key in inputState) {
        inputState[key] = false;
      }
    }
    setSelectAllValue((prev) => !prev);
  };

  return [
    inputState,
    setInputState,
    selectAllValue,
    selectHandler,
    selectAllHandler,
  ];
}
