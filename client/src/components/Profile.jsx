import React, { useState, useEffect, useRef } from "react";
import PageFallback1 from "./PageFallback1";
import Input from "./Input";
import Button from "./Button";
import { useData } from "./contexts/DataContext";
import axios from "axios";
import { useToast } from "./contexts/ToastContext";

const Profile = () => {
  const [isLocalDataReady, setIsLocalDataReady] = useState(false);

  const { data } = useData();
  const { setToast } = useToast();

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

  return (
    <>
      {isLocalDataReady ? (
        <div className="flex flex-col space-y-3">
          <h1>Profile</h1>
          <div className="cursor-pointer flex flex-col space-y-1 ">
            <label htmlFor="fileInput" className="">
              <h3>Profile Picture</h3>
            </label>
            {!data.user.hasProfilePic ? (
              <div className="flex justify-between items-center space-x-3">
                <Input
                  id="fileInput"
                  name="fileInput"
                  element="input"
                  accept="image/*"
                  type="file"
                  ref={fileInputRef}
                  variant="simple"
                  size="normalEven"
                  onInput={() => {}}
                  className="max-w-xs"
                />
                <Button
                  variant="secondary"
                  size="normal"
                  onClick={() => {
                    uploadProfilePicHandler();
                  }}
                >
                  Upload
                </Button>
              </div>
            ) : (
              <>Avatar</>
            )}
          </div>
        </div>
      ) : (
        <PageFallback1 />
      )}
    </>
  );
};

export default Profile;
