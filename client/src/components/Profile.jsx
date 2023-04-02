import React, { useState, useEffect, useRef } from "react";
import PageFallback1 from "./PageFallback1";
import Input from "./Input";
import Button from "./Button";
import { useData } from "./contexts/DataContext";
import axios from "axios";
import { useToast } from "./contexts/ToastContext";
import Avatar from "./Avatar";
import { usePopupModal } from "./contexts/PopupModalContext";

const Profile = () => {
  document.title = `Profile`;

  const [isLocalDataReady, setIsLocalDataReady] = useState(false);

  const { data } = useData();
  const { setToast } = useToast();
  const { setPopupModal } = usePopupModal();

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (data) {
      setIsLocalDataReady(true);
    }
  }, [data]);

  const uploadProfilePicHandler = () => {
    let imageFile;
    if (fileInputRef.current) {
      imageFile = fileInputRef.current?.files[0];
      if (!imageFile) {
        setToast({ icon: "cross", message: "Please upload a file" });
        return;
      }
    } else {
      setToast({ icon: "cross", message: "An error occured" });
      return;
    }

    setToast(null);

    console.log("imageFile", imageFile);

    axios
      .post(
        "/api/v1/profile-pic",
        { imageFile },
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      )
      .then((res) => {
        if (res.data.success) {
          setToast({ message: res.data.msg, icon: "check", lifetime: 5000 });
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((error) => {
        console.log("Failed to add post");
        console.error(error);
      });
  };

  const removeProfilePicHandler = () => {
    axios
      .delete("/api/v1/profile-pic")
      .then((res) => {
        if (res.data.success) {
          setToast({ message: res.data.msg, icon: "check", lifetime: 5000 });
        } else {
          setToast({ message: res.data.msg, icon: "cross" });
        }
      })
      .catch((error) => {
        console.log("Failed to remove profile picture");
        console.error(error);
      });
  };

  return (
    <>
      {isLocalDataReady ? (
        <>
          <h1>Profile</h1>
          <div className="flex flex-col space-y-7 rounded-lg">
            <div className="cursor-pointer flex flex-col space-y-4 border-indigo-300 border-opacity-50 border-2 p-5 lg:p-6 xl:p-8 shadow-lg rounded-lg">
              <label htmlFor="fileInput" className="">
                <h3 className="my-0">Profile Picture</h3>
              </label>
              <div className="py-1">
                <hr className="opacity-40" />
              </div>
              {!data.user.hasProfilePic ? (
                <div className="flex justify-between items-center space-x-3">
                  <Avatar user={data.user} className="flex-none" />
                  <div className="flex space-x-3 items-center">
                    <Input
                      id="fileInput"
                      name="fileInput"
                      element="input"
                      accept="image/*"
                      type="file"
                      ref={fileInputRef}
                      variant="simple"
                      size="small"
                      onInput={() => {}}
                      className="max-w-xs"
                    />
                    <Button
                      variant="secondary"
                      size="small"
                      className="h-min"
                      onClick={() => {
                        uploadProfilePicHandler();
                      }}
                    >
                      Upload
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-between items-center space-x-3">
                  <Avatar user={data.user} />
                  <div className="flex space-x-2 items-center">
                    <Button
                      variant="secondary"
                      size="small"
                      className="h-min"
                      onClick={() => {
                        setPopupModal({
                          message:
                            "Are you sure you want to remove your profile picture?",
                          variant: "danger",
                          primary: "Remove",
                          handler: () => {
                            removeProfilePicHandler();
                          },
                        });
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              )}
            </div>
            <div className="cursor-pointer flex flex-col space-y-4 border-indigo-300 border-opacity-50 border-2 p-5 lg:p-6 xl:p-8 shadow-lg rounded-lg">
              <label htmlFor="fileInput" className="">
                <h3 className="my-0">Personal Info</h3>
              </label>
              <div className="py-1">
                <hr className="opacity-40" />
              </div>
            </div>
          </div>
        </>
      ) : (
        <PageFallback1 />
      )}
    </>
  );
};

export default Profile;
