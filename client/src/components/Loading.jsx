import React from "react";
import Spinner from "./Spinner";

const Loading = () => {
  return (
    <div className="flex flex-col items-center justify-center h-full">
      <Spinner />
      <h4>Loading...</h4>
    </div>
  );
};

export default Loading;
