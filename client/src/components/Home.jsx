import React, { useEffect, useState, lazy, Suspense, useRef } from "react";
import { useData } from "./contexts/DataContext";
import Events from "./Events";
import { useCustomModal } from "./contexts/CustomModalContext";
import Button from "./Button";
import Spinner from "./Spinner";
import Input from "./Input";
import Loading from "./Loading";
import Avatar from "./Avatar";
import axios from "axios";
import PostCardContainer from "./PostCardContainer";
import useUpdateEffect from "./hooks/useUpdateEffect";
import AnnouncementsGlobal from "./AnnouncementsGlobal";
import Tabs2 from "./Tabs2";
import ScrollToTopButton from "./ScrollToTopButton";

import { TfiAnnouncement } from "react-icons/tfi";
import { IoCalendar } from "react-icons/io5";
import { NODE_ENV } from "../config/config";

const AddPost = lazy(() => import("./AddPost"));

const tabs = [
  {
    value: "announcements",
    name: (
      <span className="flex space-x-2 items-center justify-center">
        <TfiAnnouncement size={22} />
        <span className="">Announcements</span>
      </span>
    ),
  },
  {
    value: "events",
    name: (
      <span className="flex space-x-2 items-center justify-center">
        <IoCalendar size={21} />
        <span className="">Events</span>
      </span>
    ),
  },
];

