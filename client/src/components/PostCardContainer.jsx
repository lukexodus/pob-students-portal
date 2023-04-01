import React, { useState } from "react";
import PostCard from "./PostCard";
import axios from "axios";
import useUpdateEffect from "./hooks/useUpdateEffect";
import { useToast } from "./contexts/ToastContext";

const PostCardContainer = ({ post, i, setPostsRefetch, ...props }) => {
  const [postRefetch, setPostRefetch] = useState(false);
  const [postDoc, setPost] = useState(post);
  const [isRefetchedPostReady, setIsRefetchedPostReady] = useState(true);

  const { setToast } = useToast();

  useUpdateEffect(() => {
    setIsRefetchedPostReady(false);
    axios
      .get("/api/v1/post", { params: { _id: postDoc._id } })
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
  }, [postRefetch]);

  return (
    <PostCard
      post={postDoc}
      i={i}
      setPostsRefetch={setPostsRefetch}
      setPostRefetch={setPostRefetch}
      isRefetchedPostReady={isRefetchedPostReady}
    />
  );
};

export default PostCardContainer;
