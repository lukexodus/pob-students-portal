import React, { useState } from 'react';
import { useForm } from './hooks/form-hook';
import Input from "./Input";
import { API_URL } from "../config/config";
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
            // fetch(`${API_URL}/api/v1/add-lrn`, {
            //     method: 'POST',
            //     headers: {
            //       'Content-Type': 'application/json'
            //     },
            //     body: JSON.stringify(LRNs)
            //   })
            //   .then(res => res.json())
            //   .then(data => {
            //     console.log(data);
            //   })
            //   .catch(error => {
            //     console.error(error);
            //   });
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
