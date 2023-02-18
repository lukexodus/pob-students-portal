import React, { useState } from 'react';
import axios from "axios";
import { useForm } from './hooks/form-hook';
import Input from "./Input";
import { validateLRN } from "../utils/utils";

const validateInput = (LRNsStr) => {

  let validationStr = '';

  const LRNs = LRNsStr.split('\n')

  for (let i = 0; i < LRNs.length; i++) {
    validationStr = validateLRN(LRNs[i]);
    if (validationStr) { break; }
  }

  if (validationStr) { return [null, validationStr]; }
  return [LRNs, ''];

}
  
const AddLRN = (props) => {
    const [formState, inputHandler] = useForm({
        LRNs: { value: ''}
    })

    const [validationMsg, setvalidationMsg] = useState('')

    const submitHandler = (event) => {
        event.preventDefault();

        const [LRNs, validationStr] = validateInput(formState.inputs.LRNs.value);
        
        if (validationStr) {
          setvalidationMsg(validationStr)
          return
        } else {
          setvalidationMsg('')
          const objectLRNs = JSON.stringify(LRNs.map((lrn) => {
            return { _id: Number(lrn) };
          }));
          const stringifiedLRNs = JSON.stringify({ LRNs: objectLRNs });
          console.log("stringifiedLRNs ", stringifiedLRNs)

          axios.post("/api/v1/users/add-lrn", stringifiedLRNs, {
            headers: {
                'Content-Type': 'application/json'
            }
          })
          .then(res => {
              console.log("(AddLRN) res.data ", res.data);
          })
          .catch(error => {
              console.log("(AddLRN) An error occured.")
              console.error(error);
          })
        }
    }

    return ( 
      <>
      <small>Please type one LRN per line.</small><br/>
      <span>{validationMsg}</span>
      <Input id="LRNs" name="LRNs" element="textarea" label="Add LRNs" onInput={inputHandler} />
      <button type="submit" onClick={submitHandler}>Add to Database</button>
      </> 
    );
}

export default AddLRN;
