import React, { useState, useEffect } from "react";
import { useForm, processFormState } from "./hooks/formHook";
import { useToast } from "./contexts/ToastContext";
import EditorFull from "./EditorFull";
import axios from "axios";
import { useData } from "./contexts/DataContext";
import Button from "./Button";
import Spinner from "./Spinner";

const AddPost = () => {
  const { data } = useData();

  return <div>AddPost</div>;
};

export default AddPost;