const Home = ({ ...props }) => {
  const [isAddPostOpen, setIsAddPostOpen] = useState(false);
  const [canAddPost, setCanAddPost] = useState(false);
  const [previousLastId, setPreviousLastId] = useState(null);
  const [loadMore, setLoadMore] = useState(false);
  const [noMoreItems, setNoMoreItems] = useState(false);
  const [isPostsReady, setIsPostsReady] = useState(false);
  const [posts, setPosts] = useState([]);
  const [initialFetchFinished, setInitialFetchFinished] = useState(false);
  const [refetchTriggered, setRefetchTriggered] = useState(false);
  const [tab, setTab] = useState("announcements");
  const [postsRefetch, setPostsRefetch] = useState(false);

  let noMoreItemsRef = useRef(false);

  const { data } = useData();
  const { setCustomModal } = useCustomModal();

  useEffect(() => {
    const handleScroll = () => {
      // console.log(
      //   "document.documentElement.scrollTop",
      //   document.documentElement.scrollTop
      // );
      // console.log(
      //   "document.documentElement.clientHeight",
      //   document.documentElement.clientHeight
      // );
      // console.log(
      //   "document.documentElement.scrollHeight",
      //   document.documentElement.scrollHeight
      // );

      // console.log(
      //   `${
      //     document.documentElement.scrollTop +
      //     document.documentElement.clientHeight
      //   } >= ${document.documentElement.scrollHeight - 500}`
      // );
      if (
        !noMoreItemsRef.current &&
        document.documentElement.scrollTop +
          document.documentElement.clientHeight >=
          document.documentElement.scrollHeight - 1000
      ) {
        // console.log("noMoreItemsRef.current", noMoreItemsRef.current);
        setLoadMore((prev) => !prev);
        setRefetchTriggered(true);
        setTimeout(setRefetchTriggered(false), 2000);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const getPostsEffectRan = useRef(false);

  useUpdateEffect(() => {
    if (getPostsEffectRan.current === true || NODE_ENV === "development") {
      let params = {};
      if (posts.length !== 0) {
        params = { ...params, previousLastId };
      }
      axios
        .get("/api/v1/posts", { params: params })
        .then((res) => {
          if (res.data.success) {
            setPosts(posts.concat(res.data.posts));
            setIsPostsReady(true);
            setInitialFetchFinished(true);
            console.log("res.data.posts.length", res.data.posts.length);
            if (res.data.posts.length < 10) {
              setNoMoreItems(true);
              noMoreItemsRef.current = true;
            } else {
              setPreviousLastId(res.data.posts[res.data.posts.length - 1]._id);
            }
          } else {
            setToast({ message: res.data.msg, icon: "cross" });
          }
        })
        .catch((err) => {
          console.log("Error fetching posts");
          console.error(err);
        });
    }
    return () => {
      getPostsEffectRan.current = true;
    };
  }, [loadMore]);

  useUpdateEffect(() => {
    setIsPostsReady(false);
    axios
      .get("/api/v1/posts", { params: {} })
      .then((res) => {
        if (res.data.success) {
          setPosts(res.data.posts);
          setIsPostsReady(true);
          setInitialFetchFinished(true);
          if (res.data.posts.length < 10) {
            setNoMoreItems(true);
            noMoreItemsRef.current = true;
          } else {
            setPreviousLastId(res.data.posts[res.data.posts.length - 1]._id);
          }
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((err) => {
        console.log("Error refetching posts");
        console.error(err);
      });
  }, [postsRefetch]);

  useEffect(() => {
    if (data) {
      if (["admin", "superadmin"].includes(data.user.role)) {
        setCanAddPost(true);
      }
    }
  }, [data]);

  useUpdateEffect(() => {
    console.log("posts", posts);
  }, [posts]);

  return (
    <div className={`flex flex-col space-y-5 w-full items-center`}>
      {/* <ScrollToTopButton /> */}
      <div className="w-full bg-white mt-5 shadow-sm flex flex-col items-center max-w-2xl sm:rounded-lg">
        <Tabs2 options={tabs} state={tab} stateHandler={setTab} className="" />
        <div className="w-full border-t-[1px] border-gray-300 p-3">
          {tab === "announcements" ? (
            <AnnouncementsGlobal bgBehindColor="white" />
          ) : tab === "events" ? (
            <Events bgBehindColor="white" showHeader={false} />
          ) : (
            ""
          )}
        </div>
      </div>
      {canAddPost ? (
        <>
          {localStorage.getItem("data") && !isAddPostOpen ? (
            <div className="w-full bg-white mt-5 shadow-sm flex space-x-2 items-center px-3 py-1 max-w-2xl sm:rounded-lg">
              <Avatar user={data.user} />
              <Input
                element="input"
                id="addPost"
                name="addPost"
                type="text"
                variant="onWhite"
                onInput={() => {}}
                size="mid"
                pill={true}
                onClick={() => {
                  setIsAddPostOpen(true);
                }}
                className="cursor-pointer hover:bg-gray-200"
                placeholder={`What's up at GARSHS, ${data.user.firstName}?`}
              />
            </div>
          ) : (
            <></>
          )}
          {isAddPostOpen ? (
            <Suspense
              fallback={
                <div className="flex items-center justify-center w-full h-full mt-5 py-5">
                  <Spinner />
                </div>
              }
            >
              <AddPost
                hideAddPost={() => {
                  setIsAddPostOpen(false);
                }}
                className="mt-5 shadow-sm max-w-2xl"
                setPostsRefetch={setPostsRefetch}
              />
            </Suspense>
          ) : (
            <></>
          )}
        </>
      ) : (
        <></>
      )}

      {isPostsReady ? (
        posts.length !== 0 ? (
          <>
            {posts.map((post, i) => {
              return (
                <PostCardContainer
                  post={post}
                  i={i}
                  setPostsRefetch={setPostsRefetch}
                />
              );
            })}
          </>
        ) : (
          <>No posts yet</>
        )
      ) : (
        <Spinner />
      )}

      {refetchTriggered && !noMoreItems ? <Spinner /> : <></>}

      {initialFetchFinished && noMoreItems ? (
        <div>You've reached the end!</div>
      ) : (
        <></>
      )}
      {/* <Events />
      {/* <ScheduleInput/> */}
      {/* <div>
        <p>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
          eiusmod tempor incididunt ut labore et dolore magna aliqua. Enim nunc
          faucibus a pellentesque sit amet porttitor eget. Et egestas quis ipsum
          suspendisse ultrices gravida dictum fusce. Ullamcorper morbi tincidunt
          ornare massa eget egestas. Duis convallis convallis tellus id. Est
          ultricies integer quis auctor elit sed vulputate. Morbi leo urna
          molestie at elementum. Nunc id cursus metus aliquam. Adipiscing
          tristique risus nec feugiat in. Sed faucibus turpis in eu. Erat
          imperdiet sed euismod nisi.
        </p>
        <br />
        <p>
          Egestas dui id ornare arcu. Feugiat scelerisque varius morbi enim.
          Semper eget duis at tellus at urna. Sed egestas egestas fringilla
          phasellus faucibus scelerisque eleifend donec. Ac tortor vitae purus
          faucibus ornare suspendisse sed nisi. Ut sem viverra aliquet eget sit
          amet tellus cras adipiscing. Ac tortor dignissim convallis aenean et
          tortor at risus. Fermentum et sollicitudin ac orci phasellus egestas
          tellus rutrum. Tristique senectus et netus et. Tortor condimentum
          lacinia quis vel eros donec ac odio tempor. Vestibulum lectus mauris
          ultrices eros in cursus turpis massa tincidunt. Nulla facilisi nullam
          vehicula ipsum a arcu cursus vitae. Arcu dictum varius duis at
          consectetur lorem donec massa.
        </p>
        <br />
        <p>
          Eu scelerisque felis imperdiet proin fermentum leo. Erat imperdiet sed
          euismod nisi porta lorem mollis aliquam. In hac habitasse platea
          dictumst vestibulum rhoncus. Tempus quam pellentesque nec nam. Lectus
          nulla at volutpat diam ut venenatis tellus. Vestibulum lorem sed risus
          ultricies tristique nulla aliquet enim tortor. Enim ut tellus
          elementum sagittis vitae et leo duis ut. Augue interdum velit euismod
          in pellentesque massa placerat duis ultricies. Amet consectetur
          adipiscing elit duis tristique sollicitudin nibh sit amet. Mauris in
          aliquam sem fringilla. Urna et pharetra pharetra massa massa ultricies
          mi quis. Donec ultrices tincidunt arcu non sodales neque sodales.
        </p>
        <br />
        <p>
          Turpis massa tincidunt dui ut ornare lectus sit amet. Arcu bibendum at
          varius vel pharetra vel turpis nunc. Urna porttitor rhoncus dolor
          purus non enim praesent elementum. Neque laoreet suspendisse interdum
          consectetur. Nisl nisi scelerisque eu ultrices vitae auctor. Tellus at
          urna condimentum mattis pellentesque id. Massa sed elementum tempus
          egestas. Pharetra pharetra massa massa ultricies. Quis ipsum
          suspendisse ultrices gravida. Hendrerit gravida rutrum quisque non
          tellus orci ac auctor augue. Nibh cras pulvinar mattis nunc sed. In
          nulla posuere sollicitudin aliquam ultrices sagittis orci a
          scelerisque. Ac turpis egestas sed tempus urna et pharetra pharetra
          massa. Mauris vitae ultricies leo integer malesuada nunc. Rhoncus est
          pellentesque elit ullamcorper dignissim cras tincidunt lobortis
          feugiat.
        </p>
        <br />
        <p>
          Vulputate eu scelerisque felis imperdiet proin fermentum leo vel orci.
          Pharetra pharetra massa massa ultricies mi quis hendrerit. Nisi quis
          eleifend quam adipiscing vitae proin sagittis. Eu lobortis elementum
          nibh tellus. Ornare lectus sit amet est placerat in egestas erat.
          Interdum consectetur libero id faucibus nisl tincidunt eget nullam
          non. Donec pretium vulputate sapien nec sagittis aliquam malesuada
          bibendum arcu. Lacus suspendisse faucibus interdum posuere lorem. Eget
          mauris pharetra et ultrices neque ornare aenean euismod. Euismod
          elementum nisi quis eleifend quam adipiscing vitae proin. Amet mauris
          commodo quis imperdiet massa tincidunt nunc. Blandit cursus risus at
          ultrices. Elit sed vulputate mi sit amet. Orci dapibus ultrices in
          iaculis nunc. Nisl purus in mollis nunc sed. Vestibulum morbi blandit
          cursus risus.
        </p>
        <br />
      </div> */}
    </div>
  );
};

export default Home;
