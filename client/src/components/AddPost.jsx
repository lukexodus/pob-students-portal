import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { AutoFocusPlugin } from "@lexical/react/LexicalAutoFocusPlugin";
import { CheckListPlugin } from "@lexical/react/LexicalCheckListPlugin";
import { ClearEditorPlugin } from "@lexical/react/LexicalClearEditorPlugin";
import LexicalErrorBoundary from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { HorizontalRulePlugin } from "@lexical/react/LexicalHorizontalRulePlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { TabIndentationPlugin } from "@lexical/react/LexicalTabIndentationPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import React, { useEffect, useState, useRef } from "react";

import AutoEmbedPlugin from "./plugins/AutoEmbedPlugin";
import AutoLinkPlugin from "./plugins/AutoLinkPlugin";
import ClickableLinkPlugin from "./plugins/ClickableLinkPlugin";
import CodeHighlightPlugin from "./plugins/CodeHighlightPlugin";
import DragDropPaste from "./plugins/DragDropPastePlugin";
import EmojiPickerPlugin from "./plugins/EmojiPickerPlugin";
import EmojisPlugin from "./plugins/EmojisPlugin";
import EquationsPlugin from "./plugins/EquationsPlugin";
import ImagesPlugin from "./plugins/ImagesPlugin";
import LinkPlugin from "./plugins/LinkPlugin";
import ListMaxIndentLevelPlugin from "./plugins/ListMaxIndentLevelPlugin";
import MarkdownShortcutPlugin from "./plugins/MarkdownShortcutPlugin";
import TabFocusPlugin from "./plugins/TabFocusPlugin";
import ToolbarPlugin from "./plugins/ToolbarPlugin";
import YouTubePlugin from "./plugins/YouTubePlugin";
import PlaygroundEditorTheme from "./themes/PlaygroundEditorTheme";

import ContentEditable from "./ui/ContentEditable";
import Placeholder from "./ui/Placeholder";

import Button from "./Button";
import Select from "./Select";
import Input from "./Input";
import Tooltip from "./Tooltip";

import { CodeHighlightNode, CodeNode } from "@lexical/code";
import { AutoLinkNode, LinkNode } from "@lexical/link";
import { ListItemNode, ListNode } from "@lexical/list";
import { MarkNode } from "@lexical/mark";
import { HorizontalRuleNode } from "@lexical/react/LexicalHorizontalRuleNode";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";

import { EmojiNode } from "./nodes/EmojiNode";
import { EquationNode } from "./nodes/EquationNode";
import { ImageNode } from "./nodes/ImageNode";
import { YouTubeNode } from "./nodes/YouTubeNode";

import { MdPostAdd } from "react-icons/md";
import { BiHide } from "react-icons/bi";

import { useForm, processFormState } from "./hooks/formHook";
import { useData } from "./contexts/DataContext";
import { useToast } from "./contexts/ToastContext";

import useUpdateEffect from "./hooks/useUpdateEffect";

import axios from "axios";

const postAs = "Post As";

const postAsOptions = [
  {
    value: "garshs",
    name: "GARSHS",
  },
  {
    value: "ssg",
    name: "SSG",
  },
  {
    value: "lmsw",
    name: "LMSW",
  },
  {
    value: "yes-o",
    name: "Yes-O",
  },
  {
    value: "bkd",
    name: "BKD",
  },
  {
    value: "pcc",
    name: "PCC",
  },
  {
    value: "math",
    name: "Math Club",
  },
  {
    value: "scg",
    name: "SCG",
  },
  {
    value: "bsc",
    name: "BSC",
  },
  {
    value: "hwc",
    name: "HWC",
  },
  {
    value: "pag",
    name: "PAG",
  },
  {
    value: "its",
    name: "ITS",
  },
];

