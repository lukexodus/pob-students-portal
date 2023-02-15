import React, { useState } from 'react';
import { useForm } from './hooks/form-hook';
import Input from "./Input";
import { API_URL } from "../config/config";

const validateInput = (LRNsStr) => {

  console.log("LRNsStr", LRNsStr);

  let validationStr = '';

  const LRNs = LRNsStr.split('\n')

  for (let i = 0; i < LRNs.length; i++) {
    const trimmedLRN = LRNs[i].trim();
    if (/[^\d]/.test(trimmedLRN)) {
      validationStr += `"${LRNs[i]}" contains non-integer characters.`;
      break
    }
    if (trimmedLRN.length !== 12) {
      validationStr += `"${LRNs[i]}" is not a 12-digit value.`;
      break
    }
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
            fetch(`${API_URL}/api/v1/`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify(LRNs)
              })
              .then(res => res.json())
              .then(data => {
                console.log(data);
              })
              .catch(error => {
                console.error(error);
              });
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
