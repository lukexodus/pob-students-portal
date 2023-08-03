import React from "react";

const ItemStatus = ({ item, userId, ...props }) => {
  console.log("item", item);

  return (
    <div className="">
      <h3 className="mb-4 text-xl font-semibold text-gray-900 ">
        {item.item}
        <span className="bg-blue-100 text-blue-800 text-xl font-semibold mr-2 px-2 py-0.5 rounded dark:bg-blue-200 dark:text-blue-800 ml-2">
          Status
        </span>
      </h3>
      <h4>Description</h4>
      <div className="shadow-sm ring-1 ring-gray-300 ring-opacity-50 rounded-lg py-3 px-4 text-large">
        {item.description ? item.description : "No description yet..."}
      </div>
    </div>
  );
};

export default ItemStatus;