const AddPost = ({ hideAddPost, ...props }) => {
  const text = "Enter some text...";
  const placeholder = <Placeholder>{text}</Placeholder>;

  const editorStateRef = useRef();
  const inputImagesRef = useRef();
  const { data } = useData();
  const { setToast } = useToast();

  useUpdateEffect(() => {
    if (data) {
      if (["admin", "superadmin"].push(data.user.role)) {
        if (!postAsOptions.find((obj) => obj.value === data.user._id))
          postAsOptions.push({
            value: data.user._id,
            name: `${data.user.firstName} ${data.user.lastName}`,
          });
      }
    }
  }, [data]);

  const [formState, inputHandler, setFormData] = useForm({
    postAs: { value: "" },
    body: { value: "" },
    images: { value: [] },
  });

  const initialConfig = {
    namespace: "Playground",
    nodes: [
      HeadingNode,
      ListNode,
      ListItemNode,
      QuoteNode,
      CodeNode,
      CodeHighlightNode,
      AutoLinkNode,
      LinkNode,
      ImageNode,
      EmojiNode,
      EquationNode,
      HorizontalRuleNode,
      YouTubeNode,
      MarkNode,
    ],
    onError: (error) => {
      throw error;
    },
    theme: PlaygroundEditorTheme,
  };

  const postHandler = () => {
    if (editorStateRef.current) {
      formState.inputs.body.value = JSON.stringify(editorStateRef.current);
    }
    const processedFormState = processFormState(formState.inputs);
    if (
      !processedFormState.postAs ||
      processedFormState.postAs === postAs ||
      (editorStateRef.current &&
        JSON.parse(JSON.stringify(editorStateRef.current)).root.children[0]
          .children.length === 0)
    ) {
      setToast({
        message: "Some of the required fields are empty",
        icon: "cross",
      });
      return;
    }
    if (inputImagesRef.current) {
      const imageFiles = inputImagesRef.current.files;
      processedFormState.images = imageFiles;
    } else {
      console.log("input ref is undefined");
    }
    console.log("processedFormState", processedFormState);
    setToast(null);

    axios
      .post("/api/v1/posts", processedFormState, {
        headers: {
          "Content-Type": "application/json",
        },
      })
      .then((res) => {
        if (res.data.success) {
        }
        setToast({ message: res.data.msg, icon: "check", lifetime: 5000 });
      })
      .catch((error) => {
        console.log("Failed to add post");
        console.error(error);
      });
  };

  return (
    <div className="bg-white p-5 rounded-lg">
      <div className="flex justify-between items-center mb-4">
        <h3 className=" text-xl font-medium text-gray-900 ">Add Post</h3>
        <span
          className="text-black h-full"
          onClick={() => {
            hideAddPost(true);
          }}
        >
          <BiHide className="w-5 hover:w-6 h-5 hover:h-6" />
        </span>
      </div>
      <div className="space-y-6">
        <div className="editor-shell">
          <LexicalComposer initialConfig={initialConfig}>
            <ToolbarPlugin />
            <div className={`editor-container`}>
              <DragDropPaste />
              <AutoFocusPlugin />
              <ClearEditorPlugin />
              <EmojiPickerPlugin />
              <AutoEmbedPlugin />
              <EmojisPlugin />
              <AutoLinkPlugin />

              <HistoryPlugin />
              <RichTextPlugin
                contentEditable={
                  <div className="editor-scroller">
                    <div className="editor">
                      <ContentEditable />
                    </div>
                  </div>
                }
                placeholder={placeholder}
                ErrorBoundary={LexicalErrorBoundary}
              />
              <MarkdownShortcutPlugin />
              <CodeHighlightPlugin />
              <ListPlugin />
              <CheckListPlugin />
              <ListMaxIndentLevelPlugin maxDepth={7} />
              <AutoFocusPlugin />
              <HistoryPlugin />
              <ImagesPlugin captionsEnabled={false} />
              <LinkPlugin />
              <ClickableLinkPlugin />
              <ImagesPlugin />
              <LinkPlugin />
              <YouTubePlugin />
              <ClickableLinkPlugin />
              <HorizontalRulePlugin />
              <EquationsPlugin />
              <TabFocusPlugin />
              <TabIndentationPlugin />
              <OnChangePlugin
                onChange={(editorState) =>
                  (editorStateRef.current = editorState)
                }
              />
            </div>
          </LexicalComposer>
        </div>
        <div className="cursor-pointer">
          <label
            htmlFor="category"
            className="text-sm font-medium text-gray-900 mb-2 flex items-center"
          >
            Add Images{" "}
            <Tooltip
              size={25}
              message="The first image will be used as the cover image."
              className="inline-block"
            />
          </label>
          <span className="relative pointer-events-auto cursor-pointer">
            <span className="absolute top-6 left-2 bg-gray-200 text-black px-[0.3rem] py-1 z-10 rounded-md text-sm border-gray-400 border-opacity-20 border-[1px] pointer-events-none">
              Browse...
            </span>
            <Input
              id="images"
              name="images"
              element="input"
              accept="image/*"
              multiple="multiple"
              type="file"
              ref={inputImagesRef}
              variant="simple"
              size="normalEven"
              onInput={() => {}}
              className="max-w-xs"
            />
          </span>
        </div>
        <div className="flex justify-start items-center space-x-1">
          <Button
            variant="primary"
            className="flex items-center"
            size="withIcon"
            onClick={(event) => {
              event.preventDefault();
              postHandler();
            }}
          >
            <MdPostAdd size={18} /> Post
          </Button>
          <Select
            id="postAs"
            name="postAs"
            arrayOfData={postAsOptions}
            onSelect={inputHandler}
            label={postAs}
            className="w-auto mt-1"
            display="inline-block"
            variant="simple"
            size="normal2"
          />
        </div>
      </div>
    </div>
  );
};

export default AddPost;
