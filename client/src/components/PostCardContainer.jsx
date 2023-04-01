import React, { useState, useEffect, useRef } from "react";
import PostCard from "./PostCard";
import axios from "axios";
import useUpdateEffect from "./hooks/useUpdateEffect";
import { useToast } from "./contexts/ToastContext";
import { NODE_ENV } from "../config/config";

const PostCardContainer = ({
  post,
  i,
  setPostsRefetch,
  setIsRefetchingPost,
  ...props
}) => {
  const [postRefetch, setPostRefetch] = useState(null);
  const [postDoc, setPost] = useState(post);
  const [isRefetchedPostReady, setIsRefetchedPostReady] = useState(true);

  const { setToast } = useToast();
  const effectRan = useRef(false);

  useUpdateEffect(() => {
    if (effectRan.current === true || NODE_ENV !== "development") {
      setIsRefetchedPostReady(false);
      axios
        .get("/api/v1/post", {
          params: { _id: postDoc._id, mode: "post refetch" },
        })
        .then((res) => {
          if (res.data.success) {
            setPost(res.data.post);
            setIsRefetchedPostReady(true);
          } else {
            setToast({ message: res.data.msg, icon: "cross" });
          }
        })
        .catch((err) => {
          console.log("Error refetching post");
          console.error(err);
        });
    }

    return () => {
      effectRan.current = true;
    };
  }, [postRefetch]);

  return (
    <PostCard
      post={postDoc}
      i={i}
      setPostsRefetch={setPostsRefetch}
      setPostRefetch={setPostRefetch}
      isRefetchedPostReady={isRefetchedPostReady}
      setIsRefetchingPost={setIsRefetchingPost}
    />
  );
};

export default PostCardContainer;
