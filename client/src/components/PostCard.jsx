import React from "react";
import Carousel from "./Carousel";
import Avatar from "./Avatar";
import { useData } from "./contexts/DataContext";
import { isValidObjectIdString } from "../utils/utils";

import { AiOutlineLike } from "react-icons/ai";
import { AiOutlineComment } from "react-icons/ai";
import { RiShareForwardLine } from "react-icons/ri";

const PostCard = ({ post, ...props }) => {
  const { data } = useData();
  let userIsTheAuthor = false;
  if (isValidObjectIdString(post.postAs)) {
    userIsTheAuthor = true;
  }

  let src;
  let path;
  if (userIsTheAuthor) {
    src = post.author;
    path = "/user/";
  } else {
    src = {
      ext: "png",
      _id: post.postAs,
      firstName: post.postAs,
      hasProfilePic: true,
    };
    path = "/";
  }

  const images = [];

  const createdDate = new Date(post.createdDateTime);
  const options = { month: "short", day: "numeric" };
  const dateString = createdDate.toLocaleString("en-US", options);

  if (post.images.length === 0) {
    images.push({ image: `/posts/image-placeholder-1.svg` });
  } else {
    for (const imageFilename of post.images) {
      images.push({ image: `/posts/images/${imageFilename}` });
    }
  }

  return (
    <div
      className="bg-white w-full shadow-sm pt-1 pb-2 max-w-2xl sm:rounded-lg flex flex-col space-y-1"
      key={props.key}
    >
      <div className="flex flex-col space-y-[0.5rem] px-4 py-2">
        <div className="flex space-x-[0.6rem]">
          <span className="flex justify-center items-start pt-[0.1rem] flex-none">
            <Avatar user={src} path={path} className="" />
          </span>
          <div className="flex flex-col w-full">
            <h5 className="my-0 py-0  w-full font-semibold">
              {userIsTheAuthor
                ? `${data.user.firstName} ${data.user.lastName}`
                : data.map.orgs.find((obj) => obj.value === post.postAs).name}
            </h5>
            <div className=" w-full text-xs">{dateString}</div>
          </div>
          <div className=" flex items-center justify-between"></div>
        </div>
        <div className="">
          Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
          eiusmod tempor incididunt ut labore et dolore magna aliqua. Enim nunc
          faucibus a pellentesque sit amet porttitor eget. Et egestas quis ipsum
          suspendisse ultrices gravida dictum fusce. Ullamcorper morbi tincidunt
          ornare massa eget egestas. Duis convallis convallis tellus id.
        </div>
      </div>
      <Carousel images={images} />
      <div className=" flex flex-col divide-y-[0.4px] space-y-1 px-4">
        <div className="flex justify-between items-center pt-2 pb-[0.3rem]">
          <span>2.3K</span>
          <span>121 518</span>
        </div>
        <div className="flex items-center justify-around font-medium text-gray-600 pt-1">
          <span className="hover:bg-gray-100 py-1 px-4 flex-auto text-center mx-1 rounded-md cursor-pointer flex space-x-2 items-center justify-center">
            <AiOutlineLike size={20} />
            <span>Like</span>
          </span>
          <span className="hover:bg-gray-100 py-1 px-4 flex-auto text-center mx-1 rounded-md cursor-pointer flex space-x-2 items-center justify-center">
            <AiOutlineComment size={20} />
            <span>Comment</span>
          </span>
          <span className="hover:bg-gray-100 py-1 px-4 flex-auto text-center mx-1 rounded-md cursor-pointer flex space-x-2 items-center justify-center">
            <RiShareForwardLine size={20} />
            <span>Share</span>
          </span>
        </div>
      </div>
    </div>
  );
};

export default PostCard;
